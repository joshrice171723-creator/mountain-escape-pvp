import {qualifyDungeon} from './dungeon-test-player.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {DUNGEONS} from './dungeons.js'
import {Realm} from './realm.js'
import {soloGame} from './solo-profiles.js'
import {PACK_SIZE} from './pack-size.js'
import {awardAction,awardView,awardWorld,restoreAwardWorld,tickAwards} from './underground-awards.js'

const vault=DUNGEONS[7]
const [entry,exit]=vault.gates
const count=(g,item)=>g.bag.filter(id=>id===item).length
const snapshot=r=>JSON.parse(JSON.stringify(awardWorld(r.dungeons)))
function travel(g,gate){
  Object.assign(g.hero,{x:gate.x,z:gate.z})
  assert(g.dungeonGate(gate),gate.id)
  Object.assign(g.hero,{x:gate.toX,z:gate.toZ})
}
function interact(g,name){
  const point=vault.gates.find(p=>p.name===name)
  Object.assign(g.hero,{x:point.x,z:point.z})
  g.dungeonGate(point)
}
function party(){
  const realm=new Realm(),members=new Set(['p1','p2'])
  const pair=[...members].map(id=>realm.join(id,id))
  for(const g of pair)qualifyDungeon(g,vault)
  for(const g of pair){
    realm.social.parties.set(g.hero.id,members)
    travel(g,entry)
  }
  const [leader,guest]=pair
  assert.equal(leader.run,guest.run)
  return {realm,leader,guest,run:leader.run}
}
function guardianClaim(run,leader,guest){
  const boss=run.monsters.find(a=>a.vaultGuardian)
  for(const g of [leader,guest])Object.assign(g.hero,boss.home)
  guest.hero.aggro[boss.id]=10
  leader.die(boss,leader.hero)
  const claim=run.awards.claims.find(c=>c.item==='ledgerSignet')
  assert(claim)
  return claim
}
function clock(t){
  let now=Date.now()
  t.mock.method(Date,'now',()=>now)
  return ms=>{now+=ms}
}

test('Realm keeps a cache share for a disconnected carrier when the last teammate exits',t=>{
  const advance=clock(t)
  const {realm,leader,guest,run}=party()
  interact(leader,'Guard seal')
  interact(guest,'Thief seal')
  interact(leader,'Ledger cache')
  const approve={action:'cache',id:run.confirmSeal.id,choice:'Open now'}
  assert(awardAction(leader,approve))
  assert(awardAction(guest,approve))
  assert.equal(count(leader,'sealFragment'),2)
  assert.equal(count(guest,'sealFragment'),0)
  assert(run.cache.pending.has('p2'))
  const save=realm.profile('p2')
  realm.leave('p2')
  travel(leader,exit)
  const data=snapshot(realm)
  assert.equal(data.length,1,'Last teammate discarded a reserved run')
  assert.deepEqual(data[0].cache.pending,['p2'])
  advance(899999)
  const restored=new Realm()
  restoreAwardWorld(restored.dungeons,structuredClone(data))
  const back=restored.join('p2','p2',save)
  assert.equal(back.run?.awards.id,run.awards.id)
  interact(back,'Ledger cache')
  interact(back,'Ledger cache')
  assert.equal(count(back,'sealFragment'),2)
  assert.equal(back.run.cache.pending.size,0)
  assert.equal(count(back,'thiefSeal'),0)
  travel(back,exit)
  assert.equal(snapshot(restored).length,0,'Completed run not retired')
  advance(2)
  const expired=new Realm()
  restoreAwardWorld(expired.dungeons,data)
  assert.equal(expired.dungeons.runs.size,0,'An unclaimed cache must not extend an expired reservation')
})

test('Realm reserves an active run from the latest save, even after an earlier disconnect',t=>{
  const advance=clock(t)
  const {realm,guest,run}=party()
  interact(guest,'Thief seal')
  const profile=realm.profile('p2')
  realm.leave('p2')
  const back=realm.join('p2','p2',profile)
  assert.equal(back.run,run)
  assert.equal(count(back,'thiefSeal'),1)
  advance(901000)
  const saved=snapshot(realm),fresh=realm.profile('p2')
  const restored=new Realm()
  restoreAwardWorld(restored.dungeons,saved)
  const resumed=restored.join('p2','p2',fresh)
  assert.equal(resumed.run?.awards.id,run.awards.id,'Old disconnect timestamp erased an active run')
  assert.equal(count(resumed,'thiefSeal'),1)
})

test('Realm settles a voted trophy after a shutdown longer than the offline seat reservation',t=>{
  const advance=clock(t)
  const {realm,leader,guest,run}=party()
  const claim=guardianClaim(run,leader,guest)
  assert.equal(claim.deadline,Date.now()+30000)
  assert.deepEqual(claim.eligible,['p1','p2'])
  const vote={action:'vote',choice:'Greed',id:claim.id}
  assert(awardAction(guest,vote))
  assert(!awardAction(guest,vote))
  guest.hero.bag=Array(PACK_SIZE-Number(guest.gold>0)).fill('food')
  assert.equal(guest.usedSlots(guest.bag),PACK_SIZE)
  const save=realm.profile('p2'),data=snapshot(realm)
  assert(!data[0].awards.claims.some(c=>c.winner))
  // Simulate a closed host. No tick occurs between the vote and the restart.
  advance(901000)
  const restored=new Realm()
  restoreAwardWorld(restored.dungeons,data)
  const [pending]=restored.dungeons.runs
  assert.equal(pending?.awards.id,run.awards.id,'Offline vote was lost before settlement')
  assert.equal(pending.awards.claims.find(c=>c.id===claim.id)?.winner,'p2','The first portal check needs a winner')
  // The guest played elsewhere and returns at the surface before the first tick.
  Object.assign(save.hero,{x:.5,z:2.5})
  const back=restored.join('p2','p2',save)
  travel(back,entry)
  assert.equal(back.run?.awards.id,run.awards.id)
  tickAwards(back.run)
  const winner=back.run.awards.claims.find(c=>c.id===claim.id)
  assert.equal(winner.winner,'p2')
  assert.equal(winner.count,1)
  assert.equal(count(back,'ledgerSignet'),0)
  assert(!awardAction(back,vote))
  const take={action:'claim',id:claim.id}
  assert(awardAction(back,take))
  assert.equal(winner.count,1)
  // Rejoin with a free slot and claim exactly once.
  const away=restored.profile('p2')
  restored.leave('p2')
  Object.assign(away.hero,{x:.5,z:2.5})
  away.hero.bag.pop()
  const returned=restored.join('p2','p2',away)
  travel(returned,entry)
  assert.equal(returned.run?.awards.id,run.awards.id)
  assert(awardView(returned).claims.some(c=>c.id===claim.id))
  assert(awardAction(returned,take))
  assert(!awardAction(returned,take))
  assert.equal(count(returned,'ledgerSignet'),1)
  const paid=snapshot(restored),profile=restored.profile('p2')
  const final=new Realm()
  restoreAwardWorld(final.dungeons,paid)
  const paidGuest=final.join('p2','p2',profile)
  assert.equal(paidGuest.run.awards.id,run.awards.id)
  assert(!awardAction(paidGuest,take))
  assert.equal(count(paidGuest,'ledgerSignet'),1)
})

test('A Pass with no other votes cannot keep an expired dungeon alive',t=>{
  const advance=clock(t)
  const {realm,leader,guest,run}=party()
  const claim=guardianClaim(run,leader,guest)
  assert(awardAction(guest,{action:'vote',choice:'Pass',id:claim.id}))
  const saved=snapshot(realm)
  advance(901000)
  const restored=new Realm()
  restoreAwardWorld(restored.dungeons,saved)
  assert.equal(restored.dungeons.runs.size,0)
})

function localSlot(t){
  const storage=new Map(),old=globalThis.localStorage
  globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}
  t.after(()=>{if(old===undefined)delete globalThis.localStorage;else globalThis.localStorage=old})
}

test('Solo reload keeps the seal with its own reserved Vault even across a different dungeon',t=>{
  localSlot(t)
  const g=soloGame()
  qualifyDungeon(g,DUNGEONS[0]) // This player enters both the Vault and the deeper Rift.
  travel(g,entry)
  interact(g,'Guard seal')
  const key=g.run.awards.id
  assert.equal(count(g,'guardSeal'),1)
  assert(g.save(),g.saveIssue)
  const back=soloGame()
  assert(!back.run)
  assert.equal(count(back,'guardSeal'),0,'Vault seal escaped into the surface bag')
  travel(back,DUNGEONS[0].gates[0])
  assert.equal(count(back,'guardSeal'),0)
  travel(back,DUNGEONS[0].gates[1])
  travel(back,entry)
  assert.equal(back.run.awards.id,key)
  assert.equal(count(back,'guardSeal'),1)
  interact(back,'Guard seal')
  assert.equal(count(back,'guardSeal'),1)
})

test('Solo cannot resume an expired seat after waiting at the surface',t=>{
  localSlot(t)
  const advance=clock(t)
  const g=soloGame()
  qualifyDungeon(g,vault)
  travel(g,entry)
  interact(g,'Guard seal')
  const key=g.run.awards.id
  assert(g.save(),g.saveIssue)
  const back=soloGame()
  assert.equal(back.dungeonRuns.runs.size,1)
  advance(901000)
  back.update(.6)
  travel(back,entry)
  assert.notEqual(back.run.awards.id,key,'Stale run survived its seat deadline')
  assert.equal(count(back,'guardSeal'),0)
})
