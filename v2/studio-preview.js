import {Box3,Vector3,Group} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {studioAssets} from './studio-assets.js'

// Studio sculpts are static. Load only on an explicit outfit preview, leaving
// the animated player rig and its server equipment completely independent.
export async function loadSculpt(key){
 const asset=studioAssets.find(entry=>entry.id===key)
 if(!asset)throw new Error('Unknown studio asset')
 const {scene}=await new GLTFLoader().loadAsync('/studio/'+key+'.glb')
 const box=new Box3().setFromObject(scene),center=box.getCenter(new Vector3())
 const scale=asset.height/(box.max.y-box.min.y)
 if(!Number.isFinite(scale)||scale<=0)throw new Error('Invalid studio dimensions')
 scene.scale.multiplyScalar(scale)
 scene.position.set(-center.x,-box.min.y,-center.z).multiplyScalar(scale)
 scene.traverse(m=>{
  if(!m.isMesh)return
  m.castShadow=m.receiveShadow=true
 })
 const root=new Group(),pivot=new Group()
 pivot.add(scene);pivot.rotation.y=asset.yaw
 root.add(pivot)
 root.userData.outfit=key
 return {root,update(){},dispose(){
  const used=new Set()
  scene.traverse(m=>{
   if(!m.isMesh)return
   used.add(m.geometry)
   for(const mat of [m.material].flat()){
    used.add(mat)
    for(const val of Object.values(mat))if(val?.isTexture)used.add(val)
   }
  })
  for(const item of used){item.dispose();item.image?.close?.()}
  root.clear()
 }}
}
