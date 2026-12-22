import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {GATES} from './instances.js'
import {buildHomeCatalog} from './district-homes.js'
import {stageAssignments} from './district-assign.js'

const homes=buildHomeCatalog()
const realm=new Realm()
const actors=realm.sim.rivals
const byId=new Map(homes.map(h=>[h.id,h]))
const copy=structuredClone(actors)
assert.equal(actors.length,720)
assert.equal(homes.length,545)
const plan=stageAssignments(actors,homes)
assert.deepEqual(actors,copy,'staging changed the source roster')
assert(Object.isFrozen(plan)&&Object.isFrozen(plan.assignments))
const links=new Map(plan.assignments.map(p=>[p.actorId,p.homeId]))
const changes=new Map(plan.appearanceChanges.map(c=>[c.actorId,c]))
assert.equal(changes.size,20)
assert.equal(plan.appearanceChanges.length,changes.size)
assert.equal(links.size,545)
assert.deepEqual(plan.pending,[])
assert.equal(plan.reserved.length,148)
assert.equal(plan.preserved.length,27)
const allActors=[...links.keys(),...plan.reserved,...plan.preserved]
const allHomes=[...links.values(),...plan.pending]
assert.equal(links.size,plan.assignments.length)
assert.equal(allActors.length,actors.length)
assert.equal(allHomes.length,homes.length)
assert.deepEqual(new Set(allActors),new Set(actors.map(a=>a.id)))
assert.deepEqual(new Set(allHomes),new Set(byId.keys()))
for(let i=75;i<=101;i++)assert(plan.preserved.includes('r'+i),'Offworld camp '+i)
let named=0,pilot=0
for(const a of actors){
  const h=byId.get(links.get(a.id))
  if(a.boss||a.dragonType){
    assert.equal(h?.name,a.name,'Named encounter '+a.id)
    assert.equal(h.type,'boss')
    named++
  }
  if(a.pilotId!=null){
    assert.equal(h?.id,'06:'+a.pilotId)
    pilot++
  }
  const change=changes.get(a.id)
  if(change){
    assert(a.species&&!a.pilotId&&!a.boss&&!a.dragonType)
    assert.equal(h.type,'regular')
    assert.notEqual(h.zone,'06')
    assert.equal(change.homeId,h.id)
    assert.equal(change.fromForm,a.form??a.species)
    assert.equal(change.toForm,h.slot)
    assert.equal(change.plannedName,h.name)
    assert.notEqual(change.fromForm,change.toForm)
    const d2=b=>(b.home.x-h.x)**2+(b.home.z-h.z)**2
    for(const other of actors)if(other.species&&plan.reserved.includes(other.id)&&!other.boss&&!other.dragonType)
      assert(d2(a)<=d2(other),'Closer unused regular actor for '+h.id)
  }else if(h?.type==='regular')assert.equal(h.slot??h.name,a.form??a.species)
  if(h?.type==='rival')assert(!a.species)
}
assert.equal(named,9)
assert.equal(pilot,29)

// Current poses, combat state and delivery order cannot change camp ownership.
const moved=structuredClone(actors).reverse()
for(const a of moved)Object.assign(a,{x:0,z:2.7,hp:0,dead:7})
assert.deepEqual(stageAssignments(moved,[...homes].reverse(),plan),plan)
const extra=[{id:'p17',player:true},{id:'merchant'},{id:'r720',home:{x:0,z:-30}}]
const extended=stageAssignments([...actors,...extra],homes)
assert.deepEqual(extended.assignments,plan.assignments)
for(const a of extra)assert(extended.preserved.includes(a.id))
const missingPilot=actors.find(a=>a.pilotId&&a.species)
const withoutPilot=stageAssignments(actors.filter(a=>a!==missingPilot),homes)
assert(withoutPilot.pending.includes(links.get(missingPilot.id)),'Missing pilot home cannot be reassigned')
const absent=actors.find(a=>a.boss==='titan')
const partial=stageAssignments(actors.filter(a=>a!==absent),homes)
assert(partial.pending.includes(links.get(absent.id)),'Missing boss home must wait')
assert.equal(partial.assignments.length,plan.assignments.length-1)

// Round-trip an isolated realm and a copied profile. The assignment ledger
// stays external to the save. Rejoining must not add actors, items or rewards.
realm.join('p1','Offline')
const original=realm.profile('p1')
const portal=GATES.find(g=>g.toX===700)
Object.assign(original.hero,{x:portal.toX,z:portal.toZ,returnGate:portal.id})
const profileState=p=>({bag:p.hero.bag,equipped:p.hero.equipped,gold:p.gold,bankGold:p.bankGold,
  xp:p.xp,stash:p.stash,kills:p.kills,returnGate:p.hero.returnGate,quests:p.quests})
function reconnect(r,profile){
  r.join('p1','Offline',structuredClone(profile))
  assert.deepEqual(profileState(r.profile('p1')),profileState(original))
  assert.equal(r.players.get('p1').hero.returnGate,portal.id)
  assert.deepEqual(stageAssignments(r.sim.rivals,homes,plan),plan)
  r.leave('p1')
}
realm.leave('p1')
reconnect(realm,original)
const snapshot=realm.world()
const restarted=new Realm(structuredClone(snapshot))
reconnect(restarted,original)
reconnect(restarted,original)
assert.deepEqual(restarted.sim.rivals.map(a=>a.id),copy.map(a=>a.id))

// Invalid input and a truncated checkpoint must never modify the last good plan.
const before=JSON.stringify(plan)
const bad=structuredClone(homes)
bad[0].x+=1
assert.throws(()=>stageAssignments(actors,bad),/Invalid home/)
assert.throws(()=>stageAssignments([...actors,actors[0]],homes),/duplicate actor/)
assert.throws(()=>stageAssignments(actors,[...homes,homes[0]]),/duplicate home/)
const interrupted=structuredClone(plan)
interrupted.assignments.pop()
assert.throws(()=>stageAssignments(actors,homes,interrupted),/Incomplete checkpoint/)
const changed=structuredClone(plan)
changed.appearanceChanges[0].toForm='unauthorized'
assert.throws(()=>stageAssignments(actors,homes,changed),/Conflicting checkpoint/)
const conflict=structuredClone(plan)
conflict.assignments[0].homeId=conflict.assignments[1].homeId
assert.throws(()=>stageAssignments(actors,homes,conflict),/Conflicting checkpoint/)
assert.equal(JSON.stringify(plan),before)
assert.deepEqual(stageAssignments(snapshot.rivals,homes,JSON.parse(before)),plan)
console.log(JSON.stringify({actors:actors.length,homes:homes.length,named,pilot,assigned:links.size,appearanceChanges:changes.size,
  reserved:plan.reserved.length,preserved:plan.preserved.length,pending:plan.pending.length,
  scope:'Dormant mapping, offline realm restart and checkpoint fault checks'}))
