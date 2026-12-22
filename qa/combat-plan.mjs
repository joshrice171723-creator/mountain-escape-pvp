// Data and source only. The desk supplies the probe.cjs host guard.
// No game code runs in the desk process.
import {measurePace} from './combat-training.mjs'
import {checkMechanics} from './combat-mechanics.mjs'

const early='1–50', late='51–99'
export const combatJobs=[]
for(const [band,key] of [[early,'early'],[late,'late']]){
  const job=(suffix,mode,kind,title,fixtures=[])=>combatJobs.push({
    id:'combat-'+key+'-'+suffix,label:band+' · '+mode+' · '+title,band,mode,kind,fixtures
  })
  if(band===early){
    job('hits','Both','combat','Max hits, +129 / +130 rounding and armour',['hit-calculation'])
  }else{
    job('arsenal','Both','combat','Through 99 · weapon cadence, casts, supplies, prayers and saves',['combat-baseline'])
    job('specials','Both','combat','Dagger and maul costs, independent hits and set effects',['weapon-specials','sets'])
    job('health','Both','combat','Trained HP, PvP points, death and restored saves',['health-scale'])
  }
  for(const mode of ['Solo','Realm']){
    job('rules-'+mode.toLowerCase(),mode,'combat',band===early?
      'Unlocks, stance XP, monster armour and protection':
      'Silver patrols, direct versus floor hits, food and Permafrost')
  }
  for(const mode of ['Solo','Realm']){
    job('pace-'+mode.toLowerCase(),mode,'training',band===early?
      'Fresh start plus training at 20, 40 and 50':'Training at 51, 75, 90 and 98')
  }
}

function sources(job){
  const pace=job.kind==='training'
  const pages=pace?['Experience','Combat_pure']:
    job.band===early?['Maximum_melee_hit','Damage_per_second/Melee','Defence','Combat_pure','Protection_prayers','Mithril_2h_sword']:
      ['Attack_speed','Damage_per_second/Ranged','Damage_per_second/Magic','Protection_prayers','Dragon_dagger','Food','Ice_Barrage','Experience']
  const tools=pace?['experience-table','calculators/skill/combat-training']:
    job.band===early?['calculators/melee-max-hit','experience-table']:['calculators/ranged-max-hit','calculators/magic-max-hit','experience-table']
  return {
    edition:'Old School RuneScape',
    wiki:pages.map(p=>'https://oldschool.runescape.wiki/w/'+p),
    calculators:tools.map(p=>'https://oldschool.tools/'+p),
    basis:'V.92 combat status and project rules. Wiki access was partial. Calculator links are comparison tools. No fresh calculator runs. XP anchors use the OldSchool.tools table.',
    local:'Mountain Escape uses 600 ms ticks, rounded one-tenth XP thresholds and a 99 trained cap. PvP points are separate. Equipment, wards, floor damage and freeze immunity follow local rules.'
  }
}

async function execute(job,runId,expected,references,mechanics,pace){
  const {deepStrictEqual}=require('node:assert/strict')
  const os=require('node:os')
  const store=new Map()
  const evidence={band:job.band,mode:job.mode,checks:0,rows:[],limits:[],references}
  const result={job:job.id,status:'pass',summary:'',evidence}
  const {rows,limits}=evidence
  const log=console.log,random=Math.random,now=Date.now
  const {argv}=process
  const notes=[]
  const short=value=>String(value).replace(/\s+/g,' ').slice(0,220)
  const invalid=(condition,why)=>{if(!condition)throw Error(why)}
  function check(name,actual,wanted){
    evidence.checks++
    try{deepStrictEqual(actual,wanted)}
    catch{
      result.status='fail'
      ;(evidence.mismatches??=[]).push({name,actual:actual??null,expected:wanted})
    }
  }
  const incomplete=why=>{
    if(result.status==='pass')result.status='incomplete'
    limits.push(why)
  }
  const guard=()=>invalid(process.cwd()==='/workspace/mep/v2'&&os.hostname()==='e65e68413c84'&&fingerprint()===expected,'Source or host changed')
  let section='preflight'
  try{
    guard()
    globalThis.localStorage={getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,value),removeItem:key=>store.delete(key)}
    console.log=(...args)=>{if(notes.length<24)notes.push(short(args.join(' ')))}
    if(job.fixtures.length){
      limits.push('Controlled fixture inputs, including forced rolls. An assertion needs fixture review before attribution. No live clients or timing forecasts.')
      for(const fixture of job.fixtures){
        section=fixture+'-test.mjs'
        notes.length=0
        try{
          await import('./'+section)
          evidence.checks++
          rows.push({fixture:section,status:'pass',reports:[...notes]})
        }catch(e){
          const frame=String(e.stack).split('\n').find(l=>l.includes(section+':'))
          rows.push({fixture:section,status:'invalid',reports:[...notes],line:frame?.split(section+':').pop()?.replace(/[^0-9:]/g,''),issue:short(e.message)})
          result.status='invalid'
        }finally{Math.random=random;Date.now=now}
      }
    }else{
      section='game modules'
      const {ITEMS,SKILLS,SPELLS,actor}=await import('./game.js')
      const {Realm}=await import('./realm.js')
      const {xpForLevel,validBuild,levelForXP}=await import('./progression.js')
      const {beginRound,endRound,ticks,STEP,soloInputs}=await import('./gameplay-clock.js')
      const {mineWalkable}=await import('./mines.js')
      const {meleeContact}=await import('./combat-grid.js')
      const {soloGame}=await import('./solo-profiles.js')
      const adjacent=a=>[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>({x:a.x+x,z:a.z+z})).find(p=>mineWalkable(p.x,p.z)&&meleeContact(a,p))
      const fresh=()=>{
        store.clear()
        const realm=job.mode==='Realm'?new Realm(null,()=>false,{encounters:true}):null
        const g=realm?realm.join('qa','Trail'):soloGame()
        invalid(!g.hero.immortal&&!g.testUnlock&&!g.ownerMobility&&validBuild(g),'Fresh normal character unavailable')
        return {g,h:g.hero,realm}
      }
      const checkpoint=(g,n)=>{
        for(const key of Object.keys(SKILLS)){
          const level=key==='hitpoints'?Math.max(10,n):n
          g.levels[key]=level
          g.skillXP[key]=xpForLevel(level)*12
        }
        g.stats()
        g.hero.hp=g.hero.maxHp
        invalid(validBuild(g)&&!g.rested,'Invalid checkpoint or rested XP')
      }
      section=job.id
      const context={job,runId,early:job.band==='1–50',check,invalid,incomplete,rows,limits,evidence,store,
        ITEMS,SKILLS,SPELLS,actor,xpForLevel,levelForXP,validBuild,beginRound,endRound,ticks,STEP,soloInputs,
        adjacent,fresh,checkpoint,section:s=>{section=s}}
      if(job.kind==='training')await pace(context)
      else await mechanics(context)
    }
    guard()
    invalid(evidence.checks>0||result.status!=='pass','No completed checks')
  }catch(error){
    result.status='invalid'
    evidence.interruption={section,reason:short(error.message)}
  }finally{
    console.log=log
    Math.random=random
    Date.now=now
    process.argv=argv
  }
  const marked=evidence.mismatches?.length
  const detail=evidence.interruption?.reason??(marked?marked+' mismatches':
    result.status==='invalid'?'Review fixture setup and assertions':
    job.kind==='training'?rows.filter(r=>r.xpGained>0).length+' active checkpoint windows. Time to 99 unmeasured.':
    evidence.checks+(job.fixtures.length?' fixture files':' checks'))
  result.summary=job.label+' · '+result.status+' · '+detail
  log(JSON.stringify(result))
}

export function combatProgram(jobId,runId,expectedGameHash){
  const job=combatJobs.find(entry=>entry.id===jobId)
  if(!job||!/^qa-\d{13}$/.test(runId)||!/^[a-f0-9]{64}$/.test(expectedGameHash))throw Error('Invalid combat job, run or source hash')
  const args=[job,runId,expectedGameHash,sources(job)].map(v=>JSON.stringify(v))
  args.push(job.kind==='combat'&&!job.fixtures.length?checkMechanics.toString():'null',job.kind==='training'?measurePace.toString():'null')
  return '\n;('+execute.toString()+')('+args.join(',')+');\n'
}
