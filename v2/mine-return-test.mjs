import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {soloGame} from './solo-profiles.js'
import {gridSweep} from './navigation.js'
import {meleeContact} from './combat-grid.js'
import {STEP} from './gameplay-clock.js'

globalThis.localStorage={getItem:()=>null,setItem(){}}
const guards=['M12W-1-G14','M12X-1-G16','M12Y-1-G21','M12Z-1-G20']
const point=(a,n)=>({x:a.home.x+n,z:a.home.z})
const pose=(g,p)=>{
  Object.assign(g.hero,p,{hp:1000,maxHp:1000,root:0,upper:false,route:null})
  g.running=false
  g.move(0,0)
  g.save=()=>true
}
// Timing comparison only, see ../audit/v88/field/QA.md for access details.
// Old School edition https://oldschool.runescape.wiki/w/Game_tick
// RuneLite 1.13.10 https://static.runelite.net/runelite-api/apidocs/net/runelite/api/events/GameTick.html
// Mountain Escape owns the 600 ms turn, leash, occupied tiles and warnings.
// Isolate one real ore guard per mine, keeping normal walking and occupancy.
for(const scenario of ['disconnect','blocked','death']){
  const realm=scenario==='death'?null:new Realm(null,()=>false,{encounters:true})
  const observer=realm?.join('miner','Miner')
  const world=realm?.sim??soloGame()
  const group=guards.map(card=>world.rivals.find(a=>a.mineSlot==='mine-'+card+'-1'))
  world.rivals=group
  if(realm)realm.syncActors()
  else world.actors=[world.hero,...group]
  const step=(n=1)=>{while(n--)realm?realm.step(STEP):world.update(STEP)}
  for(const [i,a] of group.entries()){
    const runner=realm?realm.join('runner'+i,'Runner'+i):world
    const h=runner.hero
    pose(runner,point(a,4))
    if(observer)pose(observer,point(a,-4))
    step(2)
    assert(!a.foe,'The fourth tile should remain quiet')
    runner.move(-1,0)
    for(let n=-4;n<11;n++)assert(gridSweep(h,a.x+n,a.z,a.x+n+1,a.z))
    step()
    assert.equal(a.foe,h.id,scenario+' '+a.id)
    runner.move(1,0)
    step()
    if(scenario==='blocked')observer.move(1,0)
    step(4)
    assert.equal(a.x,a.home.x+6)
    if(scenario==='blocked'){
      assert.equal(a.foe,h.id,'A miner cannot steal an active pull by walking home')
      let attacks=0
      observer.emit=(type,actor,event)=>{
        if(type==='attack'&&actor===a&&event.targetId===observer.hero.id)attacks++
      }
      observer.move(0,0)
      assert.equal(observer.hero.x,a.home.x)
      step(3)
      runner.move(0,0)
      step(10)
      assert(!a.returning&&meleeContact(a,observer.hero))
      assert.equal(a.foe,observer.hero.id)
      assert(attacks>0,'The guard must fight from an adjacent tile')
      realm.leave(h.id)
    }else{
      if(realm)realm.leave(h.id)
      else{
        runner.move(0,0)
        runner.resolveStrike({a,b:h,style:'melee',rolled:10000,secondary:true})
        assert(!h.hp)
      }
      step(10)
      assert.deepEqual({x:a.x,z:a.z},a.home,scenario+' '+a.id)
      assert(!a.returning&&!a.foe,'No pull from the quiet fourth tile')
      if(!realm)runner.respawn()
    }
  }
  console.log(scenario,'passed in all four mines')
}

// A second visitor already exposed to the guard keeps the fight active.
const realm=new Realm(null,()=>false,{encounters:true})
const miner=realm.join('miner','Miner')
const patrols=realm.sim.rivals.filter(a=>a.mineSlot&&a.card.kind==='Silver')
const guard=realm.sim.rivals.find(a=>a.mineSlot==='mine-'+guards[0]+'-1')
realm.sim.rivals=[guard]
const partner=realm.join('partner','Partner')
pose(miner,point(guard,2))
pose(partner,point(guard,-1))
realm.step(STEP)
assert.equal(guard.foe,partner.hero.id)
guard.hp-=5
const injured=guard.hp
realm.leave(partner.hero.id)
realm.step(STEP)
assert.equal(guard.foe,miner.hero.id,'Keep fighting a second visible miner')
assert.equal(guard.hp,injured,'A continuing fight must not grant a free heal')
miner.move(0,0)

// A departing player must not leave an expired attack in the lane.
assert.equal(patrols.length,4)
for(const [i,a] of patrols.entries()){
  realm.sim.rivals=[a]
  const scout=realm.join('scout'+i,'Scout'+i)
  const [[x,z],[u,v]]=a.card.route
  const dx=Math.sign(u-x),dz=Math.sign(v-z)
  pose(scout,{x:x+dx,z:z+dz})
  pose(miner,{x:x+8*dx,z:z+8*dz})
  const tick=()=>realm.step(STEP)
  tick()
  assert.equal(a.foe,scout.hero.id)
  assert(a.warning)
  realm.leave(scout.hero.id)
  tick()
  assert(!a.warning&&!a.mineWarning)
  const hp=miner.hero.hp
  for(let t=0;t<a.card.period+8&&!a.warning;t++)tick()
  assert.equal(miner.hero.hp,hp,a.name+' inherited a stale attack')
  assert.equal(a.foe,miner.hero.id)
  assert(a.warning,a.name)
  const due=a.warning.due
  assert.equal(due-realm.worldTick,a.card.clock[0])
  if(i%2){
    miner.move(dz,dx)
    for(let step=0;step<(a.card.type==='pool'?3:2);step++)tick()
    miner.move(0,0)
    assert(!a.warning.circles.some(p=>Math.hypot(p.x-miner.hero.x,p.z-miner.hero.z)<=p.r))
  }
  while(realm.worldTick<due-1)tick()
  assert.equal(miner.hero.hp,hp)
  tick()
  if(i%2)assert.equal(miner.hero.hp,hp,'Dodged '+a.card.action)
  else assert(miner.hero.hp<hp,a.card.action+' must hit a stationary target')
}
console.log('Four active silver patrols cancelled stale warnings and gave full dodge windows.')
