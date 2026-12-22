import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {ITEMS} from './game.js'
import {addPracticePlayers} from './practice.js'
import {STEP,ticks} from './gameplay-clock.js'
import {walkable,nearestGrid} from './navigation.js'

for(const skull of [120,0]){
  const realm=new Realm(),p=realm.join('p1','Player'),sim=realm.sim
  const npc=sim.rivals[0]
  Object.assign(npc,{skull,gold:17,root:8,poison:6,shopTarget:'traveler',foe:'p1'})
  npc.bag.push('plate1','food','food')
  npc.equipped.armor='plate1'
  const before=npc.bag.slice().sort((a,b)=>ITEMS[b].price-ITEMS[a].price)
  const kept=before.slice(0,skull?0:3)
  const {x,z}=npc
  p.die(npc,p.hero)
  assert.equal(p.gold,17+3+3*npc.rank)
  const pile=sim.loot.at(-1)
  assert.deepEqual(pile.items,before.slice(kept.length))
  assert.deepEqual([pile.x,pile.z],[x,z])
  assert.equal(npc.wait,4)
  for(let i=0;i<ticks(4)-1;i++){
    realm.step(STEP)
    assert.equal(npc.hp,0,'Rival revived early')
  }
  realm.step(STEP)
  assert.equal(npc.hp,npc.maxHp)
  const spawn=nearestGrid(npc,0,2.7)
  assert.deepEqual([npc.x,npc.z,npc.gold,npc.skull,npc.root,npc.poison],[spawn.x,spawn.z,0,0,0,0])
  assert.deepEqual(npc.bag,kept)
  assert.equal(npc.armed,!skull)
  assert.equal(npc.armored,!skull)
  assert.equal(p.canFight(npc),false)
  assert.equal(npc.shopTarget,null)
  assert.equal(npc.foe,null)
  for(let n=0;n<200&&npc.returning;n++){
    realm.step(STEP)
    assert(walkable(npc.x,npc.z))
  }
  assert(!npc.returning&&npc.z<0)
  assert.deepEqual(npc.bag,kept)
  assert.deepEqual(pile.items,before.slice(kept.length))
  assert.equal(npc.gold,0)
}
const realm=new Realm(),think=addPracticePlayers(realm),p=realm.join('p1','Player')
const bot=realm.players.get('bot0')
bot.hero.skull=120
bot.gold=23
bot.hero.z=-3
bot.die(bot.hero,p.hero)
for(let i=0;i<ticks(5);i++)think(STEP)
assert(bot.inTown&&bot.hero.hp>0)
assert.equal(bot.gold,0)
assert.equal(bot.bag.length,0)
assert.deepEqual(bot.equipped,{})
assert.equal(p.gold,23+3+3*bot.hero.rank)
const monster=realm.sim.rivals.find(a=>a.species==='wolf')
const idx=realm.sim.rivals.indexOf(monster)
realm.sim.die(monster,p.hero)
for(let i=0;i<ticks(25)&&!monster.hp;i++){
  realm.sim.worldTick=(realm.sim.worldTick??0)+1
  realm.sim.bot(monster,idx,STEP)
}
assert(monster.hp>0&&monster.z<0)
console.log('Town respawn, skull loss, protected items, coins, return walk, companion and monster respawns passed')
