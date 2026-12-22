import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {reinforcementRoster} from './district-elites.js'
import {Renown} from './renown.js'
import batch from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}

const plans=[...batch.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
const newRealm=()=>new Realm(null,()=>false,{encounters:true})
const alive=a=>!a.dormant
const activeRivals=(realm,zone)=>realm.sim.rivals.filter(a=>
  alive(a)&&a.districtRole==='rival'&&(!zone||zone===a.districtId))
const ids=actors=>actors.map(a=>a.id).sort()
const copy=(a,keys)=>structuredClone(Object.fromEntries(keys.map(k=>[k,a[k]])))
const stats=a=>copy(a,['id','name','homeId','districtId','districtRole','home','form','species',
  'boss','dragonType','level','maxHp','defence','resistances','gearPower','beastSkill','summitStage','eliteTier'])

function visible(realm,g){
  const expected=realm.sim.rivals.filter(alive).concat(
    [...realm.players.values()].filter(p=>p!==g).map(p=>p.hero))
  const byId=new Map(expected.map(a=>[a.id,a]))
  assert.equal(byId.size,expected.length,'duplicate actor in active roster')
  assert.deepEqual(ids(g.rivals),ids(expected),'stale player rival array')
  assert.deepEqual(ids(g.actors),ids([...expected,g.hero]),'stale player actor array')
  assert.deepEqual(ids(realm.sim.actors),ids(g.actors),'simulation and player differ')
  for(const a of g.rivals)assert.equal(a,byId.get(a.id),'old object for '+a.id)
  const snapshot=realm.snapshot(g.hero.id,0,true)
  const exposed=[...snapshot.rivals.map(a=>a.id),...snapshot.distant.map(row=>row[0])]
  const localOnly=expected.filter(a=>!a.eliteTier||a.id===g.targetId||Math.hypot(a.x-g.hero.x,a.z-g.hero.z)<=44)
  assert.deepEqual(exposed.sort(),ids(localOnly),'dormant, missing or duplicate actor in snapshot')
  assert(!snapshot.distant.some(([id])=>byId.get(id).eliteTier),'elite exposed on distant map')
  for(const a of snapshot.rivals){
    const source=byId.get(a.id)
    if(source.player)continue
    assert.equal(a.name,source.name,a.id+' wrong name')
    assert.equal(a.maxHp,source.maxHp,a.id+' stale max HP')
    assert.equal(a.level,source.level,a.id+' stale level')
  }
  return snapshot
}

function activation(){
  const original=new Realm().sim.rivals
  const realm=newRealm(), actors=realm.sim.rivals
  assert.equal(actors.length,720)
  assert.equal(new Set(actors.map(a=>a.id)).size,720)
  assert.equal(new Set(actors.filter(a=>a.homeId).map(a=>a.homeId)).size,545)
  const added=reinforcementRoster().length
  assert.equal(actors.filter(a=>a.districtRole==='reinforcement'&&alive(a)).length,added)
  assert.equal(actors.filter(a=>a.districtRole==='reserve'&&a.dormant).length,148-added)
  assert.equal(actors.filter(a=>a.districtRole==='boss'&&alive(a)).length,9)
  assert.equal(actors.filter(a=>a.districtRole==='regular'&&alive(a)).length,440)
  assert.equal(activeRivals(realm).length,70)
  assert.equal(actors.filter(alive).length,546+added)
  assert.equal(plans.length,20)
  for(const d of plans){
    const zone=d.routes[0].route_id.slice(0,2)
    const members=actors.filter(a=>a.districtId===zone)
    assert.equal(members.filter(a=>a.districtRole==='regular'&&alive(a)).length,d.target_regular,d.district)
    assert.equal(members.filter(a=>a.districtRole==='rival').length,d.rival_cap,d.district)
    assert.equal(activeRivals(realm,zone).length,Math.round(.7*d.rival_cap),d.district)
  }
  const preserved=original.filter(a=>Math.abs(a.home.x)>425)
  assert.equal(preserved.length,27)
  for(const a of preserved){
    const next=actors[Number(a.id.slice(1))]
    assert.deepEqual(stats(next),stats(a),a.id+' changed outside Wilderness')
    assert.deepEqual([next.x,next.z,next.hp,next.dormant],[a.x,a.z,a.hp,a.dormant])
  }
  const g=realm.join('p1','Traveler 1')
  visible(realm,g)
  const initial=actors.map(stats)
  const sleeping=actors.filter(a=>a.dormant).map(a=>copy(a,['id','x','z','hp','dead','wait','cd','foe']))
  for(let i=0;i<3;i++){
    realm.step(.05)
    visible(realm,g)
    for(const [index,a] of actors.entries()){
      assert.equal(a.id,'r'+index)
      if(a.districtRole==='regular'||a.districtRole==='boss'||!a.districtRole)
        assert.deepEqual(stats(a),initial[index],a.id+' stats changed at tick '+(i+1))
      if(!a.dormant)assert(Number.isFinite(a.hp)&&a.hp>=0&&a.hp<=a.maxHp&&a.maxHp>0,a.id+' invalid HP')
    }
  }
  assert.deepEqual(actors.filter(a=>a.dormant).map(a=>copy(a,['id','x','z','hp','dead','wait','cd','foe'])),sleeping)
  // Force the ordinary respawn clock without generating loot or awarding kills.
  for(const predicate of [
    a=>a.name==='Sunspire Knight'&&!a.summitName,
    a=>a.name==='Twin Azure Drake'&&a.districtRole==='boss'
  ]){
    const actor=actors.find(a=>predicate(a)&&!realm.sim.actors.some(b=>b!==a&&b.hp>0&&
      Math.hypot(b.x-a.home.x,b.z-a.home.z)<.8))
    assert(actor,'missing named respawn candidate')
    const before=stats(actor)
    Object.assign(actor,{hp:0,dead:1,wait:.01,foe:null})
    realm.step(.05)
    assert.equal(actor.hp,actor.maxHp,actor.name+' failed to respawn')
    assert.deepEqual(stats(actor),before,actor.name+' lost home or kit')
    assert.deepEqual([actor.x,actor.z],[before.home.x,before.home.z],actor.name+' wrong respawn')
    visible(realm,g)
  }
}

function occupancy(){
  const realm=newRealm(),g=realm.join('p1','Traveler 1')
  // At the far edge of Briar Vale, no active resident is within 44 units.
  Object.assign(g.hero,{x:-419,z:-6,inactive:true})
  realm.step(.05)
  assert.equal(activeRivals(realm,'01').length,4,'inactive account consumed a slot')
  visible(realm,g)
  // Remove transient AI movement from the retirement eligibility test.
  for(const a of activeRivals(realm,'01'))Object.assign(a,{moving:false,foe:null,attack:0,
    hurt:0,retreat:0,aggro:{},shopTarget:null,pickup:null,returning:false,root:0,poison:0})
  g.hero.inactive=false
  realm.step(.05)
  assert.equal(activeRivals(realm,'01').length,3,'active player did not consume a slot')
  visible(realm,g)
  const saved=realm.profile('p1')
  realm.leave('p1')
  const next=realm.join('p1','Traveler 1',saved)
  realm.step(.05)
  assert.equal(activeRivals(realm,'01').length,3,'reconnect counted twice')
  visible(realm,next)
  realm.leave('p1')
  assert(!realm.sim.actors.some(a=>a.id==='p1'),'departed hero retained')
}

function rewards(){
  const realm=newRealm(), board=realm.renown=new Renown()
  board.players=realm.players
  const g=realm.join('p1','Traveler 1'), second=realm.join('p2','Traveler 2')
  const rival=activeRivals(realm)[0]
  g.gold=100
  board.syncScore(g)
  board.syncScore(second)
  board.syncScore({hero:rival,xp:1000000})
  assert(!board.people.has(rival.id),'rival entered player scores')
  assert.equal(board.fund(g,rival.id,20),false,'rival bounty accepted')
  assert.equal(board.fund(g,second.hero.id,20),true,'player bounty control failed')
  const gold=rival.gold, claimed=rival.claimed, old=structuredClone(board.serialize())
  realm.sim.die(second.hero,rival)
  assert.equal(rival.gold,gold,'rival collected gold for player defeat')
  assert.equal(rival.claimed,claimed,'rival collected a bounty')
  assert.deepEqual(board.serialize(),old,'rival kill changed player rankings or bounties')
  realm.sim.die(rival,g.hero)
  const view=board.snapshot(g)
  assert.equal(board.profile(g).pvp,0,'rival defeat counted as a player kill')
  assert.equal(board.profile(second).bounty,20,'unclaimed bounty removed')
  assert(!view.bountyPlayers.some(row=>row.id===rival.id))
  assert(!view.ranks.some(row=>row.name===rival.name))
  assert(!view.highScores.some(row=>row.name===rival.name))
}

activation()
occupancy()
rewards()
console.log('Realm encounters passed in 20 districts with',546+reinforcementRoster().length,'active, 27 preserved, visibility, respawns, occupancy and rewards')
