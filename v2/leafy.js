import {windSprays} from './forest.js'
import * as T from 'three'

import {alders as trees} from './town-sites.js'
const V=T.Vector3, tau=2*Math.PI
const offset=(p,a,r,h)=>new V(p.x+r*Math.cos(a),p.y+h,p.z+r*Math.sin(a))

// A spray has a shadow wash, a broken sunlit edge and two-tone lanceolate leaves.
function spray(random){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const c=canvas.getContext('2d')
  for(let i=0;i<330;i++){
    const a=random()*tau,r=Math.sqrt(random()),x=128+96*r*Math.cos(a),y=134+85*r*Math.sin(a)
    c.save()
    c.translate(x,y)
    c.rotate(a+.85*(random()-.5))
    const w=13+random()*21,h=w*(.42+random()*.25)
    const l=Math.min(79,14+i*.042+(208-y)*.166+random()*17)
    for(const k of [-1,1]){
      c.beginPath()
      c.moveTo(-w*.41,0)
      c.quadraticCurveTo(w*.14,h*k*1.55,w,0)
      c.closePath()
      c.fillStyle='hsl('+(132-l*.92)+',49%,'+(l+k*5)+'%)'
      c.fill()
    }
    c.restore()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

export function classicAlders(){
  const group=new T.Group(),pose=new T.Object3D()
  const timber=new T.InstancedMesh(new T.CylinderGeometry(.14,.33,1,7),new T.MeshLambertMaterial({color:0x674633}),trees.length)
  const crowns=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshLambertMaterial({flatShading:true}),3*trees.length)
  trees.forEach(([x,z,h],i)=>{
    pose.position.set(x,h*.32,z)
    pose.scale.set(1,h*.64,1)
    pose.updateMatrix()
    timber.setMatrixAt(i,pose.matrix)
    for(let j=0;j<3;j++){
      const a=i+j*2.4
      pose.position.set(x+Math.cos(a)*.78,h*(.62+.1*j),z+Math.sin(a)*.78)
      pose.scale.set(1.6,h*.2,1.54)
      pose.rotation.y=a
      pose.updateMatrix()
      crowns.setMatrixAt(3*i+j,pose.matrix)
      crowns.setColorAt(3*i+j,new T.Color([0x486b32,0x689536,0x91b749][j]))
    }
  })
  crowns.material.defines={SOLID_CROWN:1}
  windSprays(crowns)
  group.add(timber,crowns)
  return group
}

export function addLeafy(scene,extraTrees){
  let seed=327715
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const p=[],c=[],cards=[],colors=[],uv=[],rgb=new T.Color()
  function tri(a,b,d,color,gain=1){
    rgb.set(color).multiplyScalar(gain)
    for(const v of [a,b,d]){
      p.push(v.x,v.y,v.z)
      c.push(rgb.r,rgb.g,rgb.b)
    }
  }
  function limb(a,b,r,s,color=0x785035,n=5){
    const axis=b.clone().sub(a).normalize()
    const x=new V(0,0,1).cross(axis).normalize(),z=axis.clone().cross(x)
    const ring=(v,w,i)=>v.clone().addScaledVector(x,w*Math.cos(i*tau/n)).addScaledVector(z,w*Math.sin(i*tau/n))
    for(let i=0;i<n;i++){
      const u=ring(a,r,i),v=ring(b,s,i),w=ring(a,r,i+1),y=ring(b,s,i+1)
      const gain=.7+rand()*.65
      tri(u,w,y,color,gain)
      tri(u,y,v,color,gain)
    }
  }
  function crown(center,size,tint){
    const spin=rand()*tau
    for(let j=0;j<4;j++){
      const a=spin+j*2.4,tilt=j===3?.15:.75+rand()*.53
      const right=offset(new V(),a,size,0)
      const up=offset(new V(),a+Math.PI/2,size*Math.cos(tilt)*.87,size*Math.sin(tilt)*.74)
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        const t=center.clone().addScaledVector(right,u*2-1).addScaledVector(up,v*2-1)
        cards.push(t.x,t.y,t.z)
        uv.push(u,v)
        rgb.set(tint).multiplyScalar(v?1:.55)
        colors.push(rgb.r,rgb.g,rgb.b)
      }
    }
  }
  function fern(base,s){
    for(let i=0;i<5;i++){
      const a=i*2.4+base.x,r=s*(.5+rand()*.6)
      let prev=base
      for(let j=1;j<=5;j++){
        const f=j/5,t=offset(base,a,f*r,r*(1.8*f-1.22*f*f))
        const width=r*(.26-.16*f)
        for(const sign of [-1,1]){
          const tip=offset(t,a+sign,1.33*width,.35*width)
          tri(prev,tip,t,sign===1?0x96c849:0x539138,.52+f*.63)
        }
        prev=t
      }
    }
  }
  function bed(x,z,r){
    const base=new V(x,.026,z)
    for(let i=0;i<10;i++){
      const root=offset(base,rand()*tau,rand()*r,0)
      if(i<4)crown(offset(root,0,0,.16),.26+rand()*.29,0xadd88a)
      else if(i<7)fern(root,.21+rand()*.25)
      else {
        const head=offset(root,i,.08,.24+rand()*.24)
        limb(root,head,.013,.008,0x52793b,3)
        for(let k=0;k<5;k++){
          const a=k*tau/5
          tri(head,offset(head,a,.088,.038),offset(head,a+.91,.075,.035),i%2?0xffc245:0xfff4dc)
        }
      }
    }
  }
  for(const [x,z,H] of (extraTrees||trees)){
    const h=Math.min(H,9.7), r=Math.min(1.55,h/5.8)*(x>5&&x<10&&z>0?.87:1)
    const base=new V(x,0,z),a=rand()*tau
    const knee=offset(base,a,.23*r,h*.18),fork=offset(knee,a+2.48,.46*r,h*.205)
    limb(base,knee,.46*r,.26*r,0x66412c,9)
    limb(knee,fork,.275*r,.19*r,0x744428,9)
    const leader=offset(fork,a-.22,.57*r,h*.245)
    limb(fork,leader,.207*r,.138*r)
    const blush=x<0&&z>0&&z<14
    const nearby=Math.abs(x)<12&&z>-5
    for(let i=0;i<(nearby?10:7);i++){
      const dir=i*2.4+a,upper=i>=(nearby?6:4)
      const branch=upper?leader:fork.clone().lerp(knee,i%2?.24:0)
      const bend=offset(branch,dir,(.5+rand()*.45)*r,h*(.115+rand()*.057))
      const arch=offset(bend,dir+(i%2?-.65:.72),(.52+rand()*.4)*r,h*(rand()*.06-.015))
      const end=offset(arch,dir+.2,(upper?.18:.62)*r,h*(.082+rand()*.079))
      limb(branch,bend,.15*r,.104*r)
      limb(bend,arch,.107*r,.073*r)
      limb(arch,end,.079*r,.024*r)
      const side=offset(arch,dir-1.22,.75*r,.47*r)
      limb(arch,side,.056*r,.014*r)
      if(i<6)limb(offset(base,dir,1.06*r,.012),offset(base,dir,.11,.48*r),.039,.182*r,0x674632)
      const shade=blush?0xffacbe:0xa1c67e
      crown(side,.94*r,blush?0xffb5dc:0xb3d69a)
      crown(end,(1.1+rand()*.35)*r,upper?0xfff1ac:shade)
      crown(offset(end,dir,.56*r,.32*r),.83*r,blush?0xffc7ea:0xf7efac)
      if(nearby)crown(offset(end,dir-1.22,.47*r,.53*r),.79*r,0xfff5c1)
    }
    if(nearby||!extraTrees)bed(x,z,.85)
  }
  if(!extraTrees)for(const [x,z] of [[2.65,1.65],[3.1,7.4],[2.62,10.4],[-3.52,2.1],[-5.85,10.86],[-6.4,14.5],[-21.8,1.2],[-14.2,1.2],[7.44,3.05],[6.59,11.69]])bed(x,z,.46)
  function batch(name,positions,tints,material,coords){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(tints,3))
    if(coords)g.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
    else g.computeVertexNormals()
    const mesh=new T.Mesh(g,material)
    if(coords)windSprays(mesh)
    mesh.name=name
    mesh.receiveShadow=true
    scene.add(mesh)
  }
  batch('Alder limbs and ferns',p,c,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  batch('Alder sprays',cards,colors,new T.MeshBasicMaterial({map:spray(rand),vertexColors:true,side:T.DoubleSide,alphaTest:.43}),uv)
}


