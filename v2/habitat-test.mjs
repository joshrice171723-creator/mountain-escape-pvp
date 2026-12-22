import assert from 'node:assert/strict'
import {Game} from './game.js'
import {region} from './navigation.js'
import {terrainDepth} from './pvp-zones.js'
import {HABITATS,huntingArea,spiderName,localModel} from './habitats.js'

const game=new Game({server:true})
const beasts=game.rivals.filter(a=>a.form)
assert.equal(new Set(beasts.map(a=>a.form)).size,6)
assert.equal(Object.keys(HABITATS).length,6)
const names=new Set(),mixes=new Set()
for(let min=1;min<=50;min+=5)for(const x of [-1,1]){
  const area=huntingArea(x,-min*22.4+1)
  assert.equal(area.side,x<0?'West':'East')
  assert.equal(area.min,min)
  assert.equal(area.max,min+4)
  const residents=beasts.filter(a=>huntingArea(a.x,a.z)===area)
  assert.equal(area.forms.length,3)
  assert.deepEqual(new Set(residents.map(a=>a.form)),new Set(area.forms))
  names.add(area.name)
  mixes.add([...area.forms].sort().join(','))
}
assert.equal(names.size,20)
assert.equal(mixes.size,20)
assert.deepEqual(beasts.slice(0,4).map(a=>a.form),['wolf','wolf','golem','boar'])
assert.deepEqual(new Set(beasts.map(a=>a.biome)),new Set(Object.keys(HABITATS).filter(b=>b!=='fire')))
for(const a of beasts){
  assert.equal(a.biome,region(a.home.x,a.home.z))
  const {prefix,tint}=HABITATS[a.biome]
  if(a.form==='spider')assert.equal(a.name,spiderName(a.biome))
  else if(localModel(a.form,a.biome))assert.equal(a.name.replaceAll(' ','').toLowerCase(),localModel(a.form,a.biome))
  else assert.equal(a.name,prefix+' '+a.form)
  assert.equal(a.tint,tint)
  assert(!a.boss&&!a.dragonType)
  assert.equal(a.species,['boar','giant','golem'].includes(a.form)?'golem':'wolf')
  assert(Math.hypot(a.x+320,a.z+693)>=18)
}
for(let band=1;band<=50;band++){
  const group=beasts.filter(a=>terrainDepth(a.z)===band)
  assert(group.length,'Empty band '+band)
  const ceiling=10*Math.ceil(band/5)
  assert(group.every(a=>a.level>=ceiling-9&&a.level<=ceiling))
}
for(let z=-6;z>=-672;z-=5)
  assert(beasts.some(a=>Math.hypot(a.x,a.z-z)<26),'Road gap at '+z)
const [dead,wounded]=beasts
for(const a of [dead,wounded]){
  delete a.biome
  a.form="golem"
  a.species='golem'
  a.maxHp=40
}
dead.hp=0
wounded.hp=20
const baby=game.rivals.find(a=>a.dragonType==='baby')
baby.z=baby.home.z=-600
baby.hp=12
game.ensureBosses()
assert.equal(baby.z,-693)
assert.equal(baby.home.z,-693)
assert.equal(baby.hp,12)
assert.equal(wounded.biome,'scrub')
assert.equal(dead.hp,0)
assert.equal(wounded.form,'wolf')
assert.equal(wounded.hp,Math.round(wounded.maxHp/2))
console.log(beasts.length,'regular monsters across 20 areas, five elements and 50 depths')
