import assert from 'node:assert/strict'
import {Box3} from 'three'
import {mineZones} from './mine-cards.js'
import {mineLooks} from './underground-art.js'
import {creatureArt} from './dungeon-creatures.js'
import {monsterScale} from './creature-size.js'

const names=new Set()
let count=0
function verify(a){
  const model=creatureArt(a)
  assert(model.authored,a.name)
  model.root.scale.setScalar(monsterScale(a))
  for(const attack of [0,.5,1]){
    model.update({attack,moving:true,time:.8})
    const b=new Box3().setFromObject(model.root,true)
    assert(Number.isFinite(b.max.y)&&b.min.y>-.16,a.name+' '+b.min.y)
  }
  model.update({dead:1})
  assert(!model.root.children[0].visible)
}
for(const zone of mineZones)for(const card of zone.groups){
  count+=card.pts.length
  if(names.has(card.name))continue
  names.add(card.name)
  verify({name:card.name,species:'wolf',mineSlot:card.card,gridFootprint:1})
}
assert.deepEqual(names,new Set(Object.keys(mineLooks)))
assert.equal(count,556)
for(const name of ['Foam vipers','Cell rats','Ember Mage','Slag trolls','Frost skeletons','Bolt crews','Echo archers'])verify({name,species:'wolf',form:name==='Ember Mage'?'skeleton':null})
console.log(names.size,'mine appearances,',count,'slots and 7 encounter poses passed')
