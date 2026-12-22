import assert from 'node:assert/strict'
import {Game} from './game.js'
import {Realm} from './realm.js'
import {mineBanks,MINE_GATES} from './mines.js'
import {inspectMine,crossMine,mineDeath,mineTimers,restoreMineTimers,advanceMine,mineAggressive,mineBlocks} from './mine-life.js'
import {fishCommand,tickFishing} from './angling.js'
import {clearCatchMob} from './fishing-encounter.js'
const g=new Game(),h=g.hero
g.save=()=>{}
const actors=g.rivals.filter(a=>a.mineSlot)
assert.equal(actors.length,556)
assert.equal(new Set(actors.map(a=>a.name)).size,37)
const a=actors[0],b=actors[1]
Object.assign(h,{x:a.x+1,z:a.z})
const swings=[]
const fight=g.fight.bind(g)
g.fight=(a,b,...args)=>{swings.push(a.id);return fight(a,b,...args)}
for(let i=0;i<4;i++){
  g.worldTick=i
  advanceMine(g,a,.6)
}
assert.equal(a.foe,h.id)
assert.equal(b.foe,null)
assert.equal(swings[0],a.id)
Object.assign(h,{x:a.x+15,z:a.z})
advanceMine(g,a,.6)
assert.equal(a.foe,null)
const training=actors.find(a=>a.card.kind==='Training')
assert(!mineAggressive(training,{x:training.x+1,z:training.z,level:1}))
const farm=actors.find(a=>a.card.kind==='Farm'&&!a.card.route)
assert(!mineAggressive(farm,{x:farm.x+1,z:farm.z,level:farm.level*2}))
const guard=actors.find(a=>a.card.type==='guard')
Object.assign(h,{x:guard.x+1,z:guard.z})
advanceMine(g,guard,.6)
assert.equal(swings.at(-1),guard.id)
assert(!guard.mineWarning&&!guard.warning)
assert(!mineBlocks(guard,{x:guard.x-1,z:guard.z},g.worldTick))
for(const p of MINE_GATES.filter(p=>p.mineNote||p.mineCrossing)){
  Object.assign(h,{x:p.x,z:p.z})
  if(p.mineNote){assert(inspectMine(g,p));assert.equal(h.mineNotes[p.mineNote],1);continue}
  assert(!crossMine(g,p))
  const obj={hero:h,agilityLevel:p.requiredAgility}
  assert(crossMine(obj,p))
  assert.deepEqual(obj.shortcut.end,{x:p.toX,z:p.toZ})
}
for(const p of mineBanks){
  Object.assign(h,{x:p.x,z:p.z,moving:false})
  g.fishXP=13034431
  g.combatTimer=0
  h.bag=[]
  assert(fishCommand(g,'start',p.id,'reed','worm'),p.name+g.fishStatus)
  tickFishing(g,20,()=>0)
  if(p.shallow){assert(!g.catchMob);assert(g.bag[0]?.startsWith('rawFish'))}
  else{assert(g.catchMob,p.name);clearCatchMob(g)}
  fishCommand(g,'stop')
}
const silver=actors.find(a=>a.card.kind==='Silver')
silver.hp=0
mineDeath(silver,g)
assert.equal(h.mineNotes[silver.mineZone],3)
assert.equal(silver.wait,1200)
const timers=mineTimers(actors),before=silver.mineUntil
mineDeath(silver,g)
assert.equal(silver.mineUntil,before)
restoreMineTimers(actors,timers)
Object.assign(h,silver.home)
silver.mineUntil=Date.now()-1
g.worldTick++
advanceMine(g,silver,.6)
assert.equal(silver.hp,0)
h.x+=5
g.worldTick++
advanceMine(g,silver,.6)
assert.equal(silver.hp,silver.maxHp)
const realm=new Realm(null,()=>false,{encounters:true})
const one=realm.join('one','First'),two=realm.join('two','Second')
const mob=one.rivals.find(a=>a.mineSlot)
assert(mob&&two.rivals.includes(mob))
Object.assign(one.hero,{x:mob.x+1,z:mob.z})
Object.assign(two.hero,{x:mob.x+2,z:mob.z})
assert(!one.canFight(two.hero))
assert(one.canFight(mob))
one.resolveStrike({a:one.hero,b:mob,rolled:10000,style:'melee',stance:'balanced'})
assert.equal(mob.hp,0)
const world=realm.world()
assert(world.mineTimers[mob.id]>Date.now())
assert(!world.rivals.some(a=>a.mineSlot))
const restored=new Realm(world,()=>false,{encounters:true})
assert.equal(restored.sim.rivals.find(a=>a.id===mob.id).hp,0)
console.log('Solo and shared mine checks passed. Independent hits, guard, fishing, notes, stamps, crossings, PvP, kills, occupied respawn and restart.')
