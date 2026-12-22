// One fresh process per trial. The existing party harness owns every action,
// route, kit and rule. This observer only copies the state of a completed tick.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const point=({x,z,floor=1})=>({x,z,floor})
const rect=({w,d,kind,...p})=>({...point(p),w,d,kind})
const tactics={charge:'direct',cover:'cover',dodge:'team'}
const sum=values=>values.reduce((a,b)=>a+b,0)
const counts=bag=>{
  const result={}
  for(const id of bag)result[id]=(result[id]||0)+1
  return result
}
const bossName=a=>a.name.replace(/^M\d+ /,'')
export function recorder(out,{dungeonFloor,ITEMS,vaultRails,routePlan},state={}){
  let run,route,bosses,previousFood=[],previousDodges=0
  const graves=new Map()
  return ({tick,team,stage,food,dodges})=>{
    const events=[]
    if(!run){
      run=team[0].run
      assert(run&&run.d.index===out.dungeon&&team.every(g=>g.run===run),'Party could not enter')
      Object.assign(state,{team,run})
      const d=run.d
      out.name=d.name;out.entryLevel=d.minCombat;out.level??=d.minCombat;out.recommended=d.recommended
      const plan=routePlan(run)
      route=plan.steps;bosses=plan.bosses
      if(out.suite==='solo'&&d.index===7)route=route.slice(0,route.findIndex(p=>p.name==='Ledger cache')+1)
      out.dealt=team.map(()=>0)
      out.roster=[...new Map(run.monsters.filter(a=>!bosses.includes(a)).map(({name,level})=>[name+' '+level,{name,level}])).values()]
      out.stages=route.map(p=>({name:p.name,floor:p.floor||run.monsters.find(m=>m.encounterId===p.group)?.floor,kind:p.kind,start:null,end:null,done:false}))
      out.map={
        tiles:d.tiles.map(rect),
        cover:[...d.cover,...(d.index===7?vaultRails.map(x=>({...x,floor:1,kind:'Rail'})):[])].map(rect),
        gates:d.gates.filter(g=>g.kind!=='entry').map(g=>({...point(g),kind:g.kind,name:g.name})),
        bosses:bosses.map(a=>({...point(a.home),floor:a.floor,id:a.encounterId,actorId:a.id,name:a.name,level:a.level}))
      }
      out.bosses=bosses.map((a,i)=>({id:a.encounterId,actorId:a.id,number:i+1,total:bosses.length,
        name:a.name,floor:a.floor,level:a.level,hp:a.hp,killLevels:null,killFood:null,
        maxHp:a.maxHp,optional:d.index===7,reached:false,killed:false,start:null,tick:null}))
      events.push('Entered '+d.name)
    }
    const actors=new Map([...run.monsters,...team.map(g=>g.hero)].map(a=>[a.id,a]))
    const label=id=>actors.get(id)?.name||id||'Hazard'
    const hits=new Set(),damage=[]
    for(const [i,g] of team.entries()){
      const h=g.hero
      if(food[i]>(previousFood[i]||0))events.push(h.id+' ate a meal')
      for(const e of g.events){
        if(e.type==='damage'){
          if(hits.has(e))continue
          hits.add(e)
          const source=team.findIndex(g=>g.hero.id===e.sourceId)
          if(source>=0&&actors.get(e.actorId)?.encounterId)out.dealt[source]+=e.amount
          damage.push({from:e.sourceId,to:e.actorId,amount:e.amount,style:e.style})
          if(e.amount>0)events.push(label(e.sourceId)+' hit '+label(e.actorId)+' for '+e.amount)
          else if(e.sourceId)events.push(label(e.sourceId)+' missed '+label(e.actorId))
        }else if(e.type==='death'&&e.actorId===h.id){
          const grave=run.awards.graves.find(b=>b.owner===h.id)
          const p=grave||out.frames.at(-1)?.players[i]
          assert(p,'Missing death location')
          const left=grave?grave.rows.reduce((n,row)=>n+(ITEMS[row.id]?.slot==='food'?row.n:0),0):p.food
          graves.set(g,{id:h.id,...point(p),floor:grave?.floor||dungeonFloor(p.x,p.z),hp:0,maxHp:h.maxHp,
            level:h.level,style:h.style,weapon:grave?.rows.find(r=>r.slot==='weapon')?.id,food:left,estimated:!grave})
          events.push(h.id+' down · '+String(e.text||'Defeated').split('.')[0])
        }
      }
    }
    if(dodges>previousDodges)events.push((dodges-previousDodges)+' dodge action'+(dodges-previousDodges===1?'':'s'))
    previousFood=food.slice();previousDodges=dodges
    for(const [i,a] of bosses.entries()){
      const b=out.bosses[i]
      b.hp=a.hp
      const paid=run.awards.paid.includes(a.id)
      if(!b.reached&&(a.engaged||a.foe||a.hp<a.maxHp||paid)){
        b.reached=true;b.start=tick;events.push('Engaged '+b.name)
      }
      if(!b.killed&&a.hp===0&&paid){
        b.killed=true;b.tick=tick;events.push('Defeated '+b.name)
        b.killLevels=team.map(g=>g.hero.level)
        b.killFood=team.map(g=>graves.get(g)?.food??g.food)
        b.killGear=team.map(g=>graves.has(g)?null:{...g.equipped})
        b.killSupplies=team.map(g=>graves.has(g)?null:counts(g.bag))
      }
    }
    const players=team.map(g=>graves.get(g)??{...point(g.hero),id:g.hero.id,
      level:g.hero.level,style:g.hero.style,weapon:g.equipped.weapon,
      floor:dungeonFloor(g.hero.x,g.hero.z),hp:g.hero.hp,maxHp:g.hero.maxHp,food:g.food})
    const enemies=run.monsters.filter(a=>a.hp>0&&players.some(p=>p.hp&&a.floor===p.floor&&Math.hypot(a.x-p.x,a.z-p.z)<=18))
      .map(a=>({...point(a),id:a.id,name:a.name,hp:a.hp,maxHp:a.maxHp,level:a.level,kind:a.kind}))
    const danger=run.monsters.flatMap(a=>a.warning?.circles?.map(({x,z,r})=>({
      x,z,r,floor:a.floor,kind:a.warning.kind??a.card?.action
    }))??[])
    const step=out.stages[stage]
    if(step){
      if(step.start===null){step.start=tick;events.push('Goal · '+step.name)}
      step.end=tick
    }
    out.ticks=tick
    out.frames.push({tick,stage,players,enemies,danger,events,damage})
  }
}

export async function runTrial({dungeon,size,tactic,seed,suite='dungeons',level,style=null,startingLevels=Array(size).fill(level)},root=process.cwd()){
  const search=suite==='solo'
  assert(search||suite==='dungeons')
  if(search)assert(size===1&&seed===1&&tactic==='dodge'&&Number.isInteger(level)&&['melee','ranged','magic','hybrid'].includes(style))
  else assert(style===null)
  assert(Number.isInteger(dungeon)&&dungeon>=0&&dungeon<=8&&Number.isInteger(size)&&size>=1&&size<=5)
  assert(Number.isInteger(seed)&&seed>=1&&seed<=1296&&Object.hasOwn(tactics,tactic))
  assert(Array.isArray(startingLevels)&&startingLevels.length===size&&startingLevels[0]===level)
  assert(startingLevels.every(n=>Number.isInteger(n)&&n>=1&&n<=99))
  const load=file=>import(pathToFileURL(resolve(root,file)).href)
  const out={suite,dungeon,size,tactic,seed,level,startingLevels,style,status:'invalid',reason:'',ticks:0,downs:0,kills:0,survivors:0,
    food:0,safeShots:0,dodges:0,stages:[],bosses:[],frames:[],map:{tiles:[],cover:[],gates:[],bosses:[]}}
  const now=Date.now,random=Math.random
  try{
    Object.assign(process.env,{DUNGEON:String(dungeon),PARTY:String(size),TACTICS:tactics[tactic]})
    for(const key of ['QA_LEVEL','QA_SEARCH','QA_STYLE'])delete process.env[key]
    process.env.QA_LEVEL=String(level)
    process.env.QA_LEVELS=JSON.stringify(startingLevels)
    if(search)Object.assign(process.env,{QA_SEARCH:'first-clear',QA_STYLE:style})
    process.argv.push('--entry-case')
    const {trial}=await load('blackpine-party-play.mjs')
    const {dungeonFloor}=await load('dungeons.js')
    const {ITEMS}=await load('game.js')
    const {vaultRails}=await load('ashen-hall/layout.js')
    const {routePlan}=await load('dungeon-party-cases.mjs')
    const state={}
    const result=trial(seed,recorder(out,{dungeonFloor,ITEMS,vaultRails,routePlan},state))
    assert(result.index===dungeon&&result.level===out.level&&result.entryLevel===out.entryLevel&&result.size===size)
    assert(startingLevels.every(n=>n>=out.entryLevel&&n<=99))
    assert(result.seed===seed&&result.tactics===tactics[tactic]&&result.mode===(size===1?'Solo':'Realm'))
    assert(result.loadout.length===size&&result.loadout.every((k,i)=>k.level===startingLevels[i]&&k.supplies[k.meal]===result.meals))
    if(search)assert.equal(ITEMS[result.loadout[0].gear.weapon]?.style,style==='hybrid'?'melee':style)
    assert(out.frames.length===result.t&&result.encounters.length===out.bosses.length)
    for(const [i,b] of out.bosses.entries()){
      const proof=result.encounters[i]
      assert(proof.id===b.id&&proof.actorId===b.actorId&&proof.name===bossName(b)&&proof.level===b.level&&
        proof.floor===b.floor&&proof.number===b.number&&proof.total===b.total&&proof.optional===b.optional,'Boss identity mismatch')
      assert.equal(proof.entered?.tick??null,b.start,'Boss engagement mismatch')
      assert.equal(proof.killed?.tick??null,b.tick,'Boss reward mismatch')
      if(b.killed)assert.deepEqual(proof.killed.party.map(p=>p.level),b.killLevels)
      b.lowest=proof.lowest
    }
    for(const [i,[tick,name]] of result.milestone.entries()){
      const s=out.stages[i]
      assert(s.name===name)
      s.done=true;s.start??=tick;s.end=tick
      out.frames[tick-1].events.push('Completed '+name)
    }
    const cache=dungeon===7&&out.stages.some(s=>s.name==='Ledger cache'&&s.done)
    if(cache)assert(result.opened>0&&result.objectives.includes('Ledger cache'),'Missing cache reward')
    const clear=dungeon===7?cache:out.stages.every(s=>s.done)&&result.living>0&&out.bosses.every(b=>b.killed)
    assert.equal(result.win,clear,'Completion evidence mismatch')
    assert.equal(result.stall,!clear&&result.living>0,'Unclassified route outcome')
    // A fallen player's live bag was cleared. Preserve the inventory at death,
    // even if the grave expired before the last survivor finished.
    const suppliesLeft=state.team.map(g=>{
      const grave=state.run.awards.graves.find(b=>b.owner===g.hero.id)
      if(!grave)return counts(g.bag)
      const supplies={}
      for(const row of grave.rows)if(!row.slot)supplies[row.id]=(supplies[row.id]||0)+row.n
      return supplies
    })
    const ammoLeft=result.ammoLeft.map((n,i)=>n??(result.loadout[i].supplies.arrow?suppliesLeft[i].arrow||0:null))
    Object.assign(out,{status:clear?'clear':result.stall?'stall':'wipe',
      reason:result.win?(dungeon===7?'Ledger cache opened':'All required stages complete'):result.stall?'Route stalled at '+result.stage:'Party defeated at '+result.stage,
      mode:result.mode,loadouts:result.loadout,meal:result.meal,meals:result.meals,mobs:result.mobs,damage:result.damage,
      levels:result.levels,gainedXP:result.gainedXP,gainedLevels:result.levels.map((n,i)=>n-startingLevels[i]),
      foodUsed:result.food,foodLeft:result.foodLeft,earnedFood:result.earnedFood,ammoLeft,suppliesLeft,
      deaths:result.deaths,stage:result.stage,objectives:result.objectives,
      downs:result.deaths.length,kills:result.kills,survivors:result.living,food:sum(result.food),
      safeShots:sum(result.safeShots),dodges:result.dodges,cache,routeStall:!!result.stall,
      guardianOutcome:cache&&!search?(out.bosses[0].killed?'killed':result.living?'stall':'wipe'):null})
    out.frames.at(-1).events.push(out.reason)
  }catch(e){
    out.status='invalid'
    out.reason=String(e.message??e).slice(0,300)
    out.frames.at(-1)?.events.push(out.reason)
  }finally{Date.now=now;Math.random=random}
  return out
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const result=await runTrial(JSON.parse(process.argv[2]))
  process.stdout.write(JSON.stringify(result)+'\n')
}
