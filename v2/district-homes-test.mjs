import assert from 'node:assert/strict'
import batch from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {pilotBlocked,pilotTravel} from './pilot-ground.js'
import {buildHomeCatalog} from './district-homes.js'

const records=[...batch.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
const homes=buildHomeCatalog()
const count=predicate=>homes.filter(predicate).length
assert(Object.isFrozen(homes)&&homes.every(Object.isFrozen))
assert.equal(new Set(homes.map(h=>h.id)).size,545)
assert.equal(new Set(homes.map(h=>h.zone)).size,20)
assert.equal(count(h=>h.type==='regular'),440)
assert.equal(count(h=>h.type==='rival'),96)
assert.equal(count(h=>h.type==='boss'),9)
assert.equal(count(h=>h.actor==='Sunspire Knight'&&h.actor!==h.slot),8)
assert.equal(count(h=>h.elite&&h.type==='regular'),15)
assert.equal(count(h=>h.type==='boss'&&h.zone==='13'),2)
assert.equal(count(h=>h.type==='boss'&&h.zone==='18'),2)
assert.deepEqual(['objective','small camp','regional patrol','independent'].map(k=>count(h=>h.assignment===k)),[154,154,88,44])
assert.deepEqual(['home','short patrol','regional patrol','independent roam'].map(k=>count(h=>h.behavior===k)),[233,75,88,44])
for(const d of records){
  const rows=homes.filter(h=>h.district===d.district)
  assert.equal(rows.length,d.survey.spawns.length)
  for(const t of d.survey.spawns){
    const h=rows.find(v=>v.sourceId===(t.id||'boss:'+t.name))
    assert(h)
    assert.deepEqual([h.actor,h.type,h.x,h.z,h.surveyY],[t.name,t.type,t.x,t.z,t.Y])
    assert.equal(h.y,pilotTravel(h.x,h.z,false))
    assert.equal(h.upper,false)
    assert(!pilotBlocked(h.x,h.z,h.upper))
  }
}
assert.equal(homes.find(h=>h.id==='01:E15').elite.name,'Thornjaw')
assert.equal(homes.find(h=>h.id==='20:boss:Vesper, the Last Dragon').x,42)
assert.deepEqual(buildHomeCatalog([...records].reverse().map(d=>({...d,
  survey:{...d.survey,spawns:[...d.survey.spawns].reverse()}}))),homes)

function reject(edit,reason){
  const d=records[0],survey=d.survey
  const copy={...survey,spawns:structuredClone(survey.spawns),climbs:structuredClone(survey.climbs)}
  edit(copy)
  assert.throws(()=>buildHomeCatalog([{...d,survey:copy},...records.slice(1)]),reason)
}
reject(s=>s.spawns[0].x=NaN,/coordinates/)
reject(s=>s.spawns[0].z=-1120,/coordinates/)
reject(s=>s.spawns[0].type='player',/type or ID/)
reject(s=>s.spawns[0].slot='unknown',/actor or slot/)
reject(s=>s.spawns[1].id=s.spawns[0].id,/duplicate ID/)
reject(s=>Object.assign(s.spawns[1],{x:s.spawns[0].x,z:s.spawns[0].z}),/duplicate position/)
reject(s=>Object.assign(s.spawns[0],{x:-183,z:-33}),/blocked or missing surface/)
reject(s=>s.climbs[0].elite_slot='E999',/unassigned elite/)
reject(s=>s.spawns.find(t=>t.id==='E5').Y+=1,/unapplied correction/)
assert.deepEqual(buildHomeCatalog(),homes)
console.log('M08 catalog verified: 545 homes, 15 elite reservations and isolated rejection fixtures')
