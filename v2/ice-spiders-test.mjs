import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {ICE_WALL_Z} from './ice-gates.js'
import {monsterDrops} from './drops.js'
import {makeMonster} from './monsters.js'
const realm=new Realm(null,()=>false,{encounters:true})
const monsters=realm.sim.rivals.filter(a=>a.species&&!a.dormant&&Math.abs(a.home.x)<=425)
const ordinary=monsters.filter(a=>!a.boss&&!a.dragonType)
assert.equal(ordinary.length,1986)
const spiders=ordinary.filter(a=>a.density?.iceSpider)
assert.equal(spiders.length,10)
assert.equal(new Set(spiders.map(a=>a.districtCamp)).size,2)
for(const a of ordinary){
  const {x,z}=a.home
  assert(Math.abs(z-ICE_WALL_Z)>1.5,a.name+' in wall')
  assert(!(x>=-25&&x<=-1&&z<=-890&&z>=-978),a.name+' in gate passage')
  if(z>ICE_WALL_Z&&!a.density?.iceSpider){
    assert(a.biome!=='frost'&&!/^(Ice |Frost )/.test(a.name),a.name+' outside wall')
  }
}
for(const a of spiders){
  assert.equal(a.name,'Ice Spider')
  assert.equal(a.form,'spider')
  assert.equal(a.biome,'frost')
  assert.equal(a.density.kind,'training')
  assert(!a.eliteTier&&a.home.z>ICE_WALL_Z&&a.home.z<ICE_WALL_Z+30)
  assert(a.gold<=4)
  assert.deepEqual(monsterDrops(a,()=>0),['bones'])
  const model=makeMonster(a.species,null,a.form,a.biome)
  model.update({moving:true,attack:.5})
  assert(model.root.getObjectByName('mark'))
}
console.log('1986 homes, gate clearance and ten low-loot Ice Spiders passed')
