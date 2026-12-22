import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {bandCap} from './depth-levels.js'
import {makeMonster} from './monsters.js'
import {fishingSpots} from './fishing-spots.js'
import {hookMonster,hasCatchMob,tickCatchMob,clearCatchMob} from './fishing-encounter.js'

const r=new Realm(),g=r.join('p1','Angler'),other=r.join('p2','Visitor')
const h=g.hero
// Separate outings must outlast winner protection and the single-combat lock.
const realNow=Date.now
let now=realNow()
Date.now=()=>now
try{
for(const [i,spot] of fishingSpots.entries()){
  now+=10000
  Object.assign(h,{x:spot.x,z:spot.z,autoRetaliate:false,hp:Math.max(h.maxHp,500)})
  const tier=1+i%5
  assert(hookMonster(g,spot,tier),spot.id)
  const mob=g.catchMob
  assert.equal(mob.level,bandCap(spot.mobZ)-5+tier)
  assert(hasCatchMob(g)&&!hookMonster(g,spot,tier))
  assert(!other.canFight(mob))
  assert(g.canFight(mob))
  assert(!r.world().rivals.includes(mob))
  for(let j=0;j<5&&!mob.attack;j++){
    now+=600
    g.worldTick=(g.worldTick??0)+1
    tickCatchMob(g,.6)
  }
  assert(g.events.some(e=>e.type==='attack'&&e.actorId===mob.id&&e.targetId===h.id),spot.id+' attack')
  makeMonster(mob.species,null,mob.form,mob.biome).update({moving:true,attack:.5})
  const gold=g.gold
  g.resolveStrike({a:h,b:mob,rolled:mob.hp,style:'melee',stance:h.stance})
  assert(!hasCatchMob(g))
  const pile=g.loot.at(-1)
  assert.equal(pile.ownerId,h.id)
  assert.deepEqual(pile.items,['deepMeat'+tier])
  assert.equal(g.gold,gold)
  assert(!other.visibleLoot.includes(pile))
  tickCatchMob(g,.05)
  assert(!g.rivals.includes(mob))
  g.bot(mob,0,120)
  assert.equal(mob.hp,0)
}
const spot=fishingSpots.at(-1)
assert(!hookMonster(g,spot,6))
assert(hookMonster(g,spot,5))
h.x+=20
tickCatchMob(g,.05)
assert(!hasCatchMob(g))
h.x=spot.x
assert(hookMonster(g,spot,5))
tickCatchMob(g,91)
assert(!hasCatchMob(g))
assert(hookMonster(g,spot,5))
const last=g.catchMob
if(g.syncCatchActors){
  assert(other.rivals.includes(last))
  r.leave(h.id)
  assert(!other.rivals.includes(last))
}else clearCatchMob(g)
assert(!hasCatchMob(g))
console.log('Fishing predators attacked at all 15 banks. Drops, ownership, leash, timeout and cleanup passed.')
}finally{Date.now=realNow}
