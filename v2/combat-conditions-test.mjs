import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {Game} from './game.js'
import {applyRoot} from './combat-grid.js'
import {conditions} from './combat-conditions.js'
globalThis.localStorage={getItem:()=>null,setItem(){},removeItem(){}}
const realm=new Realm(),r=realm.join('p1','Marten')
for(const g of [new Game(),r]){
  const state=()=>g===r?{...realm.snapshot('p1'),inTown:g.inTown}:g
  const h=g.hero
  assert.deepEqual(conditions(state()),[])
  Object.assign(h,{poison:12,slow:1.2,masterySlow:1.8,weaken:5,fragile:4,boosts:{attack:61.01}})
  applyRoot(h,1.6,8)
  let c=conditions(state())
  assert.deepEqual(c.map(o=>o.kind),['root','slow','poison','weaken','fragile','boost'])
  assert.equal(c.at(-1).clock,'1:02')
  assert.equal(c[2].label,'Poison · safe')
  h.z=-8
  h.slow=0;h.root=0
  c=conditions(state())
  assert.equal(c.find(x=>x.kind==='poison').label,'Poison')
  assert.equal(c.filter(x=>x.kind==='slow').length,1)
  assert(c.some(x=>x.kind==='immunity'))
  h.shieldTime=2;h.shieldSource='shield2';h.equipped.shield='shield1'
  assert(!conditions(state()).some(o=>o.kind==='guard'))
  h.shieldSource='shield1'
  assert(conditions(state()).some(o=>o.kind==='guard'))
  h.inactive=['shield']
  assert(!conditions(state()).some(o=>o.kind==='guard'))
  h.hp=0;assert.deepEqual(conditions(state()),[])
  h.hp=1
  Object.assign(h,{root:0,immunity:0,poison:0,masterySlow:0,fragile:0,weaken:0,boosts:{}})
  assert.deepEqual(conditions(state()),[])
  console.log(g===r?'Realm':'Solo','condition display reads active states, shield swaps, safe ground and death')
}