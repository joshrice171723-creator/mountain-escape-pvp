import assert from 'node:assert/strict'
import {Game} from './game.js'
import {GATES,instanceAt} from './instances.js'
import {walkable} from './navigation.js'
const g=new Game({server:true})
for(const gate of GATES.filter(g=>g.toX>450)){
  g.reset()
  Object.assign(g.hero,{x:gate.x,z:gate.z})
  g.walk(500,-42)
  assert.equal(g.goal,null)
  g.walk(gate.x,gate.z)
  g.tick(.05,false)
  assert.equal(g.hero.x,gate.x)
  g.combatTimer=2
  assert(!g.enterGate(gate.id))
  g.tick(.05,false)
  assert.equal(g.hero.x,gate.x)
  g.combatTimer=0
  assert(g.enterGate(gate.id))
  g.tick(.05,false)
  assert.equal(g.hero.x,gate.toX)
  assert(g.restoreCharacter(g.character()))
  assert.equal(g.hero.x,gate.toX)
  const out=GATES.find(p=>p.id===instanceAt(g.hero.x)+'-out')
  assert(g.enterGate(out.id))
  for(let i=0;i<35;i++)g.tick(.05,false)
  assert.equal(instanceAt(g.hero.x),'wild')
  assert(walkable(g.hero.x,g.hero.z))
  assert(Math.hypot(g.hero.x-gate.x,g.hero.z-gate.z)<5)
}
for(const full of [true,false]){
  g.reset()
  g.hero.bag=['attackPotionLarge','shortSword2','defencePotionMedium','plate2']
  assert(!g.use(1))
  for(let i=0;i<4;i++)assert(g.use(0))
  assert(g.hero.armed&&g.hero.armored)
  assert(g.restoreCharacter(g.character()))
  assert.equal(g.hero.boosts.attack,900)
  if(full)g.hero.bag=Array(20).fill('food')
  g.tickActor(g.hero,600)
  assert(!g.hero.armored&&g.hero.armed)
  g.tickActor(g.hero,300)
  assert(g.restoreCharacter(g.character()))
  assert(!g.hero.armed&&!g.hero.armored)
  assert.equal(g.hero.defence,0)
  if(full){
    assert.deepEqual(g.hero.inactive.sort(),['armor','weapon'])
    assert.equal(g.equipped.weapon,'shortSword2')
    assert.equal(g.bag.length,20)
  }else{
    assert.deepEqual(g.bag,['plate2','shortSword2'])
    assert.deepEqual(g.equipped,{})
  }
}
console.log('All portal round trips, lockouts, boosted armor and weapon expiry, pack capacity and reload passed')
