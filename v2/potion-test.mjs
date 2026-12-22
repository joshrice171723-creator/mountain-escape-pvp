import assert from 'node:assert/strict'
import {drinkPotion,registerPotions} from './magic.js'

const items=new Map()
registerPotions((id,name,price,slot,key,desc)=>{
  assert(!items.has(id))
  items.set(id,{name,price,slot,desc})
})
assert.equal(items.size,17)
const skills=['attack','strength','defence','magic','ranged']
const game={hero:{hp:10},levels:Object.fromEntries(skills.map(k=>[k,99])),bag:[],log(){}}
for(const skill of skills){
  const base=skill+'Potion'
  const values=skill==='magic'?[2,3,4]:skill==='ranged'?[7,10,13]:[12,15,19]
  for(const [i,suffix] of ['','Medium','Large'].entries()){
    const id=base+suffix
    const item=items.get(id)
    assert.equal(item.slot,'potion')
    assert.equal(item.name,(suffix||'Small')+' '+skill+' tonic')
    assert(item.desc.includes('one point per minute'))
    game.bag.push(id,id)
    game.hero.potionCd=0
    assert(drinkPotion(game,0))
    assert.equal(game.hero.boosts[skill],values[i]*60)
    game.hero.boosts[skill]-=1
    assert(!drinkPotion(game,0),'reuse delay')
    assert.deepEqual(game.bag,[id])
    game.hero.potionCd=0
    assert(drinkPotion(game,0))
    assert.equal(game.hero.boosts[skill],values[i]*60)
    assert.equal(game.bag.length,0)
  }
  game.hero.potionCd=0
  game.bag.push(base)
  assert(!drinkPotion(game,0),'a weaker dose cannot stack')
  assert.equal(game.hero.boosts[skill],values.at(-1)*60)
  assert.equal(game.bag.pop(),base)
}
assert.equal(Object.keys(game.hero.boosts).length,5)
console.log('15 stat tonics passed duration, refresh, overlap and inventory checks')
