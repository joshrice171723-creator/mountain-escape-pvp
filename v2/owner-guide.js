import * as T from 'three'
import {newDemo} from './owner-demo.mjs'
import {elevation} from './passes.js'

const markers={
 '06-grotto':[[140,-257.5,'1   ENTER HERE'],[140,-272.5,'2   EXIT'],[161,-279,'FLANK ROAD']],
 '06-crownspan':[[247,-270,'ROPE BRIDGE',true],[266,-350,'NORTH STAIRS']],
 '06-flint':[[262,-333,'SOUTHBOUND',true],[243,-253.218,'SOUTH STAIRS']],
 '06-underpass':[[258.95337,-320.3484,'LOWER ROAD'],[249.93625,-282.40513,'SOUTH EXIT']],
 '06-silkline':[[67,-258,'SILKLINE',false,9.7],[66,-249,'BANK ROUTE']],
 '06-ruin':[[97,-253,'BROKEN COLUMNS'],[92,-248,'RETREAT']],
 '06-webfield':[[180,-275,'1   ENTER HERE'],[180,-285,'2   EXIT']]
}
export function reviewGuide(view){
 let group,id
 return stop=>{
  if(stop?.id===id)return
  id=stop?.id
  if(group){
    group.removeFromParent()
    group.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()})
    group=null
  }
  if(!markers[id])return
  group=new T.Group()
  group.name='Private review guide'
  view.scene.add(group)
  const add=(obj,n)=>{obj.renderOrder=200+n;obj.frustumCulled=false;group.add(obj)}
  const common={transparent:true,depthWrite:false,depthTest:false,fog:false,toneMapped:false}
  const vertices=[]
  let a=stop
  for(let leg of newDemo(stop).legs){
    const silk=!!leg.shortcut
    if(silk)leg={x:81,z:-258}
    const dx=leg.x-a.x,dz=leg.z-a.z,len=Math.hypot(dx,dz),u=dx/len,v=dz/len
    const upper=!!(a.upper||leg.upper)
    for(let d=1.25;d<len;d+=2.65){
      const x=a.x+u*d,z=a.z+v*d
      const point=(along,across)=>{
        const px=x+u*along-v*across,pz=z+v*along+u*across
        return [px,(silk?9.7:elevation(px,pz,upper))+.13,pz]
      }
      for(const side of [-1,1]){
        const b=point(-.22,side*.49),c=point(-.46,side*.49)
        vertices.push(...point(.28,0),...b,...c,...c,...point(.04,0),...point(.28,0))
      }
    }
    a=leg
  }
  const path=new T.BufferGeometry()
  path.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  add(new T.Mesh(path,new T.MeshBasicMaterial({...common,depthTest:true,side:T.DoubleSide,color:0x73edff,opacity:.85})),0)
  for(const [x,z,title,upper=false,y=elevation(x,z,upper)] of markers[id]){
    const ring=new T.Mesh(new T.RingGeometry(.86,1,48),new T.MeshBasicMaterial({...common,side:T.DoubleSide,color:0xffce67}))
    ring.position.set(x,y+.15,z);ring.rotation.x=-Math.PI/2;add(ring,1)
    const canvas=document.createElement('canvas')
    canvas.width=512;canvas.height=124
    const ctx=canvas.getContext('2d')
    ctx.beginPath();ctx.roundRect(8,5,496,86,22)
    ctx.fillStyle='#101927ed';ctx.fill()
    ctx.strokeStyle='#ffd584';ctx.lineWidth=5;ctx.stroke()
    ctx.beginPath();ctx.moveTo(234,89);ctx.lineTo(278,89);ctx.lineTo(256,118);ctx.closePath()
    ctx.fillStyle='#ffd584';ctx.fill()
    ctx.textAlign='center';ctx.font='bold 44px Arial';ctx.fillText(title,256,64,462)
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
    const label=new T.Sprite(new T.SpriteMaterial({...common,map}))
    label.position.set(x,y+3.5,z)
    label.onBeforeRender=(_,scene,camera)=>{
      const d=camera.position.distanceTo(label.position)
      const w=Math.min(10,Math.max(1.2,d*.21))
      label.visible=true;label.scale.set(w,w*124/512,1)
      label.material.opacity=Math.min(1,Math.max(0,(d-3)/2))*Math.min(1,Math.max(0,(52-d)/12))
    }
    add(label,2)
  }
 }
}
