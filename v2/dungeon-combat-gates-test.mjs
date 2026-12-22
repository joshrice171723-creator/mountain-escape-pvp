import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {soloGame} from './solo-profiles.js'
import {DUNGEONS} from './dungeons.js'
import {nearestGrid} from './navigation.js'
import {STEP} from './gameplay-clock.js'
import {MAX_XP,earnedPoints,validBuild,combatLevel} from './progression.js'
import {awardAction} from './underground-awards.js'
import {dungeonTraining} from './dungeon-test-player.mjs'

// Mountain Escape owns these limits and scales combat to 99. XP only is
// permanent. Source comparison in progression.js (Old School Wiki Experience).
const expected=[68,30,38,52,20,75,45,60,85]
assert.deepEqual(DUNGEONS.map(d=>d.minCombat),expected)
assert.deepEqual(DUNGEONS.map(d=>d.gates[0].minCombat),expected)
globalThis.localStorage={getItem:()=>null,setItem(){}}
const ids=['leader','guest','third','fourth','fifth','sixth']
const keys=new Set(ids)
const realm=new Realm(null,()=>false,{iceMembers:new Set(ids),fireKeys:keys})
const players=ids.map(id=>realm.join(id,id))
const [leader,guest]=players
const outsider=realm.join('outsider','Outsider')
const solo=soloGame()
const place=(g,p)=>Object.assign(g.hero,nearestGrid(g.hero,p.x,p.z),{root:0,route:null,upper:false})
function train(g,level){
  Object.assign(g,dungeonTraining(level),{xp:0,points:1,allocations:[],pvpResetVersion:0})
  g.hero.boosts={}
  g.hero.equipped={}
  g.stats()
  g.hero.hp=g.hero.maxHp
  assert.equal(g.hero.level,level)
  assert(validBuild(g))
}
function reject(g,d,reason){
  const runs=g.dungeonRuns??realm.dungeons
  const before=[runs.runs.size,runs.serial,g.hero.x,g.hero.z,g.gold,[...g.bag]]
  const loot=g.loot
  assert(!g.dungeonGate(d.gates[0]),d.name)
  assert(!g.run)
  assert.equal(g.loot,loot)
  assert.deepEqual([runs.runs.size,runs.serial,g.hero.x,g.hero.z,g.gold,g.bag],before)
  assert.match(g.events.at(-1).text,reason)
}
function travel(g,p){
  place(g,p)
  assert(g.dungeonGate(p),g.events.at(-1)?.text)
  Object.assign(g.hero,nearestGrid(g.hero,p.toX,p.toZ))
}
for(const g of [solo,leader]){
  const local=g===solo,step=()=>local?g.update(STEP):realm.step(STEP)
  if(local){g.iceMember=true;g.fireKey=true}
  let open=true
  g.icefallTime=()=>open?60000:0
  for(const d of DUNGEONS){
    const level=expected[d.index],[gate,exit]=d.gates
    const reason=new RegExp('Combat level '+level)
    place(g,gate)
    train(g,level-1)
    g.combatTimer=0
    g.xp=MAX_XP
    g.points=earnedPoints(g.xp)
    for(const k of ['attack','strength','defence','hitpoints'])for(let i=0;i<5;i++)g.train(k)
    assert(validBuild(g)&&combatLevel(g.levels)>=level)
    assert.equal(g.hero.level,level-1)
    g.hero.boosts={attack:30,strength:30,magic:30}
    g.hero.equipped.weapon='sword1'
    g.hero.level=99
    if(!local)g.testUnlock=true
    reject(g,d,reason)
    g.testUnlock=false
    train(g,level-1)
    const start=[g.hero.x,g.hero.z],before=g.events.length
    assert(g.enterGate(gate.id))
    step()
    assert(!g.run)
    assert.deepEqual([g.hero.x,g.hero.z],start)
    assert(g.events.slice(before).some(e=>reason.test(e.text??'')))
    train(g,level)
    if(d.index===5){
      if(local){g.iceMember=false;reject(g,d,/membership/);g.iceMember=true}
      else{train(outsider,level);reject(outsider,d,/membership/)}
      open=false
      reject(g,d,/Vesper/)
      open=true
    }
    if(d.index===8){
      if(local)g.fireKey=false
      else keys.delete(g.hero.id)
      reject(g,d,/Fire Gate Key/)
      if(local)g.fireKey=true
      else keys.add(g.hero.id)
    }
    assert(g.enterGate(gate.id))
    step()
    const r=g.run
    assert.equal(r?.d.index,d.index,g.events.at(-1)?.text)
    assert.equal(r.members.size,1)
    // Simulate a pre-gate save with a live grave. Ownership, membership
    // and key checks survive, even after the Vesper timer expires.
    g.hero.bag=['food']
    g.gold=31
    g.die(g.hero,r.monsters[0])
    const grave=r.awards.graves[0]
    assert(!g.run&&grave.released&&!grave.closed)
    train(g,level-1)
    open=false
    if(d.index===5&&local){g.iceMember=false;reject(g,d,/membership/);g.iceMember=true}
    if(d.index===8){
      if(local)g.fireKey=false
      else keys.delete(g.hero.id)
      reject(g,d,/Fire Gate Key/)
      if(local)g.fireKey=true
      else keys.add(g.hero.id)
    }
    travel(g,gate)
    assert.equal(g.run,r)
    Object.assign(g.hero,{x:grave.x,z:grave.z})
    assert(awardAction(g,{action:'grave',id:grave.id,index:-1,request:'recover'}))
    assert.equal(g.gold,31)
    assert.deepEqual(g.bag,['food'])
    travel(g,exit)
    assert(!g.run)
    open=true
    reject(g,d,reason)
  }
  console.log(local?'Solo':'Realm','nine thresholds, queued entry, XP, entitlement and grave recovery passed')
}

for(const d of DUNGEONS){
  const [gate,exit]=d.gates,reason=new RegExp('Combat level '+d.minCombat)
  train(leader,d.minCombat)
  train(guest,d.minCombat-1)
  guest.icefallTime=()=>60000
  const party=new Set(ids.slice(0,2))
  for(const g of [leader,guest])realm.social.parties.set(g.hero.id,party)
  reject(leader,d,reason)
  party.delete(guest.hero.id)
  travel(leader,gate)
  const run=leader.run,original=run.members
  party.add(guest.hero.id)
  reject(guest,d,reason)
  assert.equal(run.members,original)
  assert.deepEqual([...run.members],[leader.hero.id])
  train(guest,d.minCombat)
  travel(guest,gate)
  assert.equal(guest.run,run)
  assert.equal(run.members.size,2)
  travel(guest,exit)
  travel(leader,exit)
}
console.log('Nine new-party and late-join denials left all seats intact')
const keep=DUNGEONS[4],party=new Set(ids)
for(const g of players){
  train(g,keep.minCombat)
  realm.social.parties.set(g.hero.id,party)
}
reject(leader,keep,/1–5/)
party.delete('sixth')
for(const g of players.slice(0,5))travel(g,keep.gates[0])
assert(players.slice(0,5).every(g=>g.run===leader.run))
assert.equal(leader.run.members.size,5)
train(guest,1)
const profile=realm.profile(guest.hero.id)
realm.leave(guest.hero.id)
const back=realm.join('guest','guest',profile)
assert.equal(back.run,leader.run,'Existing offline seat must reconnect')
const away=realm.profile(back.hero.id)
realm.leave(back.hero.id)
Object.assign(away.hero,{x:.5,z:2.5})
const traveler=realm.join('guest','guest',away)
assert(!traveler.run)
assert.equal(traveler.hero.level,1)
travel(traveler,keep.gates[0])
assert.equal(traveler.run,leader.run,'Reserved seat must survive a surface return')
train(solo,1)
solo.testUnlock=true
solo.iceMember=solo.fireKey=false
for(const d of DUNGEONS){
  travel(solo,d.gates[0])
  travel(solo,d.gates[1])
}
console.log('Cap, reconnect and explicit Solo Dev access passed')
