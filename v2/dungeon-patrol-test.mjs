import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {Realm} from './realm.js'
import {soloGame} from './solo-profiles.js'
import {DUNGEONS,dungeonFloor} from './dungeons.js'
import {gridSweep,nearestGrid} from './navigation.js'
import {combatDistance,shotClear} from './combat-grid.js'
import {tickEncounters,patrolRoute,resetEncounter} from './dungeon-ai.js'
import {initAwards} from './underground-awards.js'
globalThis.localStorage={getItem(){return null},setItem(){}}
const realm=new Realm(),peer=realm.join('halls','Hall scout'),solo=soloGame()
const same=(a,b)=>a.x===b.x&&a.z===b.z
const coord=p=>[p.x,p.z]
const directions=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]]
const reports=[]
let serial=0,failures=[]
const next=(r,g,f)=>{
  g.worldTick=++serial
  r.tick++
  g.botBudget={left:64}
  for(const a of r.monsters)if(a.floor===f&&a.hp>0)g.tickActor(a,.6)
  tickEncounters(r,new Map([[f,[g]]]),.6)
}
function choosePull(actors,a,path){
  const end=path.at(-1)
  const threat=(b,p)=>shotClear(b,p,b.card.detect)
  for(const [dx,dz] of directions){
    const p=nearestGrid(null,end.x+dx*3,end.z+dz*3)
    if(!p||!threat({...a,...end},p))continue
    const exit={x:p.x+dx*4,z:p.z+dz*4}
    if(!gridSweep(null,p.x,p.z,exit.x,exit.z))continue
    if(actors.some(b=>b.link!==a.link&&(threat(b,p)||threat(b,exit))))continue
    if(path.some(q=>same(q,p)))continue
    return {p,exit}
  }
}
for(const d of DUNGEONS)for(const floor of new Set(d.spawns.map(a=>a.floor))){
 const report={dungeon:d.name,index:d.index,floor,modes:{}}
 for(const [mode,g] of [['realm',peer],['solo',solo]]){
  const runs=mode==='realm'?realm.dungeons:g.dungeonRuns
  const r=runs.createRun(d,null,new Set([g.hero.id]),mode+d.index+'-')
  initAwards(r,g,runs.realm)
  g.run=r
  g.actors=[g.hero,...r.monsters]
  g.rivals=r.monsters
  const actors=r.monsters.filter(a=>a.floor===floor)
  const movers=actors.filter(a=>a.card.motion).map(a=>({a,...patrolRoute(a),trace:[]}))
  const safe=d.gates.filter(p=>p.floor===floor&&p.kind!=='entry').map(p=>nearestGrid(null,p.x,p.z)).find(p=>p&&actors.every(a=>combatDistance(a,p)>a.card.detect+2))
  if(!safe)throw Error('No staging point '+d.name+floor)
  Object.assign(g.hero,safe,{hp:5000,maxHp:5000,root:0})
  const duration=3*Math.max(...movers.map(m=>m.period))+1
  for(let n=0;n<duration;n++){
    next(r,g,floor)
    for(const m of movers)m.trace.push(coord(m.a))
  }
  const result=report.modes[mode]={staging:coord(safe),duration,routes:[]}
  for(const {a,period,path,trace,wait} of movers){
    const far=trace.findIndex(([x,z])=>same({x,z},path.at(-1)))
    const back=trace.findIndex(([x,z],i)=>i>far&&same({x,z},path[0]))
    const id=a.encounterId+'-'+a.slot
    if(far<0||back<0||back>duration)failures.push([mode,id,far,back,a.foe,coord(a)])
    const repeat=trace.findIndex(([x,z],i)=>i>back&&same({x,z},path.at(-1)))
    const farDwell=trace.slice(far,back).filter(([x,z])=>same({x,z},path.at(-1))).length-1
    const homeDwell=trace.slice(back,repeat).filter(([x,z])=>same({x,z},path[0])).length-1
    if(repeat-far!==period||farDwell!==wait||homeDwell!==wait)failures.push([mode,id,'timing',period,repeat-far,wait,farDwell,homeDwell])
    result.routes.push({id,period,path:path.map(coord),far:far+1,back:back+1,repeat:repeat+1,farDwell,homeDwell})
  }
  const hall=movers.filter(m=>d.index===7?m.a.kind==='Patrol'&&m.a.slot===1:m.path.length===8)
  for(const a of actors)resetEncounter(a,true)
  for(const {a,path} of hall){
    const pull=choosePull(actors,a,path)
    if(!pull)continue
    Object.assign(a,path.at(-1))
    Object.assign(g.hero,pull.p)
    next(r,g,floor)
    if(a.foe!==g.hero.id||actors.some(b=>b.foe&&b.link!==a.link)){
      for(const b of actors)resetEncounter(b,true)
      continue
    }
    const ally=actors.filter(b=>b.foe&&b!==a).map(b=>b.id)
    const hp=a.hp
    a.hp--
    for(let n=0;n<4;n++){
      const dx=Math.sign(pull.exit.x-g.hero.x),dz=Math.sign(pull.exit.z-g.hero.z)
      g.worldTick=++serial
      g.step(g.hero,{x:g.hero.x+dx,z:g.hero.z+dz},1,.6,true,null,1)
      next(r,g,floor)
      if(a.foe===g.hero.id)g.bot(a,actors.indexOf(a),.6)
    }
    if(!same(g.hero,pull.exit)){
      for(const b of actors)resetEncounter(b,true)
      continue
    }
    // Place the observer back at the safe gate only after the four-step escape.
    // The actor must independently drop the target, return and restore health.
    Object.assign(g.hero,safe)
    let ticks=0
    do{next(r,g,floor);if(a.foe===g.hero.id)g.bot(a,actors.indexOf(a),.6);ticks++}while((a.foe||a.returnHome||!same(a,a.home))&&ticks<100)
    if(a.foe||a.returnHome||a.hp!==hp){
      for(const b of actors)resetEncounter(b,true)
      continue
    }
    result.pull={id:a.encounterId,slot:a.slot,tag:coord(pull.p),escape:coord(pull.exit),ally,resetTicks:ticks}
    break
  }
  if(!result.pull)failures.push([mode,d.name,floor,'no clean pull'])
  g.run=null
  runs.runs.delete(r)
 }
 reports.push(report)
}
console.log(reports.length,'floors',reports.reduce((n,r)=>n+r.modes.realm.routes.length,0),'patrol actors',failures.length,'failures')
console.log(failures.filter(f=>f[0]==='realm').slice(0,24))
if(process.argv.includes('--write'))writeFileSync('dungeon-patrol-results.json',JSON.stringify(reports))
assert(!failures.length)
