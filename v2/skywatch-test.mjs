import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {skyScopes,walkHeight} from './gallery.js'
import {scopeCamera,endScope,useScope} from './skywatch.js'
import {NORTH_Z} from './north-land.js'
import {elevation} from './passes.js'
const buttons=Array.from({length:7},()=>({}))
const hud={style:{},querySelector:()=>({}),querySelectorAll:()=>buttons,remove(){}}
globalThis.document={createElement:()=>hud,addEventListener(){},removeEventListener(){},body:{append(){}}}
assert.equal(skyScopes.length,2)
for(let z=139;z<=177;z++)assert.equal(walkHeight(0,z,114),114)
assert.equal(walkHeight(9,151,114),null)
for(const site of skyScopes){
  const hero={x:0,z:177,hp:100,galleryY:114}
  const view={camera:new PerspectiveCamera(47,1,.15,620),game:{hero,farDragon:{x:-273.2,z:-1513.6},skywatchAccess:true,walk(x,z){
    assert.equal(walkHeight(x,z,114),114)
    Object.assign(hero,{x,z})
  }}}
  useScope(view,site)
  assert(scopeCamera(view,hero))
  buttons[2].onclick()
  scopeCamera(view,hero)
  const target=new Vector3(-273.2,elevation(-273.2,-1513.6)+1.5,-1513.6).project(view.camera)
  assert(Math.abs(target.x)<.001&&Math.abs(target.y)<.001&&target.z<1)
  endScope(view)
  assert.equal(view.camera.far,620)
  assert.equal(view.camera.zoom,1)
}
console.log('Two telescope positions, north boundary projection and camera restoration passed')
import {addArena} from './arena-art.js'
import {Scene,Box3} from 'three'
const scene=new Scene()
addArena(scene)
scene.updateMatrixWorld(true)
const center=new Box3().setFromObject(scene.getObjectByName('Skywatch magic orb 0.43')).getCenter(new Vector3())
assert(center.distanceTo(new Vector3(0,115.65,141))<.001)
assert(scene.getObjectByName('Skywatch glass floor').material.transparent)
assert.equal(scene.children[0].children.filter(c=>c.name.includes('brass telescope')).length,2)
console.log('Orb center, transparent material and instrument count passed')
