import assert from 'node:assert/strict'
import {Box3} from 'three'
import {vaultPack} from './ashen-hall/pack.js'
import {makeMonster} from './monsters.js'
const forms=new Set()
for(const label of ['Ash jackals','Coin mimics','Vault guards','Oath mages','Seal thieves']){
  const {species,form,biome}=vaultPack({kind:'Pack',label})
  forms.add(form)
  const model=makeMonster(species,null,form,biome)
  const pose=settings=>{
    model.update(settings)
    model.root.updateMatrixWorld()
    const bounds=new Box3().setFromObject(model.root,true)
    assert.ok(bounds.min.y>-.16 && bounds.max.y<2.6,form+' '+[bounds.min.y,bounds.max.y])
    return model.root.children[0].children.flatMap(j=>j.matrix.toArray())
  }
  const idle=pose({})
  assert.notDeepEqual(pose({attack:.5}),idle)
  assert.notDeepEqual(pose({moving:true,time:1,dt:.1}),idle)
  model.update({dead:1})
  assert.equal(model.root.visible,false)
}
assert.equal(forms.size,5)
console.log('Five vault creatures passed pose and bounds checks')
