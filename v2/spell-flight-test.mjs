import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {spellFlight} from './game.js'

const realm=new Realm(),g=realm.join('mage','Caster'),victim=realm.join('other','Opponent')
realm.sim.rivals.length=0
realm.syncActors()
const a=g.hero,b=victim.hero
Object.assign(a,{x:0,z:-48,style:'magic',armed:true,equipped:{weapon:'staff1'},hp:30,autocast:true})
Object.assign(b,{x:10,z:-48,level:a.level,hp:100,maxHp:100,autoRetaliate:false})
g.combatStats=()=>({speed:2,accuracy:1,minHit:12,maxHit:12,set:0})
function shoot(){
  a.cd=0;a.bag=['rune'];a.style='magic'
  g.fight(a,b,.05)
  const launch=realm.snapshot('mage').events.find(e=>e.type==='attack')
  assert(launch?.flight>0&&launch.castId)
  assert.equal(a.bag.length,0)
  assert.equal(a.cd,2)
  return launch
}
const first=shoot()
assert.equal(first.flight,spellFlight(10))
assert(spellFlight(2)<first.flight&&first.flight<spellFlight(26))
assert.equal(b.hp,100)
const xp=g.skillXP.magic
b.x+=2
a.style='melee'
realm.step(first.flight-.05)
assert.equal(b.hp,100)
assert.equal(g.skillXP.magic,xp)
assert(!realm.snapshot('other').events.some(e=>e.type==='damage'))
realm.step(.05)
assert.equal(b.hp,88)
assert(g.skillXP.magic>xp)
const events=realm.snapshot('other').events.filter(e=>e.type==='damage')
assert.equal(events.length,1)
assert.equal(events[0].castId,first.castId)
assert.equal(events[0].x,b.x)
assert.equal(events[0].actorId,'hero')
assert.equal(events[0].amount,12)
shoot()
b.z=3
realm.step(.1)
b.z=-48
realm.step(1.7)
assert.equal(b.hp,88)
assert.equal(g.pendingStrikes.length,0)
shoot()
realm.leave('other')
realm.step(2)
assert.equal(b.hp,88)
assert.equal(g.pendingStrikes.length,0)
console.log('Spell travel, resource timing, moving target, XP, safety and disconnect passed')
