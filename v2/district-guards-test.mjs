import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {Territories,TERRITORIES} from './territories.js'
import {createSiegeGuards,suppressGuardRespawn} from './district-guards.js'

const realm=new Realm(null,()=>false,{encounters:true})
const {sim}=realm,actors=sim.rivals
const guards=createSiegeGuards(actors)
const posts=actors.filter(a=>guards.guardIds.includes(a.id))
const records=posts.map(a=>[a.id,a.homeId,a.districtCamp])
assert.deepEqual(posts.map(a=>a.homeId).sort(),Array.from({length:8},(_,i)=>'12:E'+(269+i)))
assert.equal(posts.filter(a=>a.districtCamp==='C68').length,4)
assert.equal(posts.filter(a=>a.districtCamp==='C69').length,4)
assert.equal(actors.filter(a=>a.districtId==='12'&&a.districtRole==='regular'&&!posts.includes(a)).length,12)
assert.throws(()=>createSiegeGuards(actors.filter(a=>a!==posts[0])),/eight unique/)
assert.throws(()=>createSiegeGuards([...actors,posts[0]]),/eight unique/)
const territory=new Territories(realm.social)
territory.guards=guards
const index=TERRITORIES.findIndex(t=>t.id==='sunspire')
const banner=TERRITORIES[index],zone=territory.zones[index]
const first=realm.join('p1','First'),second=realm.join('p2','Second')
const move=(g,x,z)=>Object.assign(g.hero,{x,z})
const timeline=[]
let seconds=0
function advance(dt){
  for(const a of posts)if(a.hp<=0)sim.bot(a,actors.indexOf(a),dt)
  territory.tick(realm.players,dt)
  seconds+=dt
  timeline.push({seconds,alive:guards.alive,siege:guards.active,capture:zone.seconds,contested:zone.contested})
}

// Crossing the bridge alone cannot suppress a kill. A hostile encounter in
// the outer yard starts suppression before anyone reaches the banner.
move(first,190,-603)
posts[0].hp--
advance(1)
assert(!guards.active)
move(first,171,-627)
advance(1)
assert(!guards.active)
posts[0].foe=first.hero.id
advance(1)
assert(guards.active)
posts[0].foe=null
move(first,190,-603)
advance(1)
assert(!guards.active)
move(first,171,-627)
posts[0].hp--
advance(1)
assert(guards.active)
assert.equal(zone.seconds,0)

for(const a of posts){
  sim.die(a,first.hero)
  assert.equal(a.wait,24)
  assert(suppressGuardRespawn(a))
}
const untouched=actors.find(a=>a.districtId==='12'&&a.districtRole==='regular'&&!posts.includes(a))
assert(!suppressGuardRespawn({...untouched,hp:0,siegeHeld:true}))
const restored=structuredClone(actors)
const rebound=createSiegeGuards(restored)
assert(rebound.active&&rebound.alive===0)
assert.deepEqual(rebound.guardIds,guards.guardIds)
assert(restored.filter(suppressGuardRespawn).length===8)
advance(30)
assert.equal(guards.alive,0)
assert(posts.every(a=>a.wait===24))
move(first,banner.x,banner.z)
advance(20)
move(second,banner.x+1,banner.z)
advance(35)
assert(zone.contested&&zone.seconds===20&&guards.active&&guards.alive===0)
move(second,0,2.7)
advance(39.95)
assert(!zone.owner&&guards.active&&guards.alive===0)
advance(.05)
assert.equal(zone.owner?.id,first.hero.id)
assert(!guards.active)
assert(posts.every(a=>a.wait===24&&!suppressGuardRespawn(a)))
// Normal cooldown and collision rules resume. A player on one home must
// delay that spawn without keeping the other seven dead.
move(first,posts[0].home.x,posts[0].home.z)
advance(23.95)
assert.equal(guards.alive,0)
advance(.1)
assert.equal(guards.alive,7)
assert.equal(posts[0].wait,1)
move(first,0,2.7)
advance(1)
assert.equal(guards.alive,8)
assert.deepEqual(posts.map(a=>[a.id,a.homeId,a.districtCamp]),records)
for(const a of posts){
  assert(a.hp===a.maxHp&&a.form==='knight')
  assert.deepEqual([a.x,a.z],[a.home.x,a.home.z])
}
move(second,banner.x,banner.z)
advance(5)
assert(guards.active)
move(second,0,2.7)
advance(1)
assert(!guards.active&&zone.seconds===0)
console.log(JSON.stringify({records,timeline}))
