import {qualifyDungeon} from './dungeon-test-player.mjs'
import assert from 'node:assert/strict'
import {soloGame} from './solo-profiles.js'
import {DUNGEONS} from './dungeons.js'
import {ITEMS} from './game.js'
import {Realm} from './realm.js'
import {gearRolls} from './underground-gear.js'
import {encounterTables} from './underground-tables.js'
import {awardAction,awardView,awardWorld,tickAwards} from './underground-awards.js'
import {attachRevival} from './dungeon-revival.js'
const d=DUNGEONS[7],gate=d.gates[0]
const storage=new Map()
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}
const now=Date.now()
let at=now
Date.now=()=>at
for(const [encounterId,[name,p,slots,extra]] of Object.entries(encounterTables)){
  assert.ok(slots||p<=extra)
  const gear=gearRolls({encounterId,vaultGuardian:encounterId==='Cinder magistrate'},()=>0)
  assert.equal(gear.length,slots+1)
  assert.ok(gear.every(id=>ITEMS[id]),encounterId)
  assert.ok(gear.some(id=>ITEMS[id].name===name),encounterId)
}
for(const [encounterId,min,max] of [['M12Y-1-G4',0,.25],['Vault guards',2.5,3.75]]){
  const extra=encounterTables[encounterId][3]
  for(const n of [min,max-.001,max+.001]){
    const values=[0,n/extra,.5]
    assert.equal(gearRolls({encounterId},()=>values.shift()).includes('faultMaul'),n<max)
  }
}
let g=soloGame()
const mine=g.rivals.find(a=>a.mineSlot&&a.card.card==='M12Y-1-G4')
assert(mine)
const random=Math.random
Math.random=()=>0
try{g.die(mine,g.hero)}finally{Math.random=random}
assert.equal(g.loot.at(-1).items.filter(i=>i==='faultMaul').length,1)
assert.equal(g.loot.at(-1).ownerId,g.hero.id)
qualifyDungeon(g,d)
assert(g.dungeonGate(gate))
let r=g.run
const boss=r.monsters.find(a=>a.vaultGuardian)
Object.assign(g.hero,boss.home)
g.die(boss,g.hero)
assert.equal(g.bag.filter(i=>i==='ledgerSignet').length,1)
assert.equal(r.loot.length,0)
const cash=g.gold
g.die(g.hero,r.monsters[0])
assert.equal(g.run,undefined)
assert.equal(g.gold,0)
assert(g.hero.hp>0)
assert(g.save(),g.saveIssue)
assert.equal(awardView(g).graves.length,1)
const key=r.awards.id
g=soloGame()
assert.equal(awardView(g)?.graves.length,1)
assert(g.dungeonGate(gate))
r=g.run
assert.equal(r.awards.id,key)
assert.equal(r.monsters.find(a=>a.vaultGuardian).hp,0)
const b=r.awards.graves[0]
Object.assign(g.hero,{x:b.x,z:b.z})
assert(awardAction(g,{action:'grave',id:b.id,index:-1,request:'solo'}))
assert.equal(g.gold,cash)
assert.equal(g.bag.filter(i=>i==='ledgerSignet').length,1)
assert(awardAction(g,{action:'grave',id:b.id,index:-1,request:'solo'}))
assert.equal(g.gold,cash)
const world=new Realm(),x=world.join('a','Able'),y=world.join('b','Baker')
const team=new Set(['a','b'])
for(const peer of [x,y])qualifyDungeon(peer,d)
for(const peer of [x,y]){
  world.social.parties.set(peer.hero.id,team)
  assert(world.dungeons.enter(peer,gate))
  Object.assign(peer.hero,x.run.monsters[0].home)
}
world.syncActors()
attachRevival(y,world.players)
r=x.run
assert.equal(r,y.run)
x.hero.bag=['food','guardSeal','arrow','arrow','arrow']
x.hero.equipped={weapon:'sword1'}
x.gold=5
const snapshot=JSON.stringify([x.bag,x.equipped,x.gold])
x.die(x.hero,r.monsters[0])
assert.equal(x.hero.hp,0)
assert(!y.reviveAlly(y.hero,x.hero,.5))
x.hero.reviveConsent=true
assert(y.reviveAlly(y.hero,x.hero,.5))
assert.equal(JSON.stringify([x.bag,x.equipped,x.gold]),snapshot)
assert(x.hero.hp<=x.hero.maxHp*.25)
x.die(x.hero,r.monsters[0])
x.respawn()
assert.equal(x.run,undefined)
const body=r.awards.graves.at(-1)
const claim=(request,index=-1,count=1)=>awardAction(y,{action:'grave',id:body.id,index,count,request})
at=now+599000
assert(!claim('before'))
at=now+600000
const arrows=body.rows.findIndex(v=>v.id==='arrow')
assert(claim('split',arrows))
assert(claim('split',arrows))
assert.equal(body.rows[arrows].left,2)
at=now+659000
assert(claim('all'))
assert.equal(body.rows.find(v=>v.id==='guardSeal').left,1)
at=now+660000
assert(!claim('expired'))
tickAwards(r)
assert(body.closed)
for(const grave of r.awards.graves)for(const row of grave.rows)assert.equal(row.n,row.owner+row.team+row.left+row.destroyed+row.returned+row.restored)
assert.doesNotThrow(()=>JSON.stringify(awardWorld(world.dungeons)))
console.log('Passed',Object.keys(encounterTables).length,'tables, mine, boss, Solo recovery and reload, ally revival, 599/600/659/660s, conservation')
const world2=new Realm(),p=world2.join('p','Piper'),q=world2.join('q','Quinn')
const members=new Set(['p','q'])
for(const peer of [p,q])qualifyDungeon(peer,d)
for(const peer of [p,q]){
  world2.social.parties.set(peer.hero.id,members)
  assert(world2.dungeons.enter(peer,gate))
}
const room=p.run
function interact(peer,name){
  const point=d.gates.find(v=>v.name===name)
  Object.assign(peer.hero,{x:point.x,z:point.z})
  world2.dungeons.enter(peer,point)
}
interact(p,'Guard seal')
interact(q,'Thief seal')
assert(p.bag.includes('guardSeal'))
assert(q.bag.includes('thiefSeal'))
interact(p,'Ledger cache')
const approve={action:'cache',choice:'Open now',id:room.confirmSeal.id}
assert(awardAction(p,approve))
assert(!room.cache)
assert(awardAction(q,approve))
assert.equal(p.bag.filter(v=>v==='sealFragment').length,2)
assert(!awardAction(q,approve))
assert(!q.bag.includes('thiefSeal'))
interact(q,'Ledger cache')
assert.equal(q.bag.filter(v=>v==='sealFragment').length,2)
room.tick+=4
tickAwards(room)
assert.equal(room.monsters.filter(a=>a.alarmGuard).length,2)
const judge=room.monsters.find(a=>a.vaultGuardian)
for(const peer of [p,q])Object.assign(peer.hero,judge.home)
q.hero.aggro[judge.id]=10
p.die(judge,p.hero)
const choice=room.awards.claims.find(c=>c.item==='ledgerSignet')
assert(choice?.deadline)
assert(awardAction(p,{action:'vote',choice:'Greed',id:choice.id}))
assert(!awardAction(p,{action:'vote',choice:'Pass',id:choice.id}))
assert(awardAction(q,{action:'vote',choice:'Pass',id:choice.id}))
assert(p.bag.includes('ledgerSignet'))
const state=world2.world(),profile=world2.profile('p')
const restored=new Realm(state)
const returner=restored.join('p','Piper',profile)
assert.equal(returner.run?.awards.id,room.awards.id)
assert.equal(returner.run?.cache.count,2)
assert.equal(returner.run?.monsters.filter(a=>a.alarmGuard).length,2)
console.log('Two-carrier cache, delayed alarms, distribution and private restart passed')
import {DatabaseSync} from 'node:sqlite'
import {bindIcefallRewards} from './icefall-reward.mjs'
const db=new DatabaseSync(':memory:')
const iceOptions={iceMembers:new Set(['k1','k2'])}
const ice=new Realm(null,()=>false,iceOptions)
bindIcefallRewards(db,ice)
const iceParty=new Set(['k1','k2'])
const [knight,priest]=[ice.join('k1','Knight'),ice.join('k2','Priest')]
for(const member of [knight,priest])qualifyDungeon(member,DUNGEONS[5])
for(const member of [knight,priest]){
  member.icefallTime=()=>1000
  ice.social.parties.set(member.hero.id,iceParty)
  assert(member.dungeonGate(DUNGEONS[5].gates[0]))
}
const choir=knight.run.monsters.find(a=>a.kind==='Boss')
for(const member of [knight,priest])Object.assign(member.hero,choir.home)
choir.foe=knight.hero.id
knight.hero.hp--
priest.heal(knight.hero,1)
knight.die(choir,knight.hero)
const keyDrop=knight.run.loot.find(p=>p.fireKeyDrop)
assert(keyDrop)
assert(!ice.sim.loot.includes(keyDrop))
assert(ice.canTakeKey(priest,keyDrop))
const restarted=new Realm(ice.world(),()=>false,iceOptions)
bindIcefallRewards(db,restarted)
const [first,second]=['k1','k2'].map(id=>restarted.join(id,id,ice.profile(id)))
const restoredDrop=first.run.loot.find(p=>p.fireKeyDrop)
assert(restoredDrop)
assert(second.pickUp(restoredDrop,{}))
assert(second.fireKey)
assert(!first.pickUp(restoredDrop,{}))
assert(!first.fireKey)
assert(!second.run.loot.includes(restoredDrop))
assert(!restarted.sim.loot.includes(restoredDrop))
db.close()
const soloA=restored.join('s','Sage')
qualifyDungeon(soloA,d)
assert(soloA.dungeonGate(gate))
assert.notEqual(awardView(soloA).instanceKey,awardView(returner).instanceKey)
assert(!awardAction(soloA,approve))
assert(!awardAction(soloA,{action:'grave',id:body.id,index:-1,request:'cross-run'}))
console.log('Heal eligibility, Icefall private pickup after restart, new instance keys and cross-run rejection passed')
