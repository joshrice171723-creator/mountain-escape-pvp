import assert from 'node:assert/strict'
import {Game} from './game.js'
import {clearLine,walkable} from './navigation.js'
import {pilotLanes,pilotTravel} from './pilot-ground.js'

const dt=.05
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const lane=name=>{
  const route=pilotLanes.find(l=>l.name===name)
  assert(route,'Missing pilot lane '+name)
  return route.points_XZY.map(([x,z])=>({x,z}))
}
const crossings=pilotLanes.filter(l=>!l.districtId&&l.crossing_type)
assert.equal(crossings.length,2)
const span=lane('Crownspan')
const runs=[
  ['Crownspan',[span[0],span.at(-1)]],
  ['Lower retreat',['Widow Glen second exit','Crownspan valley','Flint Ridge second exit']
    .flatMap(lane).filter((p,i,all)=>!i||distance(p,all[i-1])>.001)],
  ...crossings.map(l=>[l.name,lane(l.name)]),
  ...['Main approach','Flank','AG06A ordinary'].map(name=>[name,lane(name)])
]

// Two hostile players avoid NPC home leashes. Keep melee on cooldown so
// Game.fight runs the real chase branch without rolling damage or killing.
function chase(name,points){
  const runner=new Game({server:true,shared:true})
  const hunter=new Game({server:true,shared:true})
  const a=runner.hero,b=hunter.hero
  for(const [actor,id] of [[a,'escape'],[b,'pursuit']])
    Object.assign(actor,points[0],{id,player:true,upper:false,cd:1000})
  hunter.rivals=[a]
  runner.rivals=[b]
  runner.actors=hunter.actors=[a,b]
  runner.running=hunter.running=true
  hunter.target(a.id)
  let ticks=0,movingTogether=0,peak=0,deckSamples=0
  const position=p=>p.x.toFixed(3)+','+p.z.toFixed(3)
  const verify=(actor,old)=>{
    const here=name+' '+actor.id+' at '+position(actor)
    assert(walkable(actor.x,actor.z,!!actor.upper),here+' blocked floor')
    assert(Number.isFinite(pilotTravel(actor.x,actor.z,!!actor.upper)),here+' missing floor')
    assert(distance(actor,old)<=6.5*dt+.00001,here+' skipped a movement step')
    assert(clearLine(old.x,old.z,actor.x,actor.z,!!old.upper),here+' crossed an obstacle')
    if(name!=='Crownspan')assert(!actor.upper,here+' switched onto the deck')
  }
  function tick(goal){
    const oldA={x:a.x,z:a.z,upper:a.upper},oldB={x:b.x,z:b.z,upper:b.upper}
    runner.energy=hunter.energy=100
    if(goal)runner.step(a,goal,0,dt)
    // Give the escaping player a short lead before pursuit starts.
    if(++ticks>9)hunter.fight(b,a,dt)
    verify(a,oldA)
    verify(b,oldB)
    if(distance(a,oldA)>.001&&distance(b,oldB)>.001)movingTogether++
    if(name==='Crownspan'&&a.upper&&b.upper)deckSamples++
    peak=Math.max(peak,distance(a,b))
    assert(peak<10,name+' lost pursuit at '+position(b)+' toward '+position(a))
    assert.equal(hunter.targetId,a.id,name+' lost target')
    assert(ticks<1200,name+' stalled at '+position(a)+' with pursuer at '+position(b))
  }
  for(const p of points.slice(1)){
    runner.walk(p.x,p.z)
    assert(runner.goal&&distance(runner.goal,p)<.001,name+' clamped destination '+position(p))
    while(distance(a,p)>.0001)tick(runner.goal)
  }
  for(let i=0;i<40&&distance(a,b)>1.8;i++)tick(null)
  assert(distance(a,b)<=1.8&&clearLine(b.x,b.z,a.x,a.z,!!b.upper),name+' failed to reach melee range')
  assert(movingTogether>ticks*.45,name+' insufficient simultaneous pursuit')
  if(name==='Crownspan')assert(deckSamples>270,name+' did not pursue along the deck')
  assert.equal(hunter.pendingStrikes.length,0)
  return peak
}
let peak=0
for(const [name,points] of runs){
  peak=Math.max(peak,chase(name,points),chase(name,points.slice().reverse()))
}
console.log('Pilot pursuit passed',runs.length*2,'directional runs. Largest separation',peak.toFixed(3),'u.')
