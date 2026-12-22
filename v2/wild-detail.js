import {elevation} from './passes.js'
import * as T from 'three'
import {region} from './navigation.js'

// Low, walk-through heath and scree. Reuse one draw as the player travels.
export function wildDetail(scene,wet,path){
  const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshLambertMaterial({flatShading:true}),1800)
  mesh.frustumCulled=false
  mesh.receiveShadow=true
  mesh.name='Heath, scree and ice shelves'
  mesh.visible=false
  scene.add(mesh)
  const palette={
    frost:[0x7591a4,0xb6d3db,0xe6f4ef,0x9bdbe5],
    clay:[0x9b5439,0xc97945,0xe8a852,0xb8a443],
    pine:[0x385234,0x557238,0x90a83e,0xebc94a],
    moor:[0x594664,0x734979,0xaf78ab,0xe2b1cb],
    scrub:[0x766430,0x9f9635,0xb4c645,0xf9c456]
  }
  const pose=new T.Object3D(),color=new T.Color()
  let last='',lastX=Infinity,lastZ=Infinity,lastCamera=false
  const groups=[],bounds=new T.Sphere(new T.Vector3(),8),lastDirection=new T.Vector3(),direction=new T.Vector3()
  // Keep terrain placement independent of the camera. Only submit the
  // clusters in front of it, with space for a few steps and a small turn.
  const matrices=new Float32Array(1800*16),colorsRGB=new Float32Array(1800*3)
  let count=0,lastZoom
  const lastPosition=new T.Vector3()
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(1800*3),3)
  function tuft(x,y,z,w,h,d,a,c){
    if(count>=mesh.instanceMatrix.count)return
    pose.position.set(x,y,z)
    pose.scale.set(w,h,d)
    pose.rotation.set(0,a,0)
    pose.updateMatrix()
    pose.matrix.toArray(matrices,count*16)
    color.setHex(c).toArray(colorsRGB,count++*3)
  }
  return ({x,z},camera,frustum)=>{
    mesh.visible=z<0&&Math.abs(x)<=425&&(z< -72||Math.abs(x)>55)
    if(!mesh.visible)return
    const i=Math.floor(x/12),j=Math.floor(z/12),key=i+':'+j
    if(camera)camera.getWorldDirection(direction)
    if(key===last&&lastCamera===!!camera&&(x-lastX)**2+(z-lastZ)**2<4&&
      (!camera||lastDirection.dot(direction)>.9997&&lastZoom===camera.projectionMatrix.elements[0]&&
        lastPosition.distanceToSquared(camera.position)<4))return
    lastX=x;lastZ=z;lastCamera=!!camera
    if(camera){
      lastDirection.copy(direction)
      lastPosition.copy(camera.position)
      lastZoom=camera.projectionMatrix.elements[0]
    }
    if(key!==last){
      last=key
      groups.length=count=0
      build(i,j)
    }
    mesh.count=0
    for(const {px,pz,first,end} of groups){
      bounds.center.set(px,0,pz)
      if(camera&&!frustum.intersectsSphere(bounds))continue
      mesh.instanceMatrix.array.set(matrices.subarray(first*16,end*16),mesh.count*16)
      mesh.instanceColor.array.set(colorsRGB.subarray(first*3,end*3),mesh.count*3)
      mesh.count+=end-first
    }
    mesh.instanceMatrix.needsUpdate=true
    mesh.instanceColor.needsUpdate=true
  }
  function build(i,j){
    for(let u=i-5;u<=i+5;u++)for(let v=j-5;v<=j+5;v++){
      let seed=(Math.imul(u,73856093)^Math.imul(v,19349663))>>>0
      const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
      const px=12*(u+rand()),pz=12*(v+rand())
      if(elevation(px,pz)>0||pz> -4||pz< -1118||Math.abs(px)>423||Math.abs(px-path(pz))<4||wet(px,pz))continue
      const zone=region(px,pz),colors=palette[zone]||palette.scrub
      const first=count
      const angle=rand()*6.28,r=.46+rand()*.8
      const rocky=zone==='frost'||zone==='clay'
      for(let k=0;k<4;k++){
        const a=angle+k*2.4,b=px+r*k*.67*Math.cos(a),c=pz+r*k*.67*Math.sin(a)
        const s=r*(1-k*.15)
        if(k&&wet(b,c))continue
        tuft(b,.02,c,1.24*s,.3*s,s,a,colors[0])
        tuft(b,.17*s,c,s,.34*s,s*.67,a,colors[1])
        tuft(b,.37*s,c,s*.86,.21*s,s*.48,a,colors[2])
        if(k%2===0)tuft(b+s*.52,.3*s,c,s*.14,s*(rocky?.6:.35),s*.12,a,colors[3])
      }
      groups.push({px,pz,first,end:count})
    }
  }
}
