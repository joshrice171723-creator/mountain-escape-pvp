import assert from 'node:assert/strict'
import {combatDistance,shotClear,anyHitCell} from './combat-grid.js'
import {meleeContact} from './game.js'
import {clearShot,clearLine} from './navigation.js'
import {rail} from './ashen-hall/layout.js'
import {reachable} from './mastery-healing.js'
const a={x:rail.x+.5,z:rail.z+1.5,hp:20,id:1},b={x:a.x,z:rail.z-1.5,hp:20,id:2}
for(const [p,q] of [[a,b],[b,a]]){
  assert(!clearLine(p.x,p.z,q.x,q.z))
  assert(clearShot(p.x,p.z,q.x,q.z))
  assert(shotClear(p,q))
  assert(!meleeContact(p,q,3))
  assert(reachable({hero:p,actors:[p,q],sameParty:()=>true},q,3))
  assert(!reachable({hero:p,actors:[p,q],sameParty:()=>true},q,2.99))
}
const origin={x:10.5,z:10.5}
for(const [species,n] of [['spider',1],['wolf',2],['guard',2],['troll',2],['giant',3],['dragon',5]]){
  const target={x:origin.x+(n+1)/2,z:origin.z+(n-1)/2,species}
  assert.equal(combatDistance(origin,target),1)
  assert(anyHitCell(target,(x,z)=>x===11.5&&z===10.5))
  target.z++
  assert.equal(combatDistance(origin,target),1) // diagonal tile distance
  assert(!meleeContact(origin,target))
  target.x++
  assert(combatDistance(origin,target)>1.8)
}
assert(!meleeContact({...origin,towerY:30},{...origin,towerY:3}))
console.log('Vault rail, healing boundary, footprint range, stacked floors passed')
