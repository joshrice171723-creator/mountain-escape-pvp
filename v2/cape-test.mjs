import assert from 'node:assert/strict'
import {MATERIALS} from './equipment.js'
import {Game,ITEMS} from './game.js'

const g=new Game({server:true})
for(const {tier,level} of MATERIALS){
  const id='cape'+tier
  assert.deepEqual(ITEMS[id].requirement,{skill:'defence',level})
  g.bag.push(id)
  if(level>1){
    g.levels.defence=level-1
    assert.equal(g.use(g.bag.indexOf(id)),false)
  }
  g.levels.defence=level
  assert.ok(g.use(g.bag.indexOf(id)))
  assert.equal(g.equipped.cape,id)
  assert.equal(g.hero.defence,ITEMS[id].stats.Defence)
  assert.ok(!g.bag.includes(id))
}
assert.ok(g.restoreCharacter(structuredClone(g.character())))
assert.equal(g.equipped.cape,'cape12')
assert.ok(g.unequip('cape'))
assert.equal(g.hero.defence,0)
assert.equal(g.bag.length,MATERIALS.length)
console.log('Cape requirements, swaps, protection and save recovery passed')
