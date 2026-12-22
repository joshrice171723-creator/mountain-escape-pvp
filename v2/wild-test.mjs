import {PACK_SIZE} from './pack-size.js'
import {beginRound,endRound,STEP} from './gameplay-clock.js'
import {boneDrop} from './burial.js'
import {killXP} from './progression.js'
import {Game,ITEMS} from './game.js'
import {combatLevel} from './progression.js'
import {Realm} from './realm.js'
import assert from 'node:assert/strict'
const g=new Game({server:true})
assert.equal(combatLevel(g.levels),1)
assert.equal(combatLevel(Object.fromEntries(Object.keys(g.levels).map(k=>[k,99]))),99)
const original=g.hero.level
g.awardKill({id:'p2',player:true,name:'Test',rank:9,maxHp:120})
assert.equal(g.hero.level,original)
assert(g.points>0)
while(g.points)g.train('attack')
assert.equal(g.hero.level,original)
const xp=g.xp
g.awardKill({id:'r2',name:'Test',rank:9})
assert.equal(g.xp,xp)
g.reset()
g.energy=0;g.tick(1,false);assert.equal(g.energy,5)
g.move(0,1);g.tick(1,false);assert.equal(g.energy,7.5)
g.reset()
const wolf=g.rivals.find(a=>a.species==='wolf')
assert.equal(g.rivals.filter(a=>a.species==='wyrm').length,5)
Object.assign(g.hero,{x:wolf.x,z:wolf.z})
const loot=g.die(wolf,g.hero)
const bone=boneDrop(wolf)
assert(loot.items.includes(bone))
g.pickUp(loot,{all:true})
assert(g.use(g.bag.indexOf(bone)))
assert.equal(g.skillXP.prayer,12*ITEMS[bone].stats['Prayer XP'])
assert.equal(g.xp,0)
assert(g.usedSlots(g.bag)>=1&&g.usedSlots(g.bag)<=PACK_SIZE)
g.gold=0;g.hero.bag=Array(PACK_SIZE).fill('food')
g.awardKill({id:'r3',name:'Test',rank:1})
assert.equal(g.gold,0)
assert.equal(g.loot.at(-1).gold,6)
g.bag.pop()
g.tick(.05,false)
assert.equal(g.gold,6)
assert.equal(g.usedSlots(g.bag),PACK_SIZE)
g.reset()
Object.assign(g.hero,{x:g.vault.x-1.5,z:g.vault.z})
g.stash=Array(50).fill('food');g.gold=100
assert.equal(g.depositGold(100),false)
g.stash.pop();assert(g.depositGold(100))
assert.equal(g.usedSlots(g.stash),50)
g.hero.bag=Array(PACK_SIZE).fill('food')
assert.equal(g.withdrawGold(1),false)
g.bag.pop();assert(g.withdrawGold(100))
assert.equal(g.usedSlots(g.bag),PACK_SIZE)
const r=new Realm(),a=r.join('p1','One'),b=r.join('p2','Two')
Object.assign(a.hero,{x:53.5,z:-257.5});Object.assign(b.hero,{x:52.5,z:-257.5,hp:1})
a.setStance('accurate')
const random=Math.random
const hp=b.hero.maxHp
try{
 Math.random=()=>.1
 beginRound([a,b],1)
 a.fight(a.hero,b.hero,STEP)
 assert.equal(b.hero.hp,1)
 endRound([a,b])
}finally{Math.random=random}
assert.equal(a.skillXP.attack,48)
assert.equal(a.skillXP.hitpoints,16)
assert.equal(a.xp,killXP(hp))
assert.equal(b.hero.hp,0)
b.respawn();assert(b.hero.hp>0&&b.inTown)
console.log('Monsters, bones, energy, full pack coins, combat level and actual PvP damage passed')
