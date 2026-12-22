import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {STEP,ticks} from './gameplay-clock.js'
import {shotTiles,standardReach} from './equipment.js'
import {combatDistance} from './combat-grid.js'
import {ITEMS,contactTime} from './game.js'

for(const [id,normal,long] of [['shortBow1',7,9],['crossbow1',7,9],['heavyCrossbow1',8,10],['bow1',10,10],['staff1',10,10]]){
  const w=ITEMS[id]
  for(const stance of ['balanced','defensive']){
    const n=stance==='defensive'?long:normal
    assert.equal(shotTiles(w.style,w,stance),n)
    for(const z of [0,n])for(const dx of [n,n+1])
      assert.equal(combatDistance({x:0,z:0,gridFootprint:1},{x:dx,z,gridFootprint:1})<=n,dx===n)
  }
}
for(const form of ['binder','iceMage']){
  const mage={form,wardIndex:0,species:'wolf',style:'magic'}
  assert.equal(standardReach(mage),10)
}
for(const style of ['magic','ranged']){
  assert.equal(standardReach({species:'wolf',style}),style==='magic'?6:7)
  for(const stance of ['defensive','balanced'])for(const w of Object.values(ITEMS)){
    if(w.style!==style||w.slot!=='weapon')continue
    const n=standardReach({style,stance,rosterId:'founder1'},w)
    assert.equal(n,standardReach({style,stance,player:true},w))
    assert(n<=10)
  }
}
const realm=new Realm(),g=realm.join('archer','Archer'),victim=realm.join('target','Target')
realm.sim.rivals.length=0
realm.syncActors()
const a=g.hero,b=victim.hero
const cooldown={bow1:4,crossbow1:4,sword1:3,dagger1:2,greatSword1:5}
function start(weapon,distance){
  realm.step(STEP)
  realm.weather='Sun' // Isolate base cooldowns from the storm's 10% ranged penalty.
  const style=/bow/.test(weapon)?'ranged':'melee'
  Object.assign(a,{x:0,z:-48,hp:80,style,armed:true,equipped:{weapon},cd:0,stance:'balanced',
    bag:style==='ranged'?[weapon.startsWith('crossbow')?'bolt':'arrow']:[]})
  Object.assign(b,{x:distance,z:-48,level:a.level,hp:100,maxHp:100,autoRetaliate:false})
  g.events.length=0
  const random=Math.random
  // Exercise the real combat formula with a repeatable, non-critical hit.
  Math.random=()=>.1
  try{g.fight(a,b,STEP)}finally{Math.random=random}
  assert.equal(a.bag.length,0)
  assert.equal(a.cd,cooldown[weapon]*STEP,weapon)
  const event=g.events.find(e=>e.type==='attack')
  assert(event?.castId,weapon)
  const travel=style==='melee'?0:ticks(contactTime(style,weapon,distance,a.stance))
  assert.equal(event.flight,travel*STEP)
  if(travel){
    assert.equal(b.hp,100)
    assert(!g.events.some(e=>e.type==='damage'))
    assert.equal(g.pendingStrikes[0].dueTick,g.worldTick+travel)
  }
  return event
}
for(const weapon of ['bow1','crossbow1','sword1','dagger1','greatSword1']){
  const ranged=weapon.includes('bow')
  const attack=start(weapon,ranged?(weapon==='bow1'?10:7):1)
  const xp=g.skillXP.ranged
  a.style='magic'
  if(ranged){
    b.x+=1
    realm.step(attack.flight-.05)
    assert.equal(b.hp,100)
    assert.equal(g.skillXP.ranged,xp)
    realm.step(.05)
    assert(g.skillXP.ranged>xp)
  }
  const hit=g.events.find(e=>e.type==='damage'&&e.castId===attack.castId)
  assert(hit?.amount>0,weapon)
  assert.equal(b.hp,100-hit.amount)
  assert.equal(g.events.filter(e=>e.type==='damage'&&e.castId===attack.castId).length,1)
  assert.equal(g.pendingStrikes.length,0)
}
assert(contactTime('ranged','bow1',12)>contactTime('ranged','crossbow1',12))
assert(contactTime('ranged','bow1',12)>contactTime('ranged','bow1',2))
// Standard melee settles on release. Moving out of reach before release prevents a hit.
realm.step(STEP)
Object.assign(a,{x:0,z:-48,style:'melee',equipped:{weapon:'sword1'},cd:0,root:1})
Object.assign(b,{x:5,z:-48,hp:100})
g.events.length=0
g.fight(a,b,STEP)
assert.equal(b.hp,100)
assert(!g.events.some(e=>e.type==='attack'||e.type==='damage'))
a.root=0
start('bow1',10)
b.z=1
realm.step(2*STEP)
assert.equal(b.hp,100)
assert(g.events.some(e=>e.type==='fizzle'))
start('crossbow1',7)
realm.leave('target')
realm.step(2*STEP)
assert.equal(g.pendingStrikes.length,0)
assert.equal(b.hp,100)
console.log('Arrow, bolt, melee, range, timing, XP and cancellation checks passed')
