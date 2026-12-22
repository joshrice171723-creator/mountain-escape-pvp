import assert from 'node:assert/strict'
import {Game,ITEMS,actor,SPELLS,meleeContact,rivalWeapon} from './game.js'
import {canAdvance} from './priority.js'
const g=new Game({server:true,shared:true}),h=g.hero
for(const op of ['setStyle','setWard','toggleSpecial','chainSpecial','eat']){
  assert(canAdvance({actions:[]},[[op]],op))
  assert(!canAdvance({actions:[['target']]},[[op]],op))
}
for(const k in g.levels)g.levels[k]=99
Object.assign(h,{hp:1,maxHp:250,bag:['food','food','grilledFish1','grilledFish1','bow1','sword1'],cd:.4})
assert(g.eat());assert(!g.eat(0));assert(g.eat());assert(!g.eat())
assert(Math.abs(h.cd-2.2)<1e-6)
assert(g.setStyle('ranged'));assert(g.setStyle('melee'));assert.equal(h.cd,2.2)
assert(g.setWard('melee'));g.tickActor(h,.05);assert(h.wardCharge<100)
const enemy=actor('enemy','Enemy',26.5,-49,200)
Object.assign(h,{hp:100,maxHp:100,x:26,z:-49})
g.actors=[h,enemy]
const hit=()=>g.resolveStrike({a:enemy,b:h,style:'melee',rolled:20,duel:false})
hit();assert.equal(h.hp,85)
g.setWard('magic');hit();assert.equal(h.hp,65)
enemy.species='wolf';g.setWard('melee');hit();assert.equal(h.hp,53)
const id=Object.keys(ITEMS).find(k=>ITEMS[k].special?.cost<=50&&ITEMS[k].style==='melee')
h.equipped={weapon:id};g.stats();h.cd=0;h.specialEnergy=100
assert(g.chainSpecial());g.fight(h,enemy,.05)
assert(h.specialQueued&&!h.doubleStrike&&h.cd>0)
g.fight(h,enemy,.05);assert.equal(g.pendingStrikes.length,1)
h.cd=0;g.fight(h,enemy,.05);assert.equal(g.pendingStrikes.length,2)
assert.equal(h.specialEnergy,100-2*ITEMS[id].special.cost)
console.log('Food, switching, wards, priority, chained specials passed')

{
  const sim=new Game({server:true,shared:true}),a=sim.hero,b=actor('b','Wolf',26.8,-49,200)
  Object.assign(a,{x:26,z:-49,hp:50})
  b.species='wolf';b.home={x:b.x,z:b.z}
  sim.rivals=[b];sim.actors=[a,b];sim.target(b.id);sim.toggleStrafe()
  sim.walk(26,-48);sim.tick(.05,false)
  assert(a.z> -49&&sim.pendingStrikes.length===1)
  sim.breakAway()
  assert(!sim.targetId&&sim.running&&sim.disengage===3)
  for(const spell of [SPELLS.snare,SPELLS.weaken,SPELLS.nova])
    sim.resolveStrike({a,b,style:'magic',rolled:20,spell})
  assert.equal(b.hp,135)
}

{
  const a={x:26,z:-49,style:'melee',equipped:{weapon:'sword1'},bag:['bow1','staff1'],training:{levels:g.levels},boosts:{}}
  const b={x:26.8,z:-49,ward:'melee'}
  assert(meleeContact(a,b))
  assert(!meleeContact(a,{...b,galleryY:114}))
  assert(!meleeContact(a,{...b,x:30}))
  assert.equal(rivalWeapon(a,b),-1)
  a.bag.push('rune')
  assert.equal(rivalWeapon(a,b),1)
  b.x=32
  a.bag.push('arrow')
  assert.equal(rivalWeapon(a,b),0)
  b.ward='ranged'
  assert.equal(rivalWeapon(a,b),1)
  console.log('Vertical reach, supplies and ward counters passed')
}
