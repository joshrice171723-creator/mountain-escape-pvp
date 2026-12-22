import {sparringPosts} from './duel-venue.js'
import {walkable} from './navigation.js'
import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {addPracticePlayers} from './practice.js'

const realm=new Realm()
const a=realm.join('p1','Ari'),b=realm.join('p2','Bob')
const npc=a.rivals[0]
assert.equal(npc,b.rivals[0])
npc.cd=4
a.walk(1,2.7)
realm.step(.1)
assert.ok(a.hero.x>0)
assert.ok(Math.abs(npc.cd-3.9)<1e-6)
const peer=realm.snapshot('p2').rivals.find(r=>r.id==='p1')
assert.equal(peer.x,a.hero.x)
assert.equal(peer.bag,undefined)
assert.equal(peer.gold,undefined)
assert.equal(peer.player,true)
for(const key of ['levels','skillXP','boosts','playerDefence','resistances','gearPower','weight','xp','points','rank','training'])assert.equal(peer[key],undefined)
assert.equal(peer.maxHp,100)
for(const bot of realm.sim.rivals){bot.hostile=false;bot.foe=null;bot.think=500}
Object.assign(a.hero,{x:0,z:-1})
Object.assign(b.hero,{x:1,z:-1,hp:1,bag:['food'],equipped:{armor:'armor1',weapon:'sword1',shield:'shield1'}})
b.gold=27
a.target('p2')
const random=Math.random
try{
  Math.random=()=>.1
  realm.step(.05)
  assert.equal(b.hero.hp,1)
  realm.step(.25)
  assert.equal(b.hero.hp,0)
  assert.equal(b.gold,0)
  assert.equal(b.bag.length,3)
  assert.deepEqual(b.bag.slice().sort(),['armor1','shield1','sword1'])
  assert.deepEqual(b.equipped,{})
  assert.equal(a.kills,1)
  assert.ok(a.hero.skull>0)
  assert.ok(b.combatTimer>0)
  const loser=realm.snapshot('p2')
  assert.ok(loser.events.some(e=>e.type==='death'&&e.actorId==='hero'))
  assert.equal(loser.loot.length,0)
  assert.equal(realm.snapshot('p2').events.length,0)
  const [pile]=realm.snapshot('p1').loot
  assert.equal(pile.ownerId,'hero')
  assert.deepEqual(pile.items,['food'])
  assert.equal(b.take(pile.id,-1),false)
  assert.equal(pile.gold,0)
  assert.equal(a.gold,27+3+3*b.hero.rank)
  const before=a.gold
  realm.step(.05)
  assert.equal(a.gold,before)
  assert.equal(a.take(pile.id,-1),false)
  b.respawn()
  Object.assign(b.hero,{x:1,z:-1})
  a.hero.hp=1
  a.hero.bag=['sword1']
  b.target('p1')
  realm.step(.05)
  assert.equal(a.hero.hp,1)
  realm.step(.25)
  assert.equal(a.bag.length,0)
  assert.equal(b.kills,1)
  assert.equal(b.hero.skull,0)
  assert.equal(new Set(a.loot.map(p=>p.id)).size,2)
  const saved=realm.profile('p1')
  assert.equal(saved.hero.id,'hero')
  assert.equal(saved.hero.name,'You')
  const restarted=new Realm(JSON.parse(JSON.stringify(realm.world())))
  const loaded=restarted.join('p1','Ari',saved)
  assert.equal(loaded.hero.hp,0)
  assert.equal(loaded.visibleLoot.length,1)
  restarted.sim.refreshLoot(30)
  assert.equal(loaded.visibleLoot.length,2)
  restarted.sim.refreshLoot(30)
  assert.equal(loaded.visibleLoot.length,0)
  realm.leave('p1')
  assert.ok(!b.rivals.some(r=>r.id==='p1'))
}finally{Math.random=random}
{
  const r=new Realm(),alice=r.join('p1','Alice'),bob=r.join('p2','Bob')
  Object.assign(alice.hero,{x:0,z:-2})
  Object.assign(bob.hero,{x:1,z:-2})
  alice.target('p2')
  assert.equal(alice.targetId,'p2')
  r.social.command(alice,['invite','p2'])
  r.social.command(bob,['acceptParty','p1'])
  assert.equal(alice.targetId,null)
  assert.equal(alice.canFight(bob.hero),false)
  bob.target('p1')
  assert.equal(bob.targetId,null)
  alice.targetId='p2'
  alice.fight(alice.hero,bob.hero,.05)
  assert.equal(alice.targetId,null)
  assert.equal(alice.hero.cd,0)
  assert.equal(bob.hero.hp,bob.hero.maxHp)
  r.social.command(bob,['leaveParty'])
  assert.equal(alice.canFight(bob.hero),true)
}
{
  const r=new Realm(),a=r.join('p1','One'),b=r.join('p2','Two')
  assert.equal(a.traveler,b.traveler)
  assert.ok(a.friend('p2',true))
  assert.ok(!a.friend('r0',true))
  assert.deepEqual(new Realm().join('p1','One',r.profile('p1')).friends,['p2'])
  b.hero.x=3
  assert.ok(a.follow('p2'))
  r.step(.4)
  assert.ok(a.hero.x>0)
  a.walk(0,3)
  assert.notEqual(a.goal,b.hero)
  assert.equal(a.travelers,b.travelers)
  assert.equal(a.travelers.length,6)
  assert.equal(a.traveler,a.travelers[0])
  assert.ok(r.snapshot('p1').travelers.every(t=>t.merchant))
  const seen=new Set()
  for(let i=0;i<30000;i++){
    r.sim.travelTick(.05)
    for(const t of a.travelers){
      assert.ok(walkable(t.x,t.z))
      const region=t.z> -30?0:t.z> -60?1:2
      assert(t.z<0&&region===t.district)
      if(t.legs>t.district+2)seen.add(t.id)
    }
  }
  assert.equal(seen.size,6)
  for(const t of a.travelers){
    Object.assign(t,{x:-4,z:-4})
    Object.assign(a.hero,{x:t.x,z:t.z})
    a.target(t.id)
    assert.equal(a.targetId,null)
    assert.ok(!a.canFight(t))
    a.fight(a.hero,t,.05)
    assert.equal(t.hp,1)
    a.visitTraveler(t===a.traveler?undefined:t.id)
    a.tick(.05,false)
    assert.ok(a.events.some(e=>e.type==='shop'&&e.actorId===t.id))
    assert.ok(!a.claimKit())
  }
  a.gold=15
  assert.ok(a.buy('food'))
}
{
  const r=new Realm(),tick=addPracticePlayers(r),p=r.join('p1','One')
  const bot=r.players.get('bot0')
  const act=(...args)=>r.social.command(p,args)
  assert.equal(r.snapshot('p1').rivals.filter(a=>a.player).length,5+sparringPosts.size)
  assert.ok(p.friend('bot0',true))
  assert.ok(act('invite','bot0'))
  tick(.5)
  assert.ok(r.social.sameParty('p1','bot0'))
  tick(.5)
  assert.equal(bot.goal,p.hero)
  p.gold=6
  assert.ok(act('trade','bot0'))
  tick(.5)
  const trade=r.social.snapshot('p1').trade
  assert.equal(trade.theirs.items.food,1)
  act('offer',trade.id,{items:{},gold:6})
  act('confirmTrade',trade.id,trade.revision+1)
  tick(.5)
  assert.equal(p.food,1)
  assert.equal(p.gold,0)
  assert.equal(bot.gold,6)
  act('leaveParty')
  for(let i=0;i<700;i++){tick(.05);r.step(.05)}
  assert.ok(bot.hero.z<0||bot.hero.dead||bot.combatTimer||bot.hero.hp<bot.hero.maxHp||bot.kills||bot.bag.length<30)
}
console.log('Realm tests passed')
