import {qualifyDungeon} from './dungeon-test-player.mjs'
import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {DUNGEONS} from './dungeons.js'
import {MAX_XP,validBuild} from './progression.js'
import {awardAction,awardObjective,awardView,tickAwards} from './underground-awards.js'
import {soloGame} from './solo-profiles.js'
import {PACK_SIZE} from './pack-size.js'
import {beginRound,endRound} from './gameplay-clock.js'
const gate=DUNGEONS[7].gates[0],now=Date.now()
let at=now
Date.now=()=>at
const storage=new Map()
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}
function enter(g){
  Object.assign(g.hero,{x:gate.x,z:gate.z})
  assert(g.dungeonGate(gate))
  Object.assign(g.hero,{x:gate.toX,z:gate.toZ})
}
const realm=new Realm(),roster=[]
function add(id,party){
  const g=realm.join(id,id)
  qualifyDungeon(g,DUNGEONS[7])
  if(party){party.add(id);realm.social.parties.set(id,party)}
  roster.push(g)
  return g
}
const party=new Set(),owner=add('owner',party),caster=add('caster',party)
enter(owner);enter(caster)
realm.syncActors()
const r=owner.run,h=owner.hero,enemy=r.monsters[0]
const modified='sword1~1~1~0123456789abcdef0123456789abcdef'
h.bag=['food','arrow','food','guardSeal','arrow','rune']
h.quiver={id:'bolt',n:17}
h.equipped={weapon:modified,shield:'shield1',ring:'watchRing',ring2:'ledgerSignet'}
r.sealHolders.guardSeal=h.id
owner.gold=13
owner.bankGold=121
const loadout=()=>structuredClone([h.bag,h.equipped,h.quiver,owner.gold,owner.bankGold])
const original=loadout()
caster.xp=MAX_XP
caster.allocations=[...Array(46).fill('prayer'),...Array(41).fill('magic')]
caster.points=12
for(const k of ['prayer','magic']){
  caster.skillXP[k]=MAX_XP*12
  caster.levels[k]=99+caster.allocations.filter(j=>j===k).length
}
assert(validBuild(caster))
const cast=()=>caster.useSpecialist('eternalLight/Return',h.id,42)
owner.die(h,enemy)
assert(!cast())
assert(awardAction(owner,{action:'consent'}))
assert(!cast(),'Source not equipped')
caster.hero.equipped={weapon:'eternalLight',shield:'bookDivineRevelation'}
caster.stats()
caster.hero.x+=20
assert(!cast(),'Out of range')
caster.hero.x-=20
caster.mana=24
assert(!cast(),'Insufficient mana')
caster.mana=100
assert(awardAction(owner,{action:'consent'}))
assert(!cast(),'Consent withdrawn')
assert.equal(caster.mana,100)
assert(awardAction(owner,{action:'consent'}))
assert(cast())
assert(!cast())
assert.equal(caster.mana,75)
assert.equal(caster.masteryCooldowns.page_revive,180)
assert.deepEqual(loadout(),original)
assert.equal(h.hp,Math.floor(h.maxHp*.25))
owner.die(h,enemy)
const b=r.awards.graves.at(-1)
assert(awardAction(owner,{action:'release'}))
assert(!caster.reviveAlly(caster.hero,h,.25))
assert.equal(owner.bankGold,121)
h.equipped={weapon:'sword1'}
h.bag=Array(PACK_SIZE).fill('food')
h.quiver={id:'arrow',n:2}
enter(owner)
const take=(g,b,id)=>awardAction(g,{action:'grave',id:b.id,index:-1,request:id})
assert(take(owner,b,'full'))
assert.equal(h.equipped.weapon,'sword1')
assert.equal(h.bag.length,PACK_SIZE)
assert.equal(b.rows.find(v=>v.id===modified).left,1)
assert.equal(b.rows.find(v=>v.id==='coins').left,13)
assert.equal(h.quiver.id,'arrow')
assert.equal(b.rows.find(v=>v.id==='bolt').left,17)
at+=1000
owner.die(h,enemy)
const another=r.awards.graves.at(-1)
assert.equal(another.opens-b.opens,1000)
owner.respawn()
realm.social.leaveParty(h.id)
const newParty=new Set(['caster'])
realm.social.parties.set('caster',newParty)
for(const id of ['new1','new2','new3'])enter(add(id,newParty))
const extra=add('extra',newParty)
assert(!extra.dungeonGate(gate),'Must preserve owner seat')
const replacement=roster[2]
assert.equal(replacement.run,r)
enter(owner)
assert.equal(owner.run,r)
realm.syncActors()
at=b.opens
assert(!take(replacement,b,'latecomer'))
assert(take(caster,b,'teammate'))
assert(!caster.bag.includes(modified))
assert(!caster.bag.includes('guardSeal'))
assert.equal(caster.gold,13)
assert.equal(b.rows.find(v=>v.id==='guardSeal').left,1)
assert.equal(b.rows.find(v=>v.id===modified).left,1)
at=b.expires
tickAwards(r)
assert(b.closed&&!another.closed)
assert(!r.sealHolders.guardSeal)
assert.equal(b.rows.find(v=>v.id==='guardSeal').returned,1)
assert.equal(b.rows.find(v=>v.id===modified).destroyed,1)
for(const row of b.rows)assert.equal(row.n,row.team+row.owner+row.restored+row.returned+row.destroyed+row.left)
console.log('Equipped revival, cancellation, range, mana, cooldown, original slots, overflow, repeat deaths, replacements, binding and partial expiry passed')
const duo=new Set(),one=add('one',duo),two=add('two',duo)
for(const g of [one,two]){enter(g);g.gold=31;g.hero.bag=['food']}
const wipe=one.run
realm.syncActors()
beginRound([one,two],1)
for(const g of [one,two]){
  g.hero.hp=0
  g.round.deaths.set(g.hero,()=>g.die(g.hero,wipe.monsters[0]))
}
endRound([one,two])
assert.equal(wipe.awards.graves.length,2)
for(const g of [one,two]){
  assert(!g.run&&g.hero.hp>0)
  assert.equal(g.gold,0)
  assert.equal(g.bag.length,0)
  assert.equal(awardView(g).graves.length,1)
  assert.equal(wipe.awards.graves.find(b=>b.owner===g.hero.id).rows.find(row=>row.id==='coins').left,31)
}
let solo=soloGame()
qualifyDungeon(solo,DUNGEONS[7])
enter(solo)
const old=solo.run
solo.hero.bag=['food']
solo.die(solo.hero,old.monsters[0])
at+=660000
solo.checkSoloDungeon()
assert(old.awards.graves[0].closed)
assert(!solo.dungeonRuns.runs.has(old))
enter(solo)
assert.notEqual(solo.run.awards.id,old.awards.id)
solo.hero.bag=Array(PACK_SIZE).fill('food')
assert(awardObjective(solo.run,solo,'ledgerSignet',1))
const claim=solo.run.awards.claims.at(-1)
assert(claim)
assert(solo.save(),solo.saveIssue)
solo=soloGame()
enter(solo)
assert(!awardAction(solo,{action:'claim',id:'other'}))
solo.hero.bag.pop()
assert(awardAction(solo,{action:'claim',id:claim.id}))
assert(!awardAction(solo,{action:'claim',id:claim.id}))
assert.equal(solo.bag.filter(id=>id==='ledgerSignet').length,1)
console.log('Same-tick wipe, town expiry, full-bag Solo restart and replay checks passed')
