import assert from 'node:assert/strict'
import {drinkPotion,registerPotions} from './magic.js'

const items=new Map()
registerPotions((id,name,price,slot,key,desc)=>{
  assert(!items.has(id))
  items.set(id,{name,price,slot,desc})
})
assert.equal(items.size,17)
const game={hero:{hp:10},bag:[],log(){}}
for(const skill of ['attack','strength','defence','magic','ranged']){
  const base=skill+'Potion'
  for(const [suffix,minutes] of [['',5],['Medium',10],['Large',15]]){
    const id=base+suffix
    const item=items.get(id)
    assert.equal(item.slot,'potion')
    assert.equal(item.name,(suffix||'Small')+' '+skill+' tonic')
    assert(item.desc.includes('by 5 for '+minutes+' minutes'))
    for(let i=0;i<2;i++){
      game.bag.push(id)
      assert(drinkPotion(game,0))
      assert.equal(game.bag.length,0)
      assert.equal(game.hero.boosts[skill],minutes*60)
      game.hero.boosts[skill]-=1
    }
  }
  game.bag.push(base)
  assert(drinkPotion(game,0))
  assert.equal(game.hero.boosts[skill],899)
}
assert.equal(Object.keys(game.hero.boosts).length,5)
console.log('15 stat tonics passed duration, refresh, overlap and inventory checks')
