import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {region,walkable} from './navigation.js'
import {buildHomeCatalog} from './district-homes.js'
import {stageAssignments} from './district-assign.js'
import {activateRoster,reapplyHome,configureCreature} from './district-activate.js'

const realm=new Realm(),actors=realm.sim.rivals,refs=actors.slice()
const homes=buildHomeCatalog(),byId=new Map(homes.map(h=>[h.id,h]))
const plan=stageAssignments(actors,homes)
const expected=new Map(plan.assignments.map(p=>[p.actorId,p.homeId]))
const regular=actors.filter(a=>byId.get(expected.get(a.id))?.type==='regular')
regular[0].hp=0
regular[0].dead=9
regular[1].hp=Math.ceil(regular[1].maxHp*.4)
const before=structuredClone(actors)
const counts=activateRoster(actors)
assert.deepEqual(counts,{assigned:545,reserved:148,preserved:27,regular:440,rivals:96,bosses:9})
assert.equal(actors.length,720)
assert.equal(actors.filter(a=>a.eliteSlot).length,15)
assert.equal(actors.filter(a=>a.form==='knight').length,8)
assert.equal(actors.filter(a=>a.dormant).length,244)
assert.equal(regular[0].hp,0)
assert.equal(regular[0].dead,9)
assert(regular[1].hp>0&&regular[1].hp<regular[1].maxHp)
const conserved=['id','gold','bag','equipped','quiver','claimed','xp','kills']
for(const [i,a] of actors.entries()){
  const old=before[i]
  assert.equal(a,refs[i])
  for(const key of conserved)assert.deepEqual(a[key],old[key],a.id+' '+key)
  if(plan.preserved.includes(a.id)){assert.deepEqual(a,old);continue}
  if(plan.reserved.includes(a.id)){
    assert(a.dormant&&a.districtRole==='reserve'&&!a.homeId)
    continue
  }
  assert.equal(a.homeId,expected.get(a.id))
  const h=byId.get(a.homeId)
  assert.deepEqual([a.districtId,a.districtRole,a.districtCamp,a.districtSlot],[h.zone,h.type,h.camp,h.slot])
  assert.deepEqual(a.eliteSlot,h.elite)
  assert.deepEqual(a.home,{x:h.x,z:h.z})
  assert.deepEqual([a.x,a.z,a.upper],[h.x,h.z,h.upper])
  assert(walkable(a.x,a.z),a.homeId)
  assert.equal(a.dormant,h.type==='rival')
  if(h.type==='regular'){
    const knight=h.name==='Sunspire Knight'
    assert.equal(a.form,knight?'knight':h.slot)
    assert.equal(a.biome,region(a.x,a.z))
    assert.equal(a.species,['knight','boar','golem','giant'].includes(a.form)?'golem':'wolf')
    assert.equal(a.level,a.beastSkill)
    assert(a.level>=1&&a.maxHp>0)
    assert(Object.values(a.resistances).every(n=>n===a.defence))
    if(knight)assert.deepEqual([a.name,a.armed,a.armored,a.tier,a.style],[h.name,true,true,3,'melee'])
  }else{
    for(const key of ['name','species','boss','dragonType','style','gearPower','hp','maxHp','level','spell','resistances'])
      assert.deepEqual(a[key],old[key],a.id+' lost combat kit '+key)
    if(h.type==='rival')assert.equal(a.rivalRole,h.name)
    else assert.equal(a.name,h.name)
  }
  if(a.species){
    const fresh=reapplyHome(structuredClone(old),a)
    for(const key of ['homeId','districtRole','x','z','home','form','species','level','maxHp','name'])
      assert.deepEqual(fresh[key],a[key],a.id+' respawn '+key)
  }
}

// Simulate an elite moving away, one active rival and a serialized restart.
// Re-activation must not heal, relocate, blanket-sleep or duplicate them.
const elite=regular.find(a=>a.eliteSlot&&a.hp>0),origin=structuredClone(elite)
const {peak,family,name}=elite.eliteSlot
elite.eliteActive=true
elite.home={x:peak.x,z:peak.z}
Object.assign(elite,elite.home)
configureCreature(elite,family,37,region(peak.x,peak.z),name)
actors.find(a=>a.districtRole==='rival').dormant=false
const restart=JSON.parse(JSON.stringify(actors)),saved=structuredClone(restart)
assert.deepEqual(activateRoster(restart),counts)
assert.deepEqual(restart,saved)
delete elite.eliteActive
reapplyHome(elite)
for(const key of ['home','name','level','species','form','style','maxHp','eliteSlot'])
  assert.deepEqual(elite[key],origin[key],'Elite return '+key)
const malformed=structuredClone(restart)
const assigned=malformed.filter(a=>a.homeId)
assigned[1].homeId=assigned[0].homeId
const fault=structuredClone(malformed)
assert.throws(()=>activateRoster(malformed),/Invalid or duplicate/)
assert.deepEqual(malformed,fault)
assert.throws(()=>activateRoster(actors.slice(1)),/720 indexed/)
assert.throws(()=>reapplyHome(actors[0],actors[1]),/ID mismatch/)
console.log('District activation, replacement, restart and conservation checks passed',counts)
