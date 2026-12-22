import * as T from 'three'
import {castle,ramparts,towers} from './castle-site.js'

// One instanced batch per shape. No per-frame work outside the castle valley.
export function addCastle(scene){
  const root=new T.Group(),pose=new T.Object3D(),tint=new T.Color()
  root.position.set(castle.x,0,castle.z)
  root.name=castle.name
  const stone=0x928895,shadow=0x514f63,cap=0xd9c49d,slate=0x233558,gold=0xfac360,red=0x991c35
  const shapes=[new T.BoxGeometry(),new T.CylinderGeometry(1,1,1,12),new T.ConeGeometry(1,1,12)]
  const batches=shapes.map(()=>[])
  const box=(...args)=>batches[0].push(args)
  const round=(c,x,y,z,r,h,cone=false)=>batches[cone?2:1].push([c,x,y,z,r,h,r])
  const mat=new T.MeshLambertMaterial()
  function pennant(x,y,z){
    round(gold,x,y+1.9,z,.09,4)
    box(red,x+1.44,y+3.06,z,2.9,1.52,.09)
    box(gold,x+1.25,y+3.06,z,.62,.62,.13,0,.785)
  }
  function banner(x,y,z,h){
    box(shadow,x,y,z,2.65,h,.22)
    box(red,x,y,z+.14,2.41,h-.16,.12)
    for(const k of [-1,1])box(gold,x+k*1.05,y,z+.22,.085,h-.16,.07)
    box(gold,x,y+.3,z+.22,1.16,1.16,.1,0,.785)
    box(red,x,y+.3,z+.29,.63,.63,.09,0,.785)
    box(gold,x,y-.95,z+.21,.15,1.42,.1)
  }
  function tower(x,z,h,r){
    round(shadow,x,h/2,z,r,h)
    for(let n=0;n<6;n++){
      round(n%2?0xa49bab:stone,x,(n+.5)*h/6,z,r+.05,h/6-.07)
      if(n%2===0)round(cap,x,n*h/6+.31,z,r+.21,.37)
    }
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,u=Math.sin(a),v=Math.cos(a)
      for(const y of [.42,.78])box(0x292333,x+u*r,h*y,z+v*r,.54,2.13,.26,a)
      box(cap,x+u*(r+.22),h+.78,z+v*(r+.22),r*.31,1.48,.72,a)
    }
    round(shadow,x,h-.39,z,r+.66,1.04)
    round(cap,x,h+.12,z,r+.72,.38)
    round(slate,x,h+r*1.16,z,r*.95,r*2.32,true)
    round(gold,x,h+r*2.32,z,.24,.65)
    pennant(x,h+r*2.32,z)
  }
  box(0x94836c,0,.046,0,64,.09,64)
  box(0xddd0ad,0,.104,11,8,.06,42)
  for(const [x,z,w,d] of ramparts){
    box(stone,x,5,z,w,10,d)
    const horizontal=w>d,length=Math.max(w,d)
    for(const y of [.47,7.94,9.93])box(y===9.93?cap:shadow,x,y,z,w+.33,.45,d+.33)
    for(let i=1;i<length;i+=2.5)box(cap,x+(horizontal?i-w/2:0),10.78,z+(horizontal?0:i-d/2),1.45,1.43,1.45)
    if(z===25)banner(x,5,z+1.6,6.1)
  }
  for(const [x,z] of towers)tower(x,z,x*x===64?19:16,4)
  box(shadow,0,11,25,10,6,3.5)
  box(cap,0,8.18,25,10,.5,4)
  box(cap,0,14,25,10,.5,4)
  banner(0,11,26.9,5.4)
  for(let i=0;i<24;i++)box(i%2?0x975c37:0xab754a,0,.19,32+(i+.5)*2/3,8,.24,.63)
  for(const k of [-1,1]){
    for(let i=0;i<=4;i++)box(shadow,k*4,.8,32+i*4,.38,1.68,.38)
    box(0x633521,k*4,1.39,40,.2,.22,16)
    box(0x583529,k*4,4.08,32,.2,15.6,.2,0,0,.98)
  }
  box(stone,0,11,-9,22,22,15)
  for(const y of [1,8,15,22])box(cap,0,y,-9,23,.65,16)
  for(const k of [-1,1]){
    for(const z of [-14,-4])tower(k*8.5,z,24,3)
    banner(k*4,15,-1.3,10)
    for(let j=0;j<3;j++)box(shadow,k*(2+j*2),19,-1.4,.85,2.8,.3)
  }
  box(0x392634,0,3.52,-1.27,5.5,7,.5)
  for(let i=-2;i<=2;i++)box(0x815231,i,3.47,-.98,.93,6.7,.19)
  tower(0,-9,33,5)
  for(const [i,list] of batches.entries()){
    const mesh=new T.InstancedMesh(shapes[i],mat,list.length)
    list.forEach(([color,x,y,z,w,h,d,yaw=0,roll=0,pitch=0],n)=>{
      pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(pitch,yaw,roll)
      pose.updateMatrix();mesh.setMatrixAt(n,pose.matrix);mesh.setColorAt(n,tint.setHex(color))
    })
    mesh.castShadow=mesh.receiveShadow=true
    root.add(mesh)
  }
  scene.add(root)
  return root
}
