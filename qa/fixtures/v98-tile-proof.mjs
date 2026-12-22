import assert from 'node:assert/strict'
import {qualifyDungeon} from './dungeon-test-player.mjs'
import {Realm} from './realm.js'
import {DUNGEONS} from './dungeons.js'
import {Game} from './game.js'
import {extent,nearestCell,shotClear} from './combat-grid.js'
import {pilotLanes} from './pilot-ground.js'

const realm=new Realm(),g=realm.join('test','test'),h=g.hero
qualifyDungeon(g,DUNGEONS[7])
g.dungeonGate(DUNGEONS[7].gates[0])
const base=g.run.monsters.find(m=>m.form==='ashJackal')
assert(base,'Missing dungeon ashJackal fixture')
const xy=p=>[p.x,p.z]

function mineShot(single){
  const x=1063,z=-114
  Object.assign(h,{x:1069,z:-114,hp:999,style:'ranged',cd:0,armed:false,quiver:{id:'arrow',n:100}})
  g.spell='spark';g.testRunes={rune:100}
  const a={...base,x,z,hp:9999,home:{x,z},foe:null,route:null}
  if(single)a.gridFootprint=1
  g.actors=[h,a];g.rivals=[a];g.pendingStrikes.length=0
  const label=single?'1x1 covered control':'2x2 ashJackal'
  const expected=!single
  const targetCell=single?[1063,-114]:[1063.5,-113.5]
  assert.equal(extent(h),0,'Shooter must occupy one cell')
  assert.equal(extent(a),single?0:.5,label+' footprint')
  assert.deepEqual(xy(a),[1063,-114],label+' center')
  assert.deepEqual(xy(nearestCell(a,h)),targetCell,label+' nearest cell')
  for(const [from,to,origin,end,direction] of [
    [h,a,[1069,-114],targetCell,'forward'],
    [a,h,targetCell,[1069,-114],'reverse']
  ]){
    const trace={}
    assert.equal(shotClear(from,to,Infinity,trace),expected,label+' '+direction+' visibility')
    assert.equal(trace.reason,expected?'clear':'cover',label+' '+direction+' reason')
    assert.deepEqual([trace.x,trace.z],origin,label+' '+direction+' ray origin')
    assert.deepEqual([trace.u,trace.v],end,label+' '+direction+' ray destination')
  }
  g.fight(h,a,.05)
  assert.equal(g.pendingStrikes.length,Number(expected),label+' ranged strike count')
  if(expected){
    const shot=g.pendingStrikes[0]
    assert.equal(shot.style,'ranged')
    shot.rolled=5
    g.tickStrikes(2)
    assert(a.hp<9999,label+' deterministic ranged impact')
  }else{
    assert.equal(a.hp,9999,label+' must take no damage')
  }
  console.log('Mine:',label,expected?'clear and fired':'covered and blocked')
}

// The legacy mine assertion expects no shot against the unmodified ashJackal.
mineShot(false)
mineShot(true)

const lane=pilotLanes.find(l=>l.name==='Crownspan')
assert(lane,'Missing Crownspan lane')
assert(lane.points_XZY.length>=2,'Missing Crownspan endpoints')
const [sx,sz]=lane.points_XZY[0]
const runner=new Game({server:true,shared:true})
const actor=runner.hero
Object.assign(actor,{x:sx,z:sz,id:'escape',player:true,upper:false,cd:1000})
runner.actors=[actor];runner.rivals=[];runner.running=true
runner.goal=null
runner.walk(266,-350)
assert(runner.goal,'Game.walk rejected Crownspan destination')
assert.deepEqual(xy(runner.goal),[266.5,-349.5],'Crownspan legal tile center')
assert.notDeepEqual(xy(runner.goal),[266,-350],'Raw click must not remain the goal')
const destination={x:runner.goal.x,z:runner.goal.z}
const distance=()=>Math.hypot(actor.x-destination.x,actor.z-destination.z)
const initial=distance()
assert(initial>0,'Crownspan start must differ from destination')
// Fixed simulation steps cover multiple 0.6-second grid ticks, without changing clocks.
let moved=false
for(let i=0;i<48;i++){
  runner.update(.05)
  assert(Number.isFinite(actor.x)&&Number.isFinite(actor.z),'Invalid runner position')
  if(actor.x!==sx||actor.z!==sz)moved=true
  if(distance()===0)break
  assert(runner.goal,'Crownspan goal lost before arrival')
  assert.deepEqual(xy(runner.goal),xy(destination),'Crownspan goal changed during movement')
}
assert(moved,'Game.update did not move the Crownspan runner')
assert(distance()<initial,'Runner made no net progress toward the accepted tile center')
console.log('Crownspan: accepted',xy(destination),'initial movement', [sx,sz],'to',xy(actor))
