import assert from 'node:assert/strict'
import {Game,ITEMS} from './game.js'
import {PACK_SIZE} from './pack-size.js'
import {Market} from './market.js'

const g=new Game({server:true})
function visit({x,z}){Object.assign(g.hero,{x,z})}
visit(g.merchant)
assert.ok(g.claimKit())
const worn={...g.equipped}
assert.equal(g.usedSlots(g.bag),9)
assert.deepEqual(worn,{weapon:'sword1',armor:'armor1',shield:'shield1'})
const kit=['toolBox','hatchet1','bow1','staff1','food','food','food',...Array(20).fill('arrow'),...Array(16).fill('rune')]
assert.deepEqual(g.bag.slice().sort(),kit.slice().sort())
const old=structuredClone(g.character())
delete old.gearSeparated
old.hero.bag.push(...Object.values(worn),'sword1')
const storage=new Map([['wilds-save-v2',JSON.stringify(old)]])
Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}})
const offline=new Game()
assert.ok(offline.save())
for(const profile of [old,g.readCharacter(old),new Game().character()]){
  assert.ok(g.restoreCharacter(profile))
  assert.equal(g.character().gearSeparated,true)
  assert.deepEqual(g.equipped,worn)
  assert.equal(g.bag.filter(x=>x==='sword1').length,1)
  assert.equal(g.usedSlots(g.bag),10)
  assert.deepEqual(g.bag.slice().sort(),[...kit,'sword1'].sort())
}
visit(g.merchant)
const market=new Market()
assert.ok(!market.sell(g,'sword1',2))
assert.ok(market.sell(g,'sword1'))
assert.ok(!market.sell(g,'sword1'))
assert.deepEqual(g.equipped,worn)
visit(g.vault)
g.bag.push('armor1')
assert.ok(g.deposit('armor1'))
assert.ok(g.depositAll())
assert.deepEqual(g.equipped,worn)
assert.equal(g.bag.length,0)
assert.ok(g.withdraw('staff1'))
g.bag.push(...Array(PACK_SIZE-g.usedSlots(g.bag)).fill('food'))
assert.equal(g.usedSlots(g.bag),35)
assert.ok(!g.unequip('weapon'))
assert.ok(g.use(0))
assert.equal(g.bag[0],'sword1')
assert.ok(g.setStyle('magic'))
assert.ok(g.setSpell('spark'))
assert.equal(g.equipped.weapon,'staff1')
assert.ok(g.deposit('food'))
assert.ok(g.unequip('weapon'))
assert.equal(g.usedSlots(g.bag),PACK_SIZE)
assert.ok(g.setStyle('magic'))
const owned=()=>Object.values(g.equipped).concat(g.bag)
const before=owned().sort((a,b)=>ITEMS[b].price-ITEMS[a].price)
g.hero.id='p1'
const pile=g.die(g.hero,g.rivals[0])
assert.deepEqual(g.bag,before.slice(0,3))
assert.deepEqual(pile.items,before.slice(3))
g.respawn()
assert.deepEqual(owned().sort(),before.slice(0,3).sort())
g.hero.skull=30
assert.deepEqual(g.die(g.hero,g.rivals[0]).items.sort(),before.slice(0,3).sort())
g.respawn()
assert.deepEqual(owned(),[])
console.log('Gear storage passed')
