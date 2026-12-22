import assert from 'node:assert/strict'
import {Game,ITEMS,actor,SPELLS,meleeContact,rivalWeapon} from './game.js'
import {MAX_XP} from './progression.js'
import {STEP,ticks,beginRound,endRound} from './gameplay-clock.js'
import {canAdvance} from './priority.js'
const g=new Game({server:true,shared:true}),h=g.hero
for(const op of ['setStyle','setWard','toggleSpecial','chainSpecial','eat']){
  assert(canAdvance({actions:[]},[[op]],op))
  assert(!canAdvance({actions:[['target']]},[[op]],op))
}
for(const k in g.levels){g.levels[k]=99;g.skillXP[k]=12*MAX_XP}
g.worldTick=1
g.stats()
Object.assign(h,{hp:1,maxHp:99,bag:['food','food','grilledFish1','grilledFish1','bow1','sword1'],cd:.4})
assert(g.eat());assert(!g.eat(0));assert(g.eat());assert(!g.eat())
assert.equal(ticks(h.cd),6) // Input tick, 3 for food and 2 for quick food.
assert(g.setStyle('ranged'));assert(g.setStyle('melee'));assert.equal(ticks(h.cd),6)
assert(g.setWard('melee'));g.finishRound();assert(h.wardCharge<100)
const enemy=actor('enemy','Enemy',-9,-25,200)
Object.assign(h,{hp:99,maxHp:99,x:-10.5,z:-25.5})
g.actors=[h,enemy]
const hit=()=>g.resolveStrike({a:enemy,b:h,style:'melee',rolled:20,duel:false})
hit();assert.equal(h.hp,87)
g.setWard('magic');hit();assert.equal(h.hp,67)
enemy.species='wolf';g.setWard('melee');hit();assert.equal(h.hp,67)
enemy.eliteTier='Gold';hit();assert.equal(h.hp,55);delete enemy.eliteTier
const id='dagger8'
h.equipped={weapon:id};g.stats();h.cd=0;h.mealDelay=0;h.specialEnergy=100
function attack(){g.fight(h,enemy,STEP,true)}
assert(g.chainSpecial());beginRound([g],2);attack();attack();endRound([g])
assert(h.specialQueued&&!h.doubleStrike&&h.cd>0)
assert.equal(h.specialEnergy,75)
const start=g.worldTick
for(let i=1;i<=4;i++){
  beginRound([g],start+i);g.tickActor(h,STEP);attack();endRound([g])
  assert.equal(h.specialEnergy,i<4?75:50)
}
assert.equal(h.attackTick,start+4)
assert(!h.specialQueued)
console.log('Food, switching, wards, priority, chained specials passed')

{
  const sim=new Game({server:true,shared:true}),a=sim.hero,b=actor('b','Wolf',-6,-25,200)
  Object.assign(a,{x:-10.5,z:-25.5,equipped:{weapon:'bow1'},bag:['arrow']})
  sim.stats()
  b.species='wolf';b.home={x:b.x,z:b.z}
  sim.rivals=[b];sim.actors=[a,b];sim.target(b.id);sim.toggleStrafe()
  sim.walk(-10.5,-23.5);sim.update(STEP)
  assert(a.z> -25.5&&sim.pendingStrikes.length===1)
  assert(!a.bag.includes('arrow'))
  sim.breakAway()
  assert(!sim.targetId&&sim.running&&sim.disengage===3)
  for(const spell of [SPELLS.snare,SPELLS.weaken,SPELLS.nova])
    sim.resolveStrike({a,b,style:'magic',rolled:20,spell})
  assert.equal(b.hp,135)
}

{
  const a={x:-10.5,z:-25.5,style:'melee',equipped:{weapon:'sword1'},bag:['bow1','staff1'],training:{levels:g.levels},boosts:{}}
  const b={x:-9.5,z:-25.5,ward:'melee'}
  assert(meleeContact(a,b))
  assert(!meleeContact(a,{...b,galleryY:114}))
  assert(!meleeContact(a,{...b,x:30}))
  assert.equal(rivalWeapon(a,b),-1)
  a.bag.push('rune')
  assert.equal(rivalWeapon(a,b),1)
  b.x=-4.5
  a.bag.push('arrow')
  assert.equal(rivalWeapon(a,b),0)
  b.ward='ranged'
  assert.equal(rivalWeapon(a,b),1)
  console.log('Vertical reach, supplies and ward counters passed')
}
