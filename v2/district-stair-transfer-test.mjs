import assert from 'node:assert/strict'
import {Game} from './game.js'
import {Realm} from './realm.js'
import {STEP as dt} from './gameplay-clock.js'
import {walkable} from './navigation.js'
import {towerRoute,towerLevelAt} from './district-stairs.js'
import {stairTransfers,stairDirection} from './district-stair-transfer.js'

const fresh=()=>Object.assign(new Game({server:true,shared:true}),{iceMember:true})
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function at(h,p){
  assert(distance(h,p)<.001,'Expected '+[p.x,p.z]+' got '+[h.x,h.z])
  assert.equal(h.towerY,p.towerY)
  assert(!h.upper&&!h.route)
}
function approach(g,index,from,to){
  assert(g.towerStairs(index))
  assert.equal(g.goal.stairIndex,index)
  const h=g.hero
  let steps=0
  while(g.goal&&steps++<240){
    const old={x:h.x,z:h.z,towerY:h.towerY}
    g.worldTick=(g.worldTick??0)+1
    g.tick(dt,false)
    if(h.towerY!==old.towerY){
      assert(distance(old,from)<=.1,'Transferred before entry')
      assert(!g.goal)
    }else assert(Math.max(Math.abs(old.x-h.x),Math.abs(old.z-h.z))<=1+1e-6,'Skipped approach')
  }
  assert(steps>1&&steps<=240,'Expected a walk to tower '+index+' from '+JSON.stringify(from)+' at '+JSON.stringify([h.x,h.z,h.towerY]))
  at(h,to)
}
assert.equal(stairTransfers.length,6)
for(const {index,s,foot,top} of stairTransfers){
  const g=fresh(),h=g.hero
  assert(walkable(foot.x,foot.z))
  assert.equal(towerLevelAt(top.x,top.z,top.towerY)?.level,'deck')
  assert(!g.towerStairs(index),'Remote request from town')
  const ground={...foot,x:foot.x+1}
  Object.assign(h,ground)
  assert.equal(stairDirection(h,index),'up')
  for(const bad of [-1,6,NaN,Infinity,.5,null,{},[index],String(index)])assert(!g.towerStairs(bad))
  assert(!g.towerStairs((index+1)%6))
  for(const patch of [{hp:0},{dead:1},{upper:true},{root:1},{shortcutY:0},{towerY:s.deckY+2}]){
    const copy={...h}
    Object.assign(h,patch)
    assert(!g.towerStairs(index),JSON.stringify(patch))
    for(const k of Object.keys(patch))if(!(k in copy))delete h[k]
    Object.assign(h,copy)
  }
  g.shortcut={}
  assert(!g.towerStairs(index))
  g.shortcut=null
  assert(g.towerStairs(index))
  g.move(1,0)
  assert(!g.goal)
  g.move(0,0)
  assert(g.towerStairs(index))
  g.target(null)
  assert(!g.goal)
  assert(g.towerStairs(index))
  h.root=2
  g.tick(dt,false)
  assert(!g.goal&&h.towerY==null)
  h.root=0
  approach(g,index,foot,top)
  assert.equal(stairDirection(h,index),'down')
  assert(!g.towerStairs((index+1)%6))
  const saved=fresh()
  assert(saved.restoreCharacter(g.character()))
  at(saved.hero,top)
  Object.assign(h,{x:s.xMax+1,z:s.zSouth+.45})
  approach(g,index,top,foot)
  // Only simulation time can advance the status clocks.
  Object.assign(h,{skull:60,slow:5,weaken:6,cd:2})
  Object.assign(g,{combatTimer:7,shortcutLock:9})
  const hp=h.hp
  let elapsed=0
  for(const end of [top,foot]){
    assert(g.towerStairs(index))
    g.tick(dt,false)
    at(h,end)
    elapsed+=dt
    assert(h.hp===hp&&h.skull>=60-elapsed-1e-6&&h.slow>=5-elapsed-1e-6&&h.weaken>=6-elapsed-1e-6&&h.cd>=2-elapsed-1e-6)
    assert(g.combatTimer>=7-elapsed-1e-6&&g.shortcutLock>=9-elapsed-1e-6)
  }
  const path=towerRoute(s)
  for(const [a,b,end] of [[path[0],path[1],foot],[path.at(-3),path.at(-2),top]]){
    Object.assign(h,{x:a.x,z:(a.z+b.z)/2,towerY:(a.y+b.y)/2})
    assert.equal(towerLevelAt(h.x,h.z,h.towerY)?.level,'stairs')
    assert(g.towerStairs(index))
    g.tick(dt,false)
    at(h,end)
  }
}

const realm=new Realm(),g=realm.join('p1','Walker'),peer=realm.join('p2','Watcher')
const {foot,top,index}=stairTransfers[0]
Object.assign(g.hero,foot)
assert(g.towerStairs(index))
assert.equal(realm.snapshot('p1').stairTarget,index)
g.tick(dt,false)
assert.equal(realm.snapshot('p1').stairTarget,null)
assert.equal(realm.snapshot(peer.hero.id).rivals.find(a=>a.id==='p1').towerY,top.towerY)
const profile=realm.profile('p1')
realm.leave('p1')
at(realm.join('p1','Walker',profile).hero,top)
console.log('Six tower transfers, both directions, flight exits, status, cancellation, snapshots and reconnect passed')
