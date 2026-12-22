import assert from 'node:assert/strict'
import {beginRound,endRound,STEP} from './gameplay-clock.js'
import {PACK_SIZE} from './pack-size.js'
import {Realm} from './realm.js'
import {addPracticePlayers} from './practice.js'
import {COURTS,STARTS,courtAt,inVenue} from './duel-venue.js'
import {clearLine,walkable} from './navigation.js'

const realNow=Date.now
let time=Date.now()
Date.now=()=>time
assert.deepEqual(COURTS,[{x:0,z:168}])
assert.equal(STARTS.length,6)
assert.equal(new Set(STARTS.map(p=>p.x+','+p.z)).size,6)
for(const point of STARTS){
  assert.equal(courtAt(point),COURTS[0])
  assert(clearLine(point.x-2.5,point.z,point.x+2.5,point.z))
}
assert.equal(courtAt({x:44,z:204}),COURTS[0])
assert.equal(courtAt({x:-44,z:132}),COURTS[0])
assert.equal(courtAt({x:-44.01,z:168}),null)
assert.equal(courtAt({x:0,z:131.99}),null)
assert(inVenue({x:230,z:410})&&inVenue({x:-26,z:72}))
assert(!inVenue({x:26,z:71.99}))
assert.equal(courtAt(null),null)
const x=0,z=81
const r=new Realm(),s=r.social
const [a,b,c]=['a','b','c'].map(id=>r.join(id,id.toUpperCase()))
const cmd=(g,...args)=>s.command(g,args)
const state=g=>s.snapshot(g.hero.id)
const duel=g=>state(g).duel
const gold=()=>[a.gold,b.gold]
const terms={stake:10,style:'melee',food:true}
const results=[]
r.renown={kill:()=>assert.fail('A duel must not award a kill'),duelResult:(winner,loser)=>results.push([winner.hero.id,loser.hero.id])}
const enter=(g,offset=0)=>Object.assign(g.hero,{x:x+offset,z})
const accept=()=>cmd(b,'acceptDuel','a',duel(b).id)
const propose=()=>cmd(a,'duel','b',terms)
const play=()=>{assert(propose());assert(accept())}
const begin=()=>{time+=3000;s.tick()}
const clean=()=>{
  for(const g of [a,b]){
    assert(!g.inDuel())
    assert.equal(g.duelRules(),null)
    assert.equal(g.targetId,null)
    assert.equal(g.hero.hp,g.hero.maxHp)
    assert.equal(g.hero.dead,0)
    assert.equal(g.combatTimer,0)
    assert.equal(g.kills,0)
    assert.equal(g.hero.skull,0)
    assert(inVenue(g.hero)&&!courtAt(g.hero))
    assert.equal(g.hero.z,81)
  }
  assert.equal(r.sim.loot.length,0)
}
a.gold=b.gold=100
assert(!propose())
enter(a)
assert(!propose())
enter(b,1)
enter(c,-1)
assert(!cmd(a,'duel','a'))
assert(!cmd(a,'duel','missing'))
for(const value of [null,[],{stake:'5'},{stake:-1},{stake:0.5},{stake:101},{stake:Infinity},{food:1},{style:'unarmed'},{fixed:1},{unarmored:null}]){
  assert(!cmd(a,'duel','b',value))
}
a.gold=Number.MAX_SAFE_INTEGER
assert(!propose())
a.gold=100
assert(propose())
assert.equal(duel(a).status,'outgoing')
assert.equal(duel(b).status,'incoming')
const old=duel(b).id
assert(!a.canFight(b.hero))
assert(!cmd(a,'acceptDuel','b',old))
assert(!cmd(c,'acceptDuel','a',old))
assert(!cmd(c,'duel','a'))
assert(!cmd(b,'trade','c'))
assert(cmd(b,'declineDuel','a'))
assert.equal(duel(a),null)
assert(propose())
assert(!cmd(b,'acceptDuel','a',old))
assert(!cmd(b,'acceptDuel','a'))
b.gold=9
assert(!accept())
assert.equal(duel(a),null)
b.gold=100
assert(propose())
s.duels.pending.get('a').until=0
s.tick()
assert.equal(duel(a),null)
assert(propose())
Object.assign(b.hero,COURTS[0])
assert(!accept())
enter(b,1)
assert.deepEqual(gold(),[100,100])
assert.equal(results.length,0)

play()
assert.equal(duel(a).status,'active')
assert(a.inDuel()&&b.inDuel()&&!c.inDuel())
assert.deepEqual(a.duelRules(),{...terms,fixed:false,unarmored:false,startsAt:time+3000})
assert.equal(duel(b).stake,10)
assert.equal(duel(b).style,'melee')
assert.equal(duel(b).food,true)
assert(!Object.hasOwn(duel(b),'court'))
assert.equal(duel(a).startsAt,time+3000)
assert.equal(courtAt(a.hero),COURTS[0])
assert.equal(courtAt(b.hero),COURTS[0])
assert.equal(b.hero.x-a.hero.x,79)
assert.equal(a.targetId,null)
assert.equal(b.targetId,null)
assert(!a.isDuel(a.hero,b.hero))
assert(!a.finishDuel(a.hero,b.hero))
const countdownX=a.hero.x
a.step(a.hero,b.hero,0,.05)
a.fight(a.hero,b.hero,.05)
assert.equal(a.hero.x,countdownX)
assert.equal(a.hero.cd,0)
time+=2999
s.tick()
assert.equal(a.targetId,null)
assert(!a.isDuel(a.hero,b.hero))
time++
s.tick()
assert.deepEqual(gold(),[100,100])
assert(a.canFight(b.hero)&&b.canFight(a.hero))
assert(!a.canFight(c.hero)&&!c.canFight(a.hero))
assert(!cmd(a,'trade','b'))
assert(!cmd(b,'invite','c'))
assert(!cmd(c,'invite','a'))
assert(!cmd(c,'forfeitDuel'))
assert(!cmd(a,'declineDuel','b'))
assert.equal(a.targetId,null)
assert.equal(b.targetId,null)
a.target('b')
assert.equal(a.targetId,'b')
a.hero.x=b.hero.x-1
b.hero.hp=1
const stats=g=>structuredClone({xp:g.xp,skillXP:g.skillXP,levels:g.levels,points:g.points,bag:g.bag})
const before=[a,b].map(stats)
const random=Math.random
try{
  Math.random=()=>0
  a.combatStats=()=>({accuracy:1,minHit:2,maxHit:2,rawSpeed:1,speed:1.2})
  beginRound([a,b],1)
  a.tick(STEP,false)
  assert(a.inDuel()&&b.hero.hp===1)
  endRound([a,b])
}finally{Math.random=random;delete a.combatStats}
assert.deepEqual([a,b].map(stats),before)
clean()
assert.deepEqual(gold(),[110,90])
assert.deepEqual(results,[['a','b']])
assert(!a.finishDuel(a.hero,b.hero))
assert.deepEqual(gold(),[110,90])
play()
assert(cmd(a,'forfeitDuel'))
assert(!cmd(a,'forfeitDuel'))
clean()
assert.deepEqual(gold(),[100,100])
play()
begin()
enter(b,1)
assert(!a.isDuel(a.hero,b.hero))
s.tick()
clean()
assert.deepEqual(gold(),[110,90])
enter(b,1)
play()
s.duels.active.get('a').until=0
s.tick()
clean()
assert.deepEqual(gold(),[110,90])
assert.equal(results.length,3)
play()
r.leave('a')
assert(inVenue(a.hero)&&!courtAt(a.hero)&&inVenue(b.hero)&&!courtAt(b.hero))
assert.deepEqual(gold(),[100,100])
assert.equal(duel(b),null)
assert.deepEqual(results.at(-1),['b','a'])

{
  const think=addPracticePlayers(r)
  const bot=r.players.get('bot0')
  assert(!inVenue(bot.hero))
  assert(!cmd(b,'duel','bot0'))
  enter(bot,-2)
  assert(state(b).duelCandidates.some(p=>p.id==='bot0'))
  assert(!cmd(b,'duel','bot0',{items:{food:1}}))
  assert(!cmd(b,'duel','bot0',terms))
  assert(!cmd(b,'duel','bot0',{style:'magic'}))
  assert(cmd(b,'duel','bot0',{fixed:true,unarmored:true}))
  assert(courtAt(bot.hero))
  assert.equal(courtAt(bot.hero),courtAt(b.hero))
  assert.equal(duel(b).unarmored,true)
  assert.equal(bot.duelRules().fixed,true)
  assert(Math.abs(bot.hero.x-b.hero.x)<=1.8)
  think(.5)
  assert.equal(bot.targetId,null)
  begin()
  const fixedX=bot.hero.x
  bot.step(bot.hero,b.hero,0,.05)
  assert.equal(bot.hero.x,fixedX)
  const baseline=bot.combatStats(b.hero)
  const armor={resistances:b.hero.resistances,defence:b.hero.defence},power=bot.hero.gearPower
  Object.assign(b.hero,{resistances:null,defence:500})
  bot.hero.gearPower=500
  assert.deepEqual(bot.combatStats(b.hero),baseline)
  Object.assign(b.hero,armor)
  bot.hero.gearPower=power
  b.hero.bag=['food','bones']
  b.hero.hp-=8
  assert(!b.eat())
  assert(!b.use(0))
  assert(!b.use(1))
  assert.deepEqual(b.hero.bag,['food','bones'])
  assert.equal(duel(b).status,'active')
  assert(!cmd(c,'invite','bot0'))
  assert(!cmd(c,'duel','bot0'))
  assert(!cmd(c,'trade','bot0'))
  think(.5)
  assert.equal(bot.targetId,'b')
  assert.equal(b.targetId,null)
  bot.tick(.05,false)
  assert.ok(bot.events.some(e=>e.type==='attack'&&e.targetId==='b'))
  assert(cmd(b,'forfeitDuel'))
  assert.equal(results.length,4)
  assert(inVenue(bot.hero)&&!courtAt(bot.hero))
  assert.equal(bot.lobbyWait,12)
  think(.5)
  assert(inVenue(bot.hero)&&!courtAt(bot.hero))
  assert.equal(bot.targetId,null)
  assert(!s.leaders.has('bot0'))
  assert.equal(bot.hero.hp,bot.hero.maxHp)
  assert(cmd(c,'invite','bot0'))
  assert(!cmd(b,'duel','bot0'))
  think(.5)
  assert(!cmd(b,'duel','bot0'))
  assert.equal(s.leaders.get('bot0'),c.hero)

  const archer=r.players.get('bot1')
  enter(archer,2)
  const before=stats(archer)
  assert(cmd(b,'duel','bot1',{style:'ranged',food:true}))
  begin()
  b.hero.hp-=8
  b.eat()
  assert.equal(b.food,0)
  b.hero.cd=0
  b.fight(b.hero,archer.hero,.05)
  assert.equal(b.targetId,null)
  assert.equal(archer.hero.hp,archer.hero.maxHp)
  assert.equal(b.targetId,null)
  assert(Math.abs(b.hero.x-archer.hero.x)>70)
  archer.hero.x=b.hero.x+4
  archer.tick(.05,false)
  assert.ok(archer.events.some(e=>e.type==='attack'&&e.targetId==='b'))
  assert.deepEqual(stats(archer),before)
  assert(cmd(b,'forfeitDuel'))
  assert.equal(results.length,4)
  archer.hero.bag=archer.bag.filter(id=>id!=='arrow')
  archer.hero.quiver=null
  assert.equal(state(b).duelCandidates.find(p=>p.id==='bot1').style,'melee')
  assert(cmd(b,'duel','bot1'))
  assert.equal(archer.hero.style,'melee')
  assert(cmd(b,'forfeitDuel'))
}

{
  const pairs=Array.from({length:7},(_,i)=>['left','right'].map(tag=>{
    const g=r.join(tag+i,tag+i)
    enter(g)
    return g
  }))
  const enterPair=([left,right])=>{
    assert(cmd(left,'duel',right.hero.id))
    return cmd(right,'acceptDuel',left.hero.id,duel(right).id)
  }
  for(const [i,pair] of pairs.slice(0,6).entries()){
    assert(enterPair(pair))
    for(const g of pair)assert.equal(courtAt(g.hero),COURTS[0])
    assert.equal(pair[0].hero.x,-39.5)
    assert.equal(pair[1].hero.x,39.5)
    assert.equal(pair[0].hero.z,STARTS[i].z+.5+Math.sign(STARTS[i].x)*4)
    assert.equal(pair[1].hero.z,STARTS[i].z+.5+Math.sign(STARTS[i].x)*4)
  }
  assert(!enterPair(pairs[6]))
  for(const g of pairs[6])assert(!g.inDuel()&&!courtAt(g.hero)&&!duel(g))
  begin()
  // Participants can cross starting positions, but cannot hit other pairs.
  const [fighter,opponent]=pairs[0],stranger=pairs[1][1]
  Object.assign(fighter.hero,STARTS[1])
  Object.assign(stranger.hero,{x:fighter.hero.x+1,z:fighter.hero.z})
  s.tick()
  assert(fighter.canFight(opponent.hero))
  assert(!fighter.canFight(stranger.hero))
  assert(!fighter.finishDuel(fighter.hero,stranger.hero))
  fighter.fight(fighter.hero,stranger.hero,.05)
  assert.equal(fighter.hero.cd,0)
  assert.equal(stranger.hero.hp,stranger.hero.maxHp)
  assert.equal(s.duels.active.size,12)
  assert(cmd(pairs[2][1],'forfeitDuel'))
  assert(enterPair(pairs[6]))
  assert.equal(pairs[6][0].hero.x,-39.5)
  assert.equal(pairs[6][0].hero.z,STARTS[2].z+.5-4)
  time+=124000
  s.tick()
  assert.equal(s.duels.active.size,0)
  for(const g of pairs.flat())assert(inVenue(g.hero)&&!courtAt(g.hero))
  const returned=pairs.filter((_,i)=>i!==2).flat().map(g=>g.hero)
  assert.equal(new Set(returned.map(h=>h.x+','+h.z)).size,12)
  assert(returned.every(h=>walkable(h.x,h.z)))
}
{
  const world=new Realm(),social=world.social
  const left=world.join('left','Left'),right=world.join('right','Right')
  const act=(g,...args)=>social.command(g,args)
  const info=g=>social.snapshot(g.hero.id).duel
  const submit=(items,extra={})=>act(left,'duel','right',{stake:5,items,...extra})
  const counter=items=>act(right,'duelCounter','left',info(right).id,{items})
  const confirm=()=>act(left,'acceptDuel','right',info(left).id)
  const bags=()=>[left,right].map(g=>g.bag.slice().sort())
  for(const g of [left,right]){enter(g);g.gold=20}
  left.hero.bag=['sword1','food','arrow','arrow','arrow']
  right.hero.bag=['rune','rune','bow1']
  const original=bags()
  for(const items of [[],null,{food:0},{food:-1},{food:1.1},{food:2},{arrow:4},{constructor:1},{['__proto__']:1},{rune:1}]){
    assert(!submit(items))
  }
  const offered={food:1,arrow:2}
  assert(submit(offered))
  offered.food=2
  assert.deepEqual(info(right).theirs,{food:1,arrow:2})
  const old=info(right).id
  assert(!act(left,'duelCounter','right',old,{items:{}}))
  assert(!act(right,'duelCounter','left',old,{items:{rune:1},stake:50}))
  assert(!counter({bow1:2}))
  assert(counter({bow1:1}))
  assert.equal(info(left).status,'incoming')
  assert.equal(info(left).stake,5)
  assert.deepEqual(info(left).mine,{food:1,arrow:2})
  assert.deepEqual(info(left).theirs,{bow1:1})
  assert(!act(left,'acceptDuel','right',old))
  assert(!act(right,'acceptDuel','left',info(right).id))
  assert(confirm())
  assert.deepEqual(bags(),[['arrow','sword1'],['rune','rune']])
  assert.deepEqual([left,right].map(g=>social.duels.savedBag(g).sort()),original)
  const profiles=[left,right].map(g=>world.profile(g.hero.id))
  assert.deepEqual(profiles.map(p=>p.hero.bag.slice().sort()),original)
  const restarted=new Realm()
  for(const [i,profile] of profiles.entries()){
    const loaded=restarted.join('rejoined'+i,'Rejoined',profile)
    assert.deepEqual(loaded.bag.slice().sort(),original[i])
    assert.equal(loaded.gold,20)
    assert(!loaded.inDuel())
    assert(!courtAt(loaded.hero))
  }
  time+=124000
  social.tick()
  assert.deepEqual(bags(),original)
  assert.deepEqual([left.gold,right.gold],[20,20])
  assert(submit({food:1}))
  assert(counter({bow1:1}))
  right.hero.bag.pop()
  assert(!confirm())
  assert.deepEqual(left.bag.slice().sort(),original[0])
  right.hero.bag.push('bow1')
  assert(submit({food:1,arrow:2}))
  assert(counter({bow1:1}))
  assert(confirm())
  assert(act(right,'forfeitDuel'))
  assert(!act(right,'forfeitDuel'))
  assert.deepEqual(bags(),[['arrow','arrow','arrow','bow1','food','sword1'],['rune','rune']])
  assert.deepEqual([left.gold,right.gold],[25,15])
  left.hero.bag=Array(PACK_SIZE-1).fill('food')
  assert(submit({food:1}))
  assert(counter({rune:1}))
  assert(!confirm())
  assert.equal(left.bag.length,PACK_SIZE-1)
  assert.equal(right.bag.length,2)
  left.hero.bag.pop()
  left.hero.equipped.weapon='sword1'
  left.stats()
  assert(!submit({sword1:1}))
  assert(submit({food:1}))
  assert(counter({rune:1}))
  assert(confirm())
  assert(!social.duels.withGearChange(left,()=>left.unequip('weapon')))
  assert.equal(left.equipped.weapon,'sword1')
  assert.equal(left.bag.length,PACK_SIZE-3)
  world.leave('right')
  assert.equal(left.usedSlots(left.bag),PACK_SIZE)
  assert.equal(left.bag.filter(id=>id==='rune').length,1)
  assert.deepEqual(right.bag,['rune'])
  assert.equal(left.equipped.weapon,'sword1')
  assert.equal(left.gold+right.gold,40)
}
// An actual knockout pays both offers, including stacks, to the second fighter.
{
  const world=new Realm(),s=world.social
  const a=world.join('west','West'),b=world.join('east','East')
  Object.assign(a.hero,{x:-48,z:168,bag:['sword1','arrow','arrow']})
  Object.assign(b.hero,{x:48,z:206,bag:['food','rune']})
  a.gold=b.gold=12
  const id=()=>s.snapshot('west').duel.id
  assert(s.command(a,['duel','east',{stake:4,items:{sword1:1,arrow:2}}]))
  assert(s.command(b,['duelCounter','west',id(),{items:{food:1}}]))
  assert(s.command(a,['acceptDuel','east',id()]))
  assert(courtAt(a.hero)&&courtAt(b.hero))
  time+=3100
  assert(s.duels.finish(b.hero,a.hero))
  assert(!s.duels.finish(b.hero,a.hero))
  assert.deepEqual(a.bag,[])
  assert.deepEqual(b.bag.slice().sort(),['arrow','arrow','food','rune','sword1'])
  assert.deepEqual([a.gold,b.gold],[8,16])
  for(const g of [a,b])assert(inVenue(g.hero)&&!courtAt(g.hero))
  assert.deepEqual(world.profile('east').hero.bag.slice().sort(),b.bag.slice().sort())
}
Date.now=realNow
console.log('Shared arena, six paired duels, timed starts, counters, escrow, recovery and practice passed')
