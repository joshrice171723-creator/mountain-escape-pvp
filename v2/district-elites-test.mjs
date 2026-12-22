import assert from 'node:assert/strict'
import batch from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {buildHomeCatalog} from './district-homes.js'
import {pilotBlocked,pilotClear,pilotWet,pilotTravel} from './pilot-ground.js'
import {syncElites,summitRoster,eliteAttack,eliteEligible,eliteDamage,
  tickSummit,eliteDefeat,awardElite} from './district-elites.js'

const districts=[...batch.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
const roster=summitRoster(),homes=buildHomeCatalog()
const rows=new Map(roster.map(p=>[p.homeId,p]))
const missing=[]
for(const d of districts)for(const c of d.survey.climbs){
  const zone=d.routes[0].route_id.slice(0,2)
  const slots=[c.elite_slot,...c.trails.flatMap(t=>t.stages.map(s=>s.slot))]
  for(const id of slots)if(!rows.has(zone+':'+id))missing.push([c.name,id])
}
assert.deepEqual(missing,[],'Missing pockets '+JSON.stringify(missing))
assert.equal(rows.size,105)
assert.equal(roster.filter(r=>r.tier==='Silver').length,10)
assert.equal(roster.filter(r=>r.tier==='Gold').length,5)
for(const r of roster){
  assert(Number.isFinite(r.y)&&r.y===pilotTravel(r.x,r.z))
  assert(!pilotWet(r.x,r.z)&&!pilotBlocked(r.x,r.z),r.homeId)
  assert(pilotClear(r.anchor.x,r.anchor.z,r.x,r.z),r.homeId)
  assert(r.shelfRadius>0&&r.shelfRadius<=8)
  for(const b of homes.filter(h=>h.type==='boss')){
    if(b.name==='Skyhold Warden'&&r.peakName==='Skyhold'&&r.tier)continue
    assert(Math.hypot(b.x-r.x,b.z-r.z)>=24,r.homeId+' close to '+b.name)
  }
  for(const q of roster)if(q!==r&&q.peakName===r.peakName){
    assert(r.shelfRadius+q.shelfRadius<Math.hypot(r.x-q.x,r.z-q.z))
  }
}

const actors=homes.filter(h=>h.type!=='rival').map((h,i)=>({
  id:'r'+i,homeId:h.id,districtRole:h.type,name:h.name,eliteSlot:h.elite,
  home:{x:h.x,z:h.z},x:h.x,z:h.z,hp:100,maxHp:100,dead:0,cd:0,bag:[],
  species:'wolf',boss:h.type==='boss'?'boss':undefined
}))
const warden=actors.find(a=>a.name==='Skyhold Warden')
const sky=actors.find(a=>a.eliteSlot?.name==='Featherfang')
const baseline={...sky.home}
syncElites(actors)
assert.equal(actors.filter(a=>a.summitName).length,104)
assert.equal(actors.filter(a=>a.eliteTier).length,14)
assert(!sky.summitName)
warden.hp=0
syncElites(actors)
assert.equal(actors.filter(a=>a.summitName).length,105)
assert.equal(actors.filter(a=>a.districtRole==='regular').length,440)
assert.equal(sky.eliteTier,'Silver')
const snapshot=structuredClone(actors)
syncElites(actors)
assert.deepEqual(actors,snapshot)
warden.hp=100
syncElites(actors)
assert.deepEqual(sky.home,baseline)
assert(!sky.eliteTier&&!sky.summitName)
const owner={hero:{id:'hero'},eliteTokens:0,eliteCosmetics:[]}
for(const tier of ['Silver','Gold']){
  const a=actors.find(a=>a.eliteTier===tier)
  const target={id:'hero',hp:100,x:a.x+1,z:a.z,dead:0}
  const heavy=['giant','boar','golem'].includes(a.form)
  const ordinary=heavy?24+3*a.level:12+2*a.level
  assert.equal(a.maxHp,Math.round(ordinary*(tier==='Gold'?3:1.8)))
  assert.equal(eliteDamage(a,100),tier==='Gold'?120:110)
  assert(eliteAttack(a,target,.05))
  assert.equal(a.eliteWarning.kind,'line')
  assert(!eliteEligible({...target,id:'other'},a))
  assert(eliteEligible(a,target))
  for(let i=0;i<27;i++)assert(eliteAttack(a,target,.05))
  target.z+=2
  assert(eliteAttack(a,target,.05))
  assert.equal(a.eliteWarning,null)
  assert(a.cd>0)
  a.cd=0
  a.hp=Math.floor(a.maxHp*.4)
  if(tier==='Gold'){
    assert(eliteAttack(a,target,.05))
    assert.equal(a.eliteWarning.kind,'slam')
    for(let i=0;i<31;i++)assert(eliteAttack(a,target,.05))
    assert(!eliteAttack(a,target,.05))
  }
  a.hp=0
  a.dead=.001
  const drops=[]
  const reward=eliteDefeat(a,()=>0,drops)
  assert.equal(reward.tokens,tier==='Gold'?2:1)
  assert.equal(a.wait,tier==='Gold'?600:960)
  assert.deepEqual(drops,tier==='Gold'?[]:['food'])
  assert.equal(eliteDefeat(a,()=>0,drops),null)
  assert(awardElite(owner,a))
  assert(!awardElite(owner,a))
  assert(!awardElite(owner,structuredClone(a)))
  tickSummit(a,a.wait-.01,actors)
  assert.equal(a.hp,0)
  tickSummit(a,.05,actors)
  assert.equal(a.hp,a.maxHp)
  assert.equal(a.dead,0)
  assert.equal(a.elitePrize,null)
  const again={...a,hp:0,dead:.001}
  eliteDefeat(again,()=>1,[])
  assert.equal(again.wait,tier==='Gold'?840:1440)
  assert.equal(again.elitePrize.cosmetic,null)
}
assert.equal(owner.eliteTokens,3)
assert.equal(owner.eliteCosmetics.length,1)
assert.equal(eliteDamage({},17),17)
assert.equal(awardElite(owner,{}),null)
console.log('15 summits, 90 stage pockets, 15 elite slots, Warden exclusion, warnings, respawns and rewards passed')
