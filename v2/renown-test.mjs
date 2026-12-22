import assert from 'node:assert/strict'
import {Renown} from './renown.js'
import {Realm} from './realm.js'
const game=id=>({hero:{id,name:id},gold:0,equipped:{weapon:'sword1'},levels:{attack:98}})
const a=game('Ada'),b=game('Bo'),npc=game('Wolf').hero
const players=new Map([['Ada',a],['Bo',b]])
const r=new Renown()
assert(r.tick(players,1))
assert(!r.tick(players,1))
assert(!r.command(a,['renown','title','Attack master']))
r.kill(a.hero,b.hero,{items:['sword1'],gold:12},players)
assert.deepEqual(Object.keys(r.snapshot(a).feed[0]).sort(),['at','id','killer','victim'])
assert.equal(r.snapshot(a).target,'Bo')
const s=new Renown(JSON.parse(JSON.stringify(r.serialize())))
assert.equal(s.feed.length,0)
s.kill(b.hero,a.hero,null,players)
s.kill(b.hero,a.hero,null,players)
s.kill(npc,a.hero,null,players)
assert.equal(a.gold,30)
assert.equal(s.snapshot(a).ranks[0].score,6)
assert.equal(s.serialize().people.length,2)
a.levels.attack=99
s.tick(players,1)
assert(s.command(a,['renown','cape','Attack mantle']))
assert(a.hero.capeColor)
assert(!s.command(b,['renown','cape','Attack mantle']))
s.month='2020-12'
assert(s.tick(players,1))
assert.equal(s.snapshot(a).ranks.length,0)
assert(s.command(a,['renown','title','Frost champion 2020-12']))
assert.equal(a.hero.title,'Frost champion 2020-12')
assert(!s.tick(players,1))
const cup=new Renown()
const bot=game('bot0'),c=game('Cal'),d=game('Dee')
for(const g of [bot,c,d])players.set(g.hero.id,g)
cup.kill(a.hero,b.hero,null,players)
cup.kill(a.hero,npc,null,players)
assert.equal(cup.snapshot(a).target,'Bo')
const pile={items:['sword1'],gold:5}
a.grantGold=(amount,drop)=>{assert.equal(drop,pile);drop.gold+=amount}
cup.kill(b.hero,a.hero,pile,players)
assert.equal(pile.gold,35)
assert.deepEqual(Object.keys(cup.feed[0]).sort(),['at','id','killer','victim'])
assert.equal(cup.snapshot(a).target,'')
for(let i=0;i<5;i++)cup.kill(a.hero,bot.hero,null,players)
for(const g of [c,d])cup.kill(bot.hero,g.hero,null,players)
assert.deepEqual(cup.snapshot(a).ranks.map(row=>row.name),['Ada','Bo','Cal','Dee'])
cup.month='2020-12'
cup.tick(players,1)
for(const g of [a,b,c])assert.equal(cup.profile(g).wins.length,1)
for(const g of [bot,d])assert.equal(cup.profile(g).wins.length,0)

// Offline imports replace any stale score. Later results update the same player row.
const realm=new Realm()
const board=realm.renown=new Renown()
const joe=realm.join('p1','Joe'),kim=realm.join('p2','Kim'),zed=realm.join('p3','Zed')
const save=()=>new Renown(JSON.parse(JSON.stringify(board.serialize())))
joe.xp=500
kim.xp=499
board.loadScores([
  {id:'p5',name:'Offline',xp:700},{id:'p5',name:'Offline',xp:499},
  {id:'bot1',name:'Bot',xp:9999},{id:'r0',name:'Rival',xp:8888},
])
assert(board.tick(realm.players,.05))
assert(!board.tick(realm.players,.05))
assert.deepEqual(board.snapshot(joe).highScores,[
  {rank:1,name:'Joe',xp:500},{rank:2,name:'Kim',xp:499},
  {rank:3,name:'Offline',xp:499},{rank:4,name:'Zed',xp:0}
])
kim.die(joe.hero,kim.hero)
assert(joe.xp<500&&kim.xp>499)
assert(board.tick(realm.players,.05))
assert.deepEqual(board.highScores()[0],{rank:1,name:'Kim',xp:kim.xp})
assert.equal(board.highScores().find(r=>r.name==='Joe').xp,joe.xp)
joe.xp=0
board.syncScore(joe)
realm.leave('p1')
assert.deepEqual(save().highScores(),board.highScores())
assert.equal(save().highScores().find(r=>r.name==='Joe').xp,0)
const rebuilt=save()
rebuilt.loadScores([{id:'p2',name:'Kim',xp:3}])
assert.deepEqual(rebuilt.highScores(),[{rank:1,name:'Kim',xp:3}])

assert(!board.duelResult(kim,bot))
assert(!board.duelResult(bot,kim))
assert(!board.duelResult(kim,kim))
assert.deepEqual(board.duelScores(),[])
assert(board.duelResult(kim,joe))
assert(board.duelResult(zed,kim))
assert.deepEqual(board.snapshot(kim).duelScores,[
  {rank:1,name:'Zed',wins:1,losses:0},{rank:2,name:'Kim',wins:1,losses:1},
  {rank:3,name:'Joe',wins:0,losses:1}
])
assert(board.duelResult(kim,zed))
board.month='2020-12'
assert(board.tick(realm.players,.05))
assert.deepEqual(board.snapshot(kim).ranks,[])
assert.deepEqual(save().duelScores()[0],{rank:1,name:'Kim',wins:2,losses:1})
assert.deepEqual(save().highScores(),board.highScores())
console.log('Renown passed')
