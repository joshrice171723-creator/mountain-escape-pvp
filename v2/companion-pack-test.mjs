import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {addPracticePlayers} from './practice.js'
import {Game} from './game.js'
import {fighterKill,trainFighter} from './fighter-build.js'
import {spendPracticePoints} from './practice-shop.js'
import {earnedPoints} from './progression.js'
const r=new Realm(),tick=addPracticePlayers(r),s=r.social,p=r.join('p1','Leader'),q=r.join('p2','Other')
const bot=r.players.get('bot0')
Object.assign(p.hero,{x:bot.hero.x,z:bot.hero.z})
assert(s.command(p,['invite','bot0']))
tick(.5)
const store=(g,index,id)=>s.command(g,['pack','bot0',{index,id}])
const take=g=>s.command(g,['pack','bot0','take'])
p.hero.bag=['arrow','arrow','food','arrow']
q.hero.bag=['food']
assert(!store(q,0,'food'))
assert(!store(p,0,'food'))
assert(store(p,0,'arrow'))
assert.equal(s.snapshot('p1').packs[0].n,3)
assert(!store(p,0,'food'))
assert.deepEqual(p.bag,['food'])
assert(!take(q))
assert(take(p))
assert.equal(p.bag.length,4)
assert(!take(p))
assert(store(p,0,'food'))
p.hero.bag=Array(19).fill('food')
p.gold=1
assert(!take(p))
const saved=r.profile('p1')
assert(s.command(p,['leaveParty']))
assert.equal(s.snapshot('p1').packs[0].active,false)
assert(!take(p))
p.hero.bag.pop()
assert(take(p))
assert.equal(p.bag.length,19)
const q2=r.join('p3','Restored',saved)
assert.equal(q2.hero.packs.bot0.id,'food')
q2.hero.skull=120
q2.die(q2.hero,q.hero)
assert.equal(r.sim.loot.at(-1).items.length,20)
assert(!q2.hero.packs)
assert(s.command(p,['invite','bot0']))
tick(.5)
p.hero.bag=['sword1','food','food','food']
assert(store(p,0,'sword1'))
p.hero.skull=0
p.die(p.hero,q.hero)
assert(!s.leaders.has('bot0'))
assert(p.bag.includes('sword1'))
assert.equal(r.sim.loot.at(-1).items.length,1)
const a=r.sim.rivals[4],lvl=a.level,t=a.training
const old=t.skills.strength
a.stance='aggressive'
trainFighter(a,100)
assert(t.skills.strength>old&&a.level>lvl)
const before=a.level
const sum=()=>Object.values(t.levels).reduce((n,v)=>n+v,0)
const base=sum(),points=earnedPoints(t.xp)
fighterKill(a,{rank:9,maxHp:256,player:true})
assert.equal(a.level,before)
assert.equal(sum()-base,earnedPoints(t.xp)-points)
assert(sum()>base)
const xp=t.xp
fighterKill(a,{rank:9,species:'wolf'})
assert.equal(t.xp,xp)
bot.points=5
bot.xp=50
const level=bot.hero.level
spendPracticePoints(bot)
assert.equal(bot.points,0)
assert.equal(bot.hero.level,level)
console.log('Companion pack permissions, stack, fullness, restoration, both death rules and fighter builds passed')
