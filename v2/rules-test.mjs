import assert from 'node:assert/strict'
import {Game,ITEMS,SPELLS} from './game.js'
import {walkable,clearLine} from './navigation.js'
const data=new Map()
globalThis.localStorage={setItem(k,v){data.set(k,v)},getItem(k){return data.get(k)??null}}
Math.random=()=>.5
const g=new Game()
function kit(){
  g.shop();for(let i=0;i<600&&!g.atShop;i++)g.update(.05)
  assert(g.atShop&&g.claimKit())
  assert.equal(g.claimKit(),false)
  assert.equal(g.usedSlots(g.bag),7)
  for(const id of Object.values(g.equipped))assert(!g.bag.includes(id))
  assert.deepEqual(g.equipped,{weapon:'sword1',armor:'armor1',shield:'shield1'})
  g.home()
}
assert(!g.hero.armed&&!g.bag.length&&!g.kitClaimed)
assert.equal(g.claimKit(),false)
kit()
g.target('r0')
g.update(1.5)
assert(g.rivals[0].hp<20)
assert.equal(g.xp+g.gold,0)
// Fighters now gain Hitpoints XP in combat, so allow one extra swing.
for(let i=0;i<100&&!g.kills;i++)g.update(.1)
assert.equal(g.kills,1)
assert.equal(g.points,2)
assert.equal(g.hero.skull,0)
assert.equal(g.gold,6)
assert.equal(g.xp,25)
const pile=g.visibleLoot[0]
assert.equal(pile.ownerId,'hero')
assert(g.inspectLoot(pile.id))
assert(!g.take(pile.id))
assert(g.take(pile.id,1))
g.update(1)
assert.deepEqual(pile.items,['sword1'])
assert.equal(g.bag.filter(id=>id==='shield1').length,1)
assert.equal(g.equipped.shield,'shield1')
g.bank();g.update(5)
assert(g.atBank)
assert(g.depositGold(4)&&g.withdrawGold(2)&&g.gold===4&&g.bankGold===2)
assert(g.deposit('arrow',20))
assert(g.withdraw('arrow',10))
assert(g.deposit('arrow',10))
assert(!g.deposit('sword1'))
assert(g.depositAll())
assert.equal(g.usedSlots(g.stash),9)
assert.equal(g.bag.length,0)
assert(!g.stash.includes('sword1')&&!g.stash.includes('armor1'))
assert.equal(g.stash.filter(id=>id==='shield1').length,1)
assert(g.hero.armed)
assert.deepEqual(g.equipped,{weapon:'sword1',armor:'armor1',shield:'shield1'})
const loaded=new Game()
assert.deepEqual(loaded.equipped,g.equipped)
assert.deepEqual(loaded.stash,g.stash)
assert.equal(loaded.bankGold,2)
assert.equal(loaded.xp,25)
for(const n of [0,-1,1.5,NaN,Infinity,'1'])assert(!g.withdraw('arrow',n)&&!g.withdrawGold(n))
assert(!g.deposit('constructor')&&!g.withdraw('__proto__'))
g.stash.push(...Array(41).fill('food'))
g.bag.push('food','arrow')
assert(!g.depositAll()&&g.bag.length===2)
assert(g.deposit('arrow'))
assert(!g.deposit('food'))
assert(g.withdraw('food',18))
assert(!g.withdraw('arrow')&&!g.withdraw('food'))
g.reset();kit()
g.gold=40;g.bankGold=73
g.die(g.hero,g.rivals[1])
assert.deepEqual(g.bag,['armor1','sword1','bow1'])
assert.equal(g.gold,0)
assert.equal(g.bankGold,73)
assert.equal(g.loot[0].gold,40)
assert.equal(g.loot[0].ttl,60)
assert.equal(g.visibleLoot.length,0)
assert(!g.take(g.loot[0].id,-1))
g.respawn()
assert(g.inTown&&g.hero.hp===50)
g.reset();kit()
g.hero.skull=60
g.die(g.hero,g.rivals[2])
assert.equal(g.bag.length,0)
assert.equal(g.loot[0].items.length,44)
g.reset()
g.die(g.rivals[0],g.rivals[1])
const privatePile=g.loot[0]
g.rivals.forEach(r=>{r.hp=0;r.wait=120})
g.update(29.95)
assert(!g.visibleLoot.length)
g.update(.05)
assert.equal(g.visibleLoot[0],privatePile)
g.update(30)
assert(!g.loot.length)
g.reset();kit()
const r=g.rivals[1],h=g.hero
Object.assign(h,{x:0,z:-1})
Object.assign(r,{x:0,z:-9,level:2})
assert(g.canFight(r))
r.level=h.level+6
assert(!g.canFight(r))
g.fight(r,h,.05)
assert.equal(h.hp,50)
r.level=3;r.z=-25;h.z=-33
assert(g.canFight(r))
r.level=24
assert(!g.canFight(r))
r.level=3;r.z=-25;r.hp=r.maxHp=150
g.setStyle('ranged')
g.fight(h,r,.05)
assert.equal(g.bag.filter(id=>id==='arrow').length,19)
assert.equal(h.skull,120)
assert(!g.setSpell('drain'))
assert(g.setSpell('spark'))
h.cd=0
g.fight(h,r,.05)
assert.equal(g.bag.filter(id=>id==='rune').length,15)
h.z=-30
g.fight(h,r,.05)
assert.equal(g.bag.filter(id=>id==='rune').length,15)
g.levels.magic=8
g.bag.push('fireRune','voidRune')
assert(g.setSpell('frost'));h.cd=0;g.fight(h,r,.05)
assert(!r.slow);g.tickStrikes(2)
assert(r.slow>0&&!g.bag.includes('fireRune'))
assert(g.setSpell('drain'));h.cd=0;h.hp=12;g.fight(h,r,.05)
assert.equal(h.hp,12);g.tickStrikes(2)
assert(h.hp>12&&!g.bag.includes('voidRune'))
const hp=r.hp
g.setSpell('nova');h.cd=0;g.fight(h,r,.05)
assert.equal(r.hp,hp)
assert.equal(ITEMS.bow1.stats.Range,ITEMS.staff1.stats.Range)
assert.equal(Object.keys(SPELLS).length,27)
g.reset()
g.rivals.forEach(r=>{r.hp=0;r.wait=120})
g.toggleRun()
g.walk(13,-12)
for(let i=0;i<150&&g.goal;i++){
  const {x,z}=g.hero
  g.update(.05)
  assert(clearLine(x,z,g.hero.x,g.hero.z))
}
assert(Math.hypot(g.hero.x-13,g.hero.z+12)<.1)
assert(g.energy<100)
g.update(20)
assert.equal(g.energy,100)
g.reset()
for(let i=0;i<100;i++){
  g.update(.2)
  assert(g.rivals.every(a=>a.z<0&&walkable(a.x,a.z)))
}
assert.equal(g.xp+g.gold,0)
const originalNow=Date.now
try{
  let now=1700000000000
  Date.now=()=>now
  g.reset()
  g.gold=13
  g.die(g.hero,g.rivals[0])
  assert.equal(g.visibleLoot.length,0)
  now+=31000
  const afterPause=new Game()
  assert.equal(afterPause.visibleLoot[0].ttl,29)
  assert.equal(afterPause.visibleLoot[0].gold,13)
  afterPause.update(.05)
  assert.equal(afterPause.visibleLoot[0].ttl,29)
  afterPause.save()
  now+=30000
  assert.equal(afterPause.visibleLoot.length,0)
  assert.equal(new Game().loot.length,0)
  g.loot=[{id:'legacy',x:0,z:-1,ttl:12,items:['food'],gold:0,ownerId:'hero'}]
  assert.equal(g.visibleLoot[0].ttl,12)
  now+=12000
  assert.equal(g.visibleLoot.length,0)
}finally{Date.now=originalNow}
console.log('Riftmarch v2 simulation passed')

