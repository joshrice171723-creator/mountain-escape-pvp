import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// The Outrider uses the existing stance and gait controller. Its A-pose has
// different bone lengths from the town actors, so it owns its own bind pose.
const H=2.36
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
export async function loadOutrider(){
 const {scene}=await new GLTFLoader().loadAsync('/studio/studio-outrider.glb')
 scene.updateMatrixWorld(true)
 const parts=[]
 scene.traverse(m=>{if(m.isMesh)parts.push(m)})
 if(parts.length!==1)throw Error('Expected one Outrider surface')
 const model=parts[0],geometry=model.geometry.applyMatrix4(model.matrixWorld)
 geometry.computeBoundingBox()
 const box=geometry.boundingBox,center=box.getCenter(new T.Vector3())
 const scale=H/(box.max.y-box.min.y)
 geometry.translate(-center.x,-box.min.y,-center.z).scale(scale,scale,scale)
 const mat=model.material
 mat.roughness=.84;mat.metalness=.025
 if(mat.map){
   mat.map.anisotropy=2
   mat.emissiveMap=mat.map
   mat.emissive.setRGB(.36,.36,.36)
 }
 return {geometry,mat}
}

const weaponMaterial=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,roughness:.61})
function handItem(source,hand){
 const data=source.userData.section
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(data.p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(data.c,3))
 g.setIndex(data.indices);g.computeVertexNormals()
 const m=new T.Mesh(g,weaponMaterial)
 m.name=source.name
 m.position.copy(source.position).multiplyScalar(.78)
 m.rotation.copy(source.rotation)
 m.scale.copy(source.scale).multiplyScalar(source.name==='Offhand'?.75:.83)
 m.castShadow=true
 hand.add(m)
 return m
}

export function outfitRig({geometry,mat}){
 const base=new T.Group(),bones=[],sides=[]
 function bone(name,parent,x,y,z=0,tilt=0){
  const b=new T.Bone()
  b.name=name
  const point=new T.Vector3(x*H,y*H,z*H)
  parent.add(b)
  parent.worldToLocal(point)
  b.position.copy(point)
  b.rotation.z=tilt
  b.userData.index=bones.push(b)-1
  return b
 }
 const hips=bone('Pelvis',base,0,.52)
 const spine=bone('Chest',hips,0,.605)
 const neck=bone('Head',spine,0,.862)
 for(const i of [-1,1]){
  const thigh=bone('Thigh'+i,hips,i*.062,.523)
  const shin=bone('Shin'+i,thigh,i*.087,.282,.01)
  const arm=bone('Upper arm'+i,spine,i*.096,.805,0,i*.607)
  const fore=bone('Forearm'+i,arm,i*.181,.683,0,-i*.12)
  const grip=bone('Hand'+i,fore,i*.255,.535,.01)
  sides.push({arm,fore,grip,thigh,shin,i})
 }
 // Use at most four weights around each joint. Duplicates at UV seams
 // receive identical weights because all falloffs use bind-space positions.
 if(!geometry.getAttribute('skinIndex')){
  const pos=geometry.getAttribute('position')
  const ids=new Uint8Array(pos.count*4),weights=new Float32Array(ids.length)
  for(let n=0;n<pos.count;n++){
   const sx=pos.getX(n)/H,x=Math.abs(sx),y=pos.getY(n)/H
   const side=sides[Number(sx>0)]
   const edge=Math.min(.167,.093+Math.max(0,.713-y)*.74)
   const arm=smooth(x,edge-.018,edge+.025)*smooth(y,.36,.405)*(1-smooth(y,.84,.877))
   const bend=smooth((x-.181)*.58+(.683-y)*.815,-.037,.038)
   let index=n*4
   function add(b,w){if(w>0){ids[index]=b.userData.index;weights[index++]=w}}
   add(side.arm,arm*(1-bend))
   add(side.fore,arm*bend)
   const leg=(1-smooth(y,.441,.552))*smooth(x,.001,.044)
   const knee=smooth(y,.242,.32)
   const torso=smooth(y,.529,.674)
   const head=smooth(y,.844,.898)
   const body=1-arm
   add(side.shin,body*leg*(1-knee))
   add(side.thigh,body*leg*knee)
   add(hips,body*(1-leg)*(1-torso))
   add(spine,body*(1-leg)*torso*(1-head))
   add(neck,body*(1-leg)*torso*head)
   if(index>n*4+4)throw Error('Excess skin weights')
  }
  geometry.setAttribute('skinIndex',new T.Uint8BufferAttribute(ids,4))
  geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 }
 base.updateMatrixWorld(true)
 const skin=new T.SkinnedMesh(geometry,mat)
 skin.name='Outrider'
 skin.bind(new T.Skeleton(bones),new T.Matrix4())
 skin.boundingSphere=new T.Sphere(new T.Vector3(0,1.17,0),2.3)
 skin.castShadow=skin.receiveShadow=true
 base.add(skin)
 let equipped,main,off
 function clear(){
  for(const item of [main,off])if(item){item.removeFromParent();item.geometry.dispose()}
  main=off=null
 }
 function pose(body,chest,head,limbs,gear){
  hips.position.y=.52*H+body.position.y-.92
  hips.quaternion.copy(body.quaternion)
  spine.quaternion.copy(chest.quaternion)
  neck.quaternion.copy(head.quaternion)
  for(let k=0;k<2;k++){
   const b=sides[k],src=limbs[k]
   b.thigh.quaternion.copy(src.leg.quaternion)
   b.shin.quaternion.copy(src.shin.quaternion)
   b.arm.quaternion.copy(src.arm.quaternion)
   b.fore.quaternion.copy(src.fore.quaternion)
   b.grip.quaternion.copy(src.grip.quaternion)
  }
  if(gear!==equipped){
   clear();equipped=gear
   if(gear?.main)main=handItem(gear.main,sides[0].grip)
   if(gear?.off)off=handItem(gear.off,sides[1].grip)
  }
  if(main)main.visible=gear.main.visible
  if(off)off.visible=gear.off.visible
 }
 return {base,pose,dispose(){clear();skin.skeleton.dispose();base.removeFromParent()}}
}
