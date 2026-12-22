import assert from 'node:assert/strict'
import {Game} from './game.js'
const g=new Game({server:true}),world={serial:15}
assert.deepEqual(g.bag,['toolBox'])
g.bag.push('arrow','food','arrow')
g.gold=20
for(const n of [0,-1,0.5,'1',NaN,Infinity,21]){
  assert.equal(g.drop('gold',n),false)
  assert.equal(g.drop('arrow',n),false)
}
assert.equal(g.drop('constructor',1),false)
assert.equal(g.drop('arrow',3),false)
assert.equal(g.drop('arrow',2,world),true)
assert.deepEqual(g.bag,['toolBox','food'])
assert.equal(g.loot.at(-1).id,'pile16')
assert.equal(g.drop('gold',20,world),true)
assert.equal(g.gold,0)
for(const p of [...g.loot])g.pickUp(p,{all:true})
assert.equal(g.gold,20)
assert.deepEqual(g.bag,['toolBox','food','arrow','arrow'])
assert.equal(g.loot.length,0)
