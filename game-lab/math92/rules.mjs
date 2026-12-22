// Offline, in-memory fixtures. No host, player data, build, browser or party driver.
import {spawnSync} from 'node:child_process'
const suites={
 'Combat':'combat-baseline hit-calculation weapon-specials sets magic prayer potion health-scale combat-conditions',
 'Equipment':'gear-compare gear-instances gear-storage inventory-drop',
 'Economy':'gear-transfer market exchange bounty npc-shop drops',
 'Skills':'craft forge-book',
 'World':'dungeon-layout ore-fields ore-collision ore-safespot grid-sync',
 'Presentation':'armor-coverage world-budget item-art'
}
const safe=line=>line.trim()&&!/(?:password|token|secret|credential|cookie|@|https?:|[A-Za-z0-9_=-]{48,})/i.test(line)
// Keep the original assertion. For the separate control, force only the attack
// rolls in memory so that two legal misses cannot look like a blocked shot.
async function oreControl(){
 const {registerHooks}=await import( 'node:module')
 registerHooks({load(u,c,next){
  const r=next(u,c)
  if(u.endsWith('/ore-safespot-test.mjs')){
    const call='g.fight(h,a,.6,true)'
    if(!String(r.source).includes(call))throw Error('Review ore fixture')
    r.source=String(r.source).replace(call,'{const rng=Math.random;let n=0;try{Math.random=()=>n++===0?0:.6;'+call+'}finally{Math.random=rng}}')
  }
  return r
 }})
 await import('./ore-safespot-test.mjs')
}
function fixture(name,control=false){
 const f=name+'-test.mjs'
 const init=control?'await ('+oreControl.toString()+')()':'process.argv.push("--no-render");let n=98317;Math.random=()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296);await import("./'+f+'")'
 const p=spawnSync(process.execPath,['--permission','--allow-fs-read='+process.cwd(),'--input-type=module','-e',init],
   {timeout:name==='dungeon-layout'?120000:30000,killSignal:'SIGKILL',maxBuffer:2000000,env:{LANG:'C.UTF-8',TZ:'UTC'},encoding:'utf8'})
 const lines=s=>String(s||'').split('\n').filter(safe).map(l=>l.trim().slice(0,190))
 const ok=p.status===0, err=lines(p.stderr), out=lines(p.stdout)
 const i=err.findIndex(l=>/Error[: []/.test(l))
 const status=ok?'Passed':err.some(l=>l.includes('AssertionError'))?'Check expectation':'Incomplete'
 const details=ok?(out.join(' ').length<=550?out.join(' '):[...new Set([...out.slice(0,2),...out.slice(-2)])].join(' · '))||'Completed without an error':
   p.error?.code||err.slice(Math.max(0,i),Math.max(0,i)+7).join(' ')||'No output'
 return [control?'Ore · controlled accuracy in both modes':f,status,details]
}
async function startingConditions(){
 const {Game,ITEMS}=await import('../../v2/game.js')
 const {Realm}=await import('../../v2/realm.js')
 const g=new Game({server:true}),original=g.bag.slice(),world={serial:15}
 g.bag.push('arrow','food','arrow')
 g.gold=20
 const dropped=g.drop('arrow',2,world)&&g.drop('gold',20,world)&&g.gold===0&&JSON.stringify(g.bag)===JSON.stringify([...original,'food'])
 for(const p of [...g.loot])g.pickUp(p,{all:true})
 const restored=dropped&&g.gold===20&&!g.loot.length&&JSON.stringify([...g.bag].sort())===JSON.stringify([...original,'arrow','arrow','food'].sort())
 const a=g.rivals[0]
 a.hostile=false
 const pile={ttl:20,items:['plate1','plate1'],gold:0}
 g.loot.push(pile)
 const equipped=g.collect(a,pile,'plate1',2)&&a.equipped.armor==='plate1'
 const total=Object.values(a.equipped).reduce((n,id)=>n+(ITEMS[id]?.stats.Defence||0),0)
 const checks=[
   ['Equipment','Starter bag · drop and recover',restored,'Initial items '+original.join(', ')+' · 2 arrows and 20 gold dropped and recovered, all items counted.'],
   ['Economy','Rival · equipped armor',equipped&&total===a.defence,'Gear totals '+total+' Defence. The rival has '+a.defence+'. The old test expects 4.']]
 for(const [mode,player] of [['Solo',new Game()],['Realm',new Realm().join('p1','Maker')]]){
   const h=player.hero
   h.hp=1
   player.bag.push('roastMeat1')
   const before=player.bag.length,expected=Math.min(h.maxHp,1+ITEMS.roastMeat1.stats.Healing)
   player.use(player.bag.length-1)
   checks.push(['Skills',mode+' · eat roast meat',h.hp===expected&&player.bag.length===before-1,
      'Start 1 HP · expected '+expected+' · observed '+h.hp+' · items consumed '+(before-player.bag.length)])
 }
 return checks.map(([area,name,pass,msg])=>[area,name,pass?'Passed':'Check expectation',msg])
}
export async function calculate(){
 const rows=Object.entries(suites).flatMap(([area,list])=>list.split(' ').map(f=>[area,...fixture(f)]))
 rows.push(...await startingConditions(),['World',...fixture('ore-safespot',true)])
 rows.sort((a,b)=>Number(a[2]==='Passed')-Number(b[2]==='Passed'))
 const problems=rows.filter(r=>r[2]!=='Passed').map(r=>r[1]+' · '+r[2]+' · '+r[3].slice(0,180))
 return [{id:'rule-checks',title:'Game rules',description:(rows.length-problems.length)+' of '+rows.length+' offline checks passed. Each row is one file or focused check. Review the starting conditions before judging a failure.',
   columns:['Area','Check','Result','Evidence'],status:problems.length?'Needs review':'Verified',rows,problems,
   notes:['Each fixture checks a specific rule in memory. A mismatch can mean an old expectation or a game defect. Incomplete checks give no verdict.',
    'The old inventory check assumes an empty bag. The cooking check subtracts 30 HP from a new character. Compare the focused checks below. An assertion stops the rest of that file.',
    'The ore check requires damage in two shots. Either can miss. The control forces accurate rolls in memory and keeps the same cover, depletion and flank assertions.',
    'These checks cannot measure live multiplayer, device performance, visual quality, player demand or dungeon clears.']}]
}
