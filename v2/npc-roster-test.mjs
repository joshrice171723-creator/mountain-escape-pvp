import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {nearestGrid} from './navigation.js'
import {saveRivals,restoreRivals,rivalSprint,willingToFight,retreatPoint,planRivals} from './npc-roster.js'
import {trainFighter} from './fighter-build.js'
import {combatLevel} from './progression.js'
const realm=new Realm(null,()=>false,{encounters:true}),sim=realm.sim
const rows=sim.roster
assert.equal(new Set(rows.map(a=>a.rosterId)).size,300)
assert.equal(new Set(rows.map(a=>a.name)).size,300)
assert.equal(sim.rivals.filter(a=>!a.species&&!a.dormant).length,300)
assert.equal(rows.filter(a=>a.member).length,60)
assert.equal(rows.filter(a=>a.gateVisitor).length,12)
assert.equal(rows.filter(a=>a.gateVisitor&&a.z>=0).length,4)
for(const a of rows)assert.equal(combatLevel(a.training.levels),a.level)
for(const row of rows){
  assert.deepEqual(nearestGrid(row,row.x,row.z),{x:row.x,z:row.z},row.rosterId)
  assert.deepEqual(row.home,{x:row.x,z:row.z})
}
const a=rows[0]
trainFighter(a,10000)
assert(a.level>1)
a.bank.push('food')
rows[1].hp=0
rows[1].wait=8
const saved=JSON.parse(JSON.stringify(saveRivals(sim)))
a.bank=[]
rows[1].hp=50
restoreRivals(sim,saved)
assert.deepEqual(JSON.parse(JSON.stringify(saveRivals(sim))),saved)
assert.throws(()=>restoreRivals(sim,saved.slice(1)))
console.log('NPC roster checks passed')
const g=realm.join('p1','Arden')
Object.assign(g.hero,{x:a.x,z:a.z})
assert.equal(g.friend(a.id,true),false)
assert.equal(realm.social.command(g,['invite',a.id]),false)
a.relationships.p1={score:12,hunts:3}
assert.equal(g.friend(a.id,true),true)
assert.equal(realm.social.command(g,['invite',a.id]),true)
assert.equal(realm.social.snapshot('p1').party.length,2)
assert.equal(realm.social.sameParty('p1',a.id),true)
assert(sim.sameParty(a.id,'p1'))
const ally=rows.find(r=>r.level===10&&r.style==='melee'&&r.z<0)
const prey=sim.rivals.find(r=>r.species&&!r.boss&&r.level<5)
Object.assign(a,{x:ally.x,z:ally.z,home:{...ally.home},level:10,hp:100,maxHp:100,style:'melee',risk:50,energy:25,running:false,claimed:10})
Object.assign(g.hero,{x:a.x,z:a.z})
Object.assign(prey,{x:a.x+1,z:a.z,level:1,hp:10,maxHp:10,foe:'p1'})
g.targetId=prey.id
assert.equal(sim.partyTarget(a),prey.id)
assert(!rivalSprint(a,2))
assert(rivalSprint({...a,retreat:2},2))
assert(willingToFight(a,prey,[a,prey]))
assert(!willingToFight(a,{...prey,level:99},[a,prey]))
assert(!willingToFight({...a,bag:[]},prey,[a,prey]))
assert(!willingToFight({...a,hostile:true},{...prey,id:'p1',species:null},[a,prey]))
const escape=retreatPoint(a,prey)
assert(escape&&Math.hypot(escape.x-prey.x,escape.z-prey.z)>1)
sim.advanceBot(a,0,.6)
assert.equal(a.foe,prey.id)
a.foe=null
a.review=0
a.ambition.target=99
planRivals({roster:[a],actors:[],usedSlots:()=>0,townVault:sim.townVault},.6,()=>false)
assert(a.ambition.target<99)
realm.leave('p1')
assert.equal(realm.social.parties.size,0)
console.log('NPC social checks passed')
