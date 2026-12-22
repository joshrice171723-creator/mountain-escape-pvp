import {beginRound,endRound} from './gameplay-clock.js'
import assert from 'node:assert/strict'
import {Game} from './game.js'
import {Realm} from './realm.js'
import {advanceMine} from './mine-life.js'
import {meleeContact,shotClear} from './combat-grid.js'
let now=Date.now(),seed=72
Date.now=()=>now
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
for(const [mode,g] of [['Solo',new Game()],['Realm',new Realm(null,()=>false,{encounters:true}).join('probe','Scout')]]){
  const h=g.hero
  g.save=()=>{}
  g.levels.ranged=12
  h.equipped={weapon:'bow1'}
  g.stats()
  h.quiver={id:'arrow',n:100000}
  assert.equal(h.style,'ranged')
  const camps=g.rivals.filter(a=>a.mineSlot&&a.id.endsWith('-1')&&a.card.rail)
  assert.equal(camps.length,62)
  let kills=0,longest=0
  for(const a of camps){
    const [x,z]=a.card.pull[0]
    Object.assign(h,{x,z,cd:0,aggro:{}})
    const home={...a.home}
    let tile=null,t=0,last=a.hp
    assert.ok(shotClear(h,a,6))
    while(a.hp>0&&++t<2000){
      const hp=h.hp
      now+=600
      beginRound([g],(g.worldTick||0)+1)
      g.tickActor(h,.6)
      g.tickActor(a,.6)
      g.fight(h,a,.6,true)
      g.bot(a,g.rivals.indexOf(a),.6)
      endRound([g])
      if(!a.hp)break
      const label=mode+' '+a.id+' tick '+t
      assert.equal(a.foe,h.id,label)
      assert.ok(!a.returning&&!a.warning&&!a.mineWarning&&!meleeContact(a,h),label)
      assert.ok(a.hp<=last&&h.hp>=hp,label+JSON.stringify([a.hp,last,h.hp,hp]))
      assert.deepEqual([h.x,h.z],[x,z],label)
      if(tile)assert.deepEqual([a.x,a.z],tile,label)
      if(t===4)tile=[a.x,a.z]
      last=a.hp
    }
    assert.ok(tile&&shotClear(h,a,10),a.id)
    assert.equal(a.hp,0,a.id)
    assert.ok(a.mineUntil>now)
    now=a.mineUntil-1
    advanceMine(g,a,.6)
    assert.equal(a.hp,0)
    now++
    advanceMine(g,a,.6)
    assert.equal(a.hp,a.maxHp,a.id)
    assert.deepEqual([a.x,a.z],[home.x,home.z])
    assert.ok(!a.foe&&!a.returning&&!a.rangedPressure)
    longest=Math.max(t,longest)
    kills++
    console.log(mode,a.id,x,z,t,tile)
  }
  console.log({mode,kills,longest})
}
