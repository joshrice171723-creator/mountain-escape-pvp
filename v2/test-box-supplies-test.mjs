import assert from 'node:assert/strict'
import {ITEMS,SPELLS} from './game.js'
import {grantTestBox,testBoxPlan,testBox} from './sets.js'

function player(bag=[]){
  return {bag,saves:0,usedSlots:list=>list.length,log(message){this.message=message},save(){this.saves++}}
}
const grant=(g,tier)=>grantTestBox(g,tier,ITEMS,SPELLS)
const archer=player(Array(13).fill('food'))
grant(archer,11)
assert.equal(archer.saves,0)
assert.equal(archer.bag.length,13)
archer.bag[0]='arrow'
grant(archer,11)
assert.equal(archer.bag.filter(id=>id==='arrow').length,1001)
assert.equal(archer.saves,1)
const mage=player()
grant(mage,12)
assert.deepEqual(mage.bag,testBox(12))
assert.deepEqual(mage.testRunes,{rune:13000,fireRune:8000,voidRune:8000})
grant(mage,12)
assert.equal(mage.testRunes.rune,26000)
mage.bag=[]
mage.testRunes.fireRune=999999
grant(mage,12)
assert.equal(mage.saves,2)
assert.equal(mage.bag.length,0)
assert.equal(mage.testRunes.rune,26000)
const melee=player()
grant(melee,8)
assert.deepEqual(melee.bag,testBox(8))
assert.equal(melee.testRunes,undefined)
melee.social={trade:{status:'open'}}
grant(melee,11)
assert.equal(melee.saves,1)
assert.equal(testBoxPlan(melee,0,ITEMS,SPELLS),null)
const full=player(Array(9000).fill('arrow'))
full.usedSlots=()=>1
grant(full,11)
assert.equal(full.saves,0)
assert.equal(full.bag.length,9000)
console.log('Set supplies, stack space, bag limits, trades and reserve limits passed.')
