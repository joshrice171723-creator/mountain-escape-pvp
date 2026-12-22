import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {addPracticePlayers} from './practice.js'
import {GATES} from './instances.js'
import {walkable} from './navigation.js'

const r=new Realm(),tick=addPracticePlayers(r),s=r.social
const p=r.join('p1','Leader'),q=r.join('p2','Rival')
const b=r.players.get('bot0'),npc=r.sim.rivals[0]
assert.equal(s.companions.size,5)
assert.deepEqual(Array.from(s.companions,id=>r.players.get(id).hero.name),['Mira','Tor','Nell','Bryn','Finn'])
for(let i=0;i<4;i++){
  assert.ok(s.command(p,['invite','bot'+i]))
  assert.equal(s.command(q,['invite','bot'+i]),false)
  tick(.5)
}
assert.equal(s.snapshot('p1').party.length,5)
assert.equal(s.snapshot('p1').leaders.bot0,'p1')
assert.equal(s.command(p,['invite','bot4']),false)
assert.equal(s.recruitNpc(npc,b),false)
tick(.5)
assert.equal(b.goal,p.hero)
for(const g of [p,b,q])Object.assign(g.hero,{z:-4,x:0})
p.target('p2')
tick(.5)
assert.equal(b.targetId,'p2')
b.tick(.05,false)
assert.ok(b.events.some(e=>e.type==='attack'&&e.targetId==='p2'))
q.hero.level=100
tick(.5)
assert.equal(b.targetId,null)
assert.equal(b.goal,p.hero)
p.hero.hp=0
p.die(p.hero,q.hero)
assert.equal(s.leaders.size,0)
assert.equal(b.goal,null)
assert.ok(s.command(q,['invite','bot0']))
tick(.5)
r.leave('p2')
assert.equal(s.leaders.size,0)
Object.assign(b.hero,{x:npc.x,z:npc.z})
tick(.5)
assert.equal(s.leaders.has('bot0'),false)
for(let i=0;i<16;i++)tick(.5)
assert.equal(s.leaders.get('bot0'),npc)
assert.equal(b.goal,npc)
assert.equal(b.canFight(npc),false)
assert.equal(s.recruitNpc(npc,r.players.get('bot4')),false)
const enemy=r.sim.rivals[1]
Object.assign(enemy,{x:npc.x+1,z:npc.z,level:b.hero.level})
npc.foe=enemy.id
tick(.5)
assert.equal(b.targetId,enemy.id)
b.hero.cd=0
b.tick(.05,false)
assert.ok(b.events.some(e=>e.type==='attack'&&e.targetId===enemy.id))
npc.hp=0
r.sim.die(npc,enemy)
assert.equal(s.leaders.has('bot0'),false)
assert.equal(b.targetId,null)

{
  const realm=new Realm(),think=addPracticePlayers(realm),social=realm.social
  const user=realm.join('user','User'),member=realm.join('member','Member')
  const [first,second]=['bot0','bot1'].map(id=>realm.players.get(id))
  const [fighter,rival]=realm.sim.rivals
  for(const id of social.companions)Object.assign(realm.players.get(id).hero,{x:fighter.x,z:fighter.z})
  first.target('bot1')
  first.hero.foe='bot1'
  think(.5)
  assert.equal(social.leaders.size,3)
  assert.equal(social.leaders.get('bot0'),fighter)
  assert.equal(social.leaders.get('bot1'),fighter)
  assert.ok(social.sameParty('bot0','bot1')&&social.sameParty('bot1','bot0'))
  assert.equal(first.targetId,null)
  assert.equal(first.hero.foe,null)
  assert.equal(first.canFight(second.hero),false)
  first.fight(first.hero,second.hero,.05)
  assert.equal(first.hero.cd,0)
  assert.equal(second.hero.hp,second.hero.maxHp)
  assert.equal(social.recruitNpc(rival,first),false)
  assert.equal(social.command(user,['invite','bot0']),false)
  assert.ok(social.command(user,['invite','member']))
  assert.ok(social.command(member,['acceptParty','user']))
  assert.equal(social.command(member,['invite','bot3']),false)
  assert.ok(social.command(user,['invite','bot3']))
  assert.equal(social.recruitNpc(fighter,realm.players.get('bot3')),false)
  think(.5)
  assert.equal(social.leaders.get('bot3'),user.hero)
  first.die(first.hero,rival)
  assert.equal(social.leaders.get('bot0'),fighter)
  for(let i=0;i<9;i++)think(.5)
  assert.ok(first.hero.hp>0)
  assert.equal(first.goal,fighter)
  realm.sim.die(fighter,rival)
  assert.equal(social.leaders.size,1)
  assert.equal(first.goal,null)
  assert.equal(second.goal,null)
  realm.leave('user')
  assert.equal(social.leaders.size,0)
}

{
  const realm=new Realm(),think=addPracticePlayers(realm),social=realm.social
  const user=realm.join('u','User'),bot=realm.players.get('bot0')
  assert.ok(social.command(user,['invite','bot0']))
  think(.5)
  const gate=id=>GATES.find(p=>p.id===id)
  function cross(id){
    const {x,z}=gate(id)
    Object.assign(user.hero,{x,z})
    user.enterGate(id)
    user.tick(.05,false)
  }
  cross('mine-in')
  assert.equal(user.area,'mine')
  bot.combatTimer=2
  think(.5)
  assert.equal(bot.area,'wild')
  bot.combatTimer=0
  bot.hero.root=1
  think(.5)
  assert.equal(bot.area,'wild')
  bot.hero.root=0
  think(.5)
  assert.equal(bot.area,'mine')
  assert.equal(bot.goal,user.hero)
  cross('mine-out')
  think(.5)
  assert.equal(bot.area,'wild')
  cross('rift-3')
  think(.5)
  assert.equal(bot.area,'rift')
  assert.equal(bot.hero.returnGate,'rift-3')
  bot.die(bot.hero,realm.sim.rivals[1])
  assert.equal(social.leaders.get('bot0'),user.hero)
  assert.equal(social.snapshot('u').party.length,2)
  for(let i=0;i<9;i++)think(.5)
  assert.ok(bot.hero.hp>0)
  assert.equal(bot.area,'rift')
  assert.equal(bot.goal,user.hero)
  cross('rift-out')
  think(.5)
  assert.equal(bot.area,'wild')
  assert.ok(walkable(bot.hero.x,bot.hero.z))
  assert.ok(Math.hypot(bot.hero.x-user.hero.x,bot.hero.z-user.hero.z)<2)
  assert.ok(social.command(user,['leaveParty']))
  assert.equal(social.leaders.size,0)
  assert.equal(bot.goal,null)
}
console.log('Companion tests passed')
