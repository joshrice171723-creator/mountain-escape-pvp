import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {spellFlight,SPELLS} from './game.js'
import {STEP,ticks} from './gameplay-clock.js'

const realm=new Realm(),g=realm.join('mage','Caster'),victim=realm.join('other','Opponent')
realm.sim.rivals.length=0
realm.syncActors()
const a=g.hero,b=victim.hero
Object.assign(a,{x:.5,z:-47.5,equipped:{weapon:'staff1'},autocast:true})
g.stats()
Object.assign(b,{x:10.5,z:-47.5,level:a.level,hp:10,maxHp:10,autoRetaliate:false})
g.worldTick=realm.worldTick=0
function shoot(){
  b.x=10.5
  a.cd=0;a.bag=['rune'];a.style='magic'
  const rng=Math.random
  let i=0
  try{
    // Control the roll, never the combat result or the recovery timer.
    Math.random=()=>i++===0?0:.999999
    g.fight(a,b,STEP,true)
  }finally{Math.random=rng}
  const launch=realm.snapshot('mage').events.find(e=>e.type==='attack')
  assert(launch?.flight>0&&launch.castId)
  assert.equal(a.bag.length,0)
  assert.equal(a.cd,5*STEP)
  return launch
}
const first=shoot()
assert.equal(first.flight,ticks(spellFlight(10))*STEP)
assert(spellFlight(2)<first.flight&&first.flight<spellFlight(26))
assert.equal(b.hp,10)
const xp=g.skillXP.magic
b.x+=2
a.style='melee'
realm.step(first.flight-.05)
assert.equal(b.hp,10)
assert.equal(g.skillXP.magic,xp)
assert(!realm.snapshot('other').events.some(e=>e.type==='damage'))
realm.step(.05)
assert.equal(b.hp,10-SPELLS.spark.damage)
assert(g.skillXP.magic>xp)
const events=realm.snapshot('other').events.filter(e=>e.type==='damage')
assert.equal(events.length,1)
assert.equal(events[0].castId,first.castId)
assert.equal(events[0].x,b.x)
assert.equal(events[0].actorId,'hero')
assert.equal(events[0].amount,2)
shoot()
b.z=3
realm.step(STEP)
b.z=-47.5
realm.step(STEP)
// One tick inside safe town gives one HP. The earlier missile is cancelled.
const recovered=11-SPELLS.spark.damage
assert.equal(b.hp,recovered)
assert.equal(g.pendingStrikes.length,0)
assert(!realm.snapshot('other').events.some(e=>e.type==='damage'))
shoot()
realm.leave('other')
realm.step(2)
assert.equal(b.hp,recovered)
assert.equal(g.pendingStrikes.length,0)
console.log('Spell travel, resource timing, moving target, XP, safety and disconnect passed')
