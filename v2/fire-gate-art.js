import * as T from 'three'
import {pilotTravel} from './pilot-ground.js'

const Z=-1320, half=5
// Bake the masonry, luminous inlay and movable seal into separate batches.
function batch(root,material){
  const positions=[],colors=[],color=new T.Color(),p=new T.Vector3()
  function add(shape,tint,x,y,z,angle=0){
    shape.rotateZ(angle).translate(x,y,z)
    const {position}=shape.attributes
    color.set(tint)
    for(let i=0;i<(shape.index?.count??position.count);i++){
      p.fromBufferAttribute(position,shape.index?.getX(i)??i)
      positions.push(p.x,p.y,p.z)
      colors.push(color.r,color.g,color.b)
    }
    shape.dispose()
  }
  function box(tint,x,y,z,w,h,d,angle){
    add(new T.BoxGeometry(w,h,d),tint,x,y,z,angle)
  }
  function finish(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,material)
    root.add(mesh)
    return mesh
  }
  return {add,box,finish}
}

export function addFireGate(scene){
  const root=new T.Group(),base=pilotTravel(0,Z)
  root.name='Ashfall • Fire Gate'
  root.position.set(0,base,Z)
  scene.add(root)
  const stone=batch(root,new T.MeshLambertMaterial({vertexColors:true}))
  const glow=batch(root,new T.MeshBasicMaterial({vertexColors:true}))
  const seal=batch(root,new T.MeshBasicMaterial({vertexColors:true}))
  const basalt=0x342535,brass=0xc07939,hot=0xff581a,gold=0xffda76
  for(const s of [-1,1]){
    const x=s*7.5
    for(let i=0;i<7;i++)stone.box(i%2?basalt:0x483343,x,1+i*2,0,5,1.97,4)
    for(const y of [1,9,14]){
      stone.box(brass,x,y,0,5,.55,4.5)
      glow.box(hot,x,y+.35,0,4.9,.13,4.35)
    }
    stone.add(new T.ConeGeometry(3,6,4),basalt,x,17,0)
    stone.box(basalt,s*11,4,0,2,9,3)
    stone.add(new T.ConeGeometry(1.65,4,5),brass,s*11,10.5,0)
    glow.box(hot,x,6,0,.44,10,4.12)
    glow.add(new T.OctahedronGeometry(1),gold,x,12,2.1)
    stone.box(basalt,s*2.6,12.6,0,7,3,3.8,-s*.51)
    glow.box(hot,s*2.6,11.6,0,6,.22,3.95,-s*.51)
    for(let i=0;i<3;i++){
      const dx=i-1
      glow.add(new T.ConeGeometry(.5,2.6-Math.abs(dx),5),i===1?gold:hot,x+dx*.55,19.6,0,-dx*.32)
    }
  }
  stone.box(brass,0,14,0,3.5,3.5,4,Math.PI/4)
  stone.box(basalt,0,14,0,3.15,3.15,4.1,Math.PI/4)
  for(const side of [-1,1]){
    const z=side*2.16
    glow.add(new T.TorusGeometry(.59,.14,6,16),gold,0,14.6,z)
    glow.box(gold,0,13.38,z,.26,1.45,.2)
    for(const y of [12.8,13.24])glow.box(gold,.24*side,y,z,.54,.19,.2)
    for(let i=-1;i<=1;i++)glow.add(new T.ConeGeometry(.31,i?1:1.6,5),hot,i*.46,15.48,z,-i*.36)
  }
  stone.finish()
  const light=glow.finish()
  for(let i=-5;i<=5;i++)seal.box(0xad381e,i*.96,5.6,0,.25,11.4,.42)
  for(const s of [-1,1])seal.box(hot,0,5,0,13,.24,.6,s*.76)
  seal.add(new T.TorusGeometry(1.54,.2,6,16),gold,0,5,0)
  seal.box(0x351628,0,5,0,2.25,2.25,.76,Math.PI/4)
  seal.add(new T.OctahedronGeometry(.74),hot,0,5,0)
  const bars=seal.finish()
  // Separate center strip so the side walls stay visible when the gate opens.
  const fire=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false})
  fire.forceSinglePass=true
  function curtain(ranges){
    const points=[],colors=[],indices=[]
    for(const [a,b] of ranges){
      for(let i=0;i<=(b-a)*2;i++){
        const x=a+i*.5,y=pilotTravel(x,Z)-base,n=points.length/3
        const tip=2.4+1.5*Math.sin(x*7)**2+.5*Math.cos(x*1.5)
        points.push(x,y-.35,0,x,y+.45,0,x,y+tip,0)
        colors.push(1,.85,.24,1,.19,.01,.61,.016,.005)
        if(i)for(const j of [n,n+1])indices.push(j-3,j,j+1,j-3,j+1,j-2)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(indices)
    const mesh=new T.Mesh(geo,fire)
    root.add(mesh)
    return mesh
  }
  curtain([[-425,-half],[half,425]])
  const center=curtain([[-half,half]])
  return (g,time)=>{
    root.visible=Math.abs(g.hero.z-Z)<200
    if(!root.visible)return
    bars.visible=center.visible=!(g.fireKey||g.testImmortal)
    fire.opacity=.68+.09*Math.sin(time*5)
    light.material.color.setScalar(.94+.06*Math.sin(time*8))
  }
}

