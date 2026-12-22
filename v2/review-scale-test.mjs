import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Group,MeshBasicMaterial,OrthographicCamera,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {makeActor} from './actors.js'
import {makeMonster} from './monsters.js'
import {studioAssets} from './studio-assets.js'
import {frameReview} from './review-scale.js'

globalThis.location={protocol:'file:'}
const hero=makeActor({kind:'hero',trial:true})
hero.update({time:0,dt:.016,equipped:{weapon:'sword1',armor:'plate1'},armed:true,armored:true})
const camera=new OrthographicCamera()
const loader=new GLTFLoader().register(()=>({
  name:'geometry-only',loadMaterial:async()=>new MeshBasicMaterial()
}))
function check(root,width,height,name){
  root.updateMatrixWorld(true)
  const point=new Vector3()
  root.traverseVisible(mesh=>{
    if(!mesh.isMesh)return
    for(let i=0;i<mesh.geometry.attributes.position.count;i++){
      mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld).project(camera)
      const y=height*(1-point.y)/2
      if(!(Math.abs(point.x)<1&&Math.abs(point.z)<1&&y>=100&&y<=height-165)){
        assert.fail(name+' at '+width+'px exceeds stage bounds '+point.toArray())
      }
    }
  })
}
for(const [key,scale] of Object.entries({dragon:10,titan:5,baby:1.1,twin:2.45,hydra:3.5,sungiant:2.48,frostgiant:2.75,nyra:1.6})){
  const asset=studioAssets.find(a=>a.key===key)
  const bytes=await readFile(new URL('./studio/'+asset.id+'.glb',import.meta.url))
  const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
  scene.scale.setScalar(asset.height)
  const root=new Group()
  root.scale.setScalar(scale)
  // Exercise the same replacement as the asynchronous studio model loader.
  for(const child of [makeMonster('wolf',null,'wolf').root,scene]){
    root.clear().add(child)
    for(const [w,h] of [[390,630],[1152,760]]){
      const arena=frameReview(camera,root,hero.root,w,h)
      assert(arena>=1&&hero.root.position.z===0&&hero.root.position.x<0)
      assert.equal(hero.root.scale.x,1)
      assert.equal(root.scale.x,scale)
      camera.updateMatrixWorld()
      check(hero.root,w,h,'hero')
      const span=camera.right-camera.left
      for(let i=0;i<12;i++){
        root.rotation.y=i*Math.PI/6
        frameReview(camera,root,hero.root,w,h)
        assert.equal(camera.right-camera.left,span)
        check(root,w,h,key)
      }
      frameReview(camera,root,hero.root,w,h,2)
      assert.equal(camera.right-camera.left,span/2)
    }
  }
}
console.log('Review scale passed for 8 sculpts, replacements, 12 angles, zoom and both stage sizes.')
