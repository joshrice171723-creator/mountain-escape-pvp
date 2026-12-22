import {xpForLevel} from './resource-xp.js'
import {tickMining} from './mining.js'
import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {craftCommand,craftState,tickCraft} from './craft.js'
import {tickFishing} from './angling.js'
import {fishingChance,fishingSpots} from './fishing.js'
import {ITEMS} from './game.js'
const r=new Realm(),g=r.join('p1','Maker'),h=g.hero,spot=fishingSpots[0]
const act=(...a)=>craftCommand(g,a)
const stand=p=>Object.assign(h,{x:p.x,z:p.z,moving:false})
stand(spot)
assert.equal(g.fishXP,0)
assert(!act('fish','start',spot.id,'tide','worm'))
assert(act('fish','start',spot.id,'reed','worm'))
tickFishing(g,3,()=>.3)
assert(g.bag.includes('rawFish1'))
assert(!g.use(g.bag.indexOf('rawFish1')))
assert(!h.equipped.raw)
tickFishing(g,3,()=>.01)
assert(g.catchMob&&r.sim.actors.includes(g.catchMob))
assert(!g.fishJob)
g.catchMob.hp=0
tickCraft(g,.1)
assert(!g.catchMob)
g.bag.push('deepMeat1')
assert(!act('fish','cook','deepMeat1',h.x,h.z))
g.bag.push('logs')
assert(act('woodcraft','light','logs'))
assert(!act('fish','cook','deepMeat1',h.x,h.z))
assert.match(g.fishStatus,/Cooking 8/)
assert(g.bag.includes('deepMeat1'))
g.cookXP=xpForLevel(8)
assert(!act('fish','cook','deepMeat1',h.x+1,h.z))
assert(act('fish','cook','deepMeat1',h.x,h.z))
tickFishing(g,1.51,()=>0)
assert(g.bag.includes('rawFish1')&&!g.fishJob)
assert(act('fish','cook','rawFish1',h.x,h.z))
tickFishing(g,1.51,()=>0)
assert(g.bag.includes('grilledFish1')&&g.bag.includes('roastMeat1'))
// A fresh character has 10 HP. Eat while alive and check both healing and consumption.
h.hp=1
const before=h.hp,meals=g.bag.filter(id=>id==='roastMeat1').length
assert(g.use(g.bag.indexOf('roastMeat1')))
assert.equal(h.hp,Math.min(h.maxHp,before+ITEMS.roastMeat1.stats.Healing))
assert.equal(g.bag.filter(id=>id==='roastMeat1').length,meals-1)
stand({x:7,z:-1.5})
assert(act('mine','mine','east'))
tickMining(g,3.3,()=>0)
assert(g.bag.includes('ironOre'))
assert(act('mine','stop'))
stand({x:-12,z:37})
assert(act('mine','smelt','ironBar'))
assert(g.bag.includes('ironBar'))
g.bag.push('logs','logs','rawFish1')
await new Promise(r=>setTimeout(r,1050));assert(act('woodcraft','fletch','arrow'))
await new Promise(r=>setTimeout(r,1050));assert(act('woodcraft','light','logs'))
assert(act('fish','cook','rawFish1',h.x,h.z))
tickFishing(g,1.51,()=>0)
assert(!g.bag.includes('rawFish1'))
const saved=g.readCharacter(r.profile('p1'))
for(const k of ['fishXP','cookXP','mineXP','smithXP','fletchXP','fireXP'])assert(saved[k]>0,k)
assert.equal(craftState(g,true).mining.recipes.length,135)
assert(fishingChance(99,'tide','blood')>fishingChance(1,'reed','worm'))
console.log('Craft progression, food, combat, inventory, shared encounters and persistent XP passed')


// Two people fish one shoal. A late cast cannot claim a seventh fish.
{
  const realm=new Realm(),a=realm.join('p1','East'),b=realm.join('p2','West')
  const now=Date.now
  let time=now()
  try{
    Date.now=()=>time
    for(const player of [a,b]){
      player.resourceRoll=()=>0
      Object.assign(player.hero,{x:spot.x,z:spot.z,moving:false})
      assert(craftCommand(player,['fish','start',spot.id,'reed','worm']))
      assert.equal(craftState(player,true).skillPose.action,'fish')
    }
    for(let i=0;i<3;i++)for(const player of [a,b])tickFishing(player,3,()=>.3)
    tickFishing(a,3,()=>.3)
    for(const player of [a,b]){
      assert.equal(player.bag.filter(id=>id==='rawFish1').length,3)
      assert(!player.fishJob)
      assert(!craftCommand(player,['fish','start',spot.id,'reed','worm']))
    }
    time+=61000
    assert(craftCommand(b,['fish','start',spot.id,'reed','worm']))
    console.log('Shared fishing, last catch and restock passed')
  }finally{Date.now=now}
}
