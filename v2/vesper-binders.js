import {paintBeast} from './beast-material.js'
import * as T from 'three'

const navy=0x102047, blue=0x2253ad, silk=0x397fcd, gold=0xffca62, bronze=0xa06533
const cloth=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})
paintBeast(cloth,'weave',2.3,.65)
const frost=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
const cache=new Map()
// Bake the embroidery and staff ornaments once per moving part.
function part(parent,name,x,y,z,draw,material=cloth){
  if(!cache.has(name)){
    const xyz=[],rgb=[]
    function piece(g,color,x,y,z,width,height,depth,tilt=0){
      g.scale(width,height,depth).rotateZ(tilt).translate(x,y,z)
      const p=g.attributes.position,c=new T.Color(color)
      for(let i=0;i<(g.index?.count??p.count);i++){
        const j=g.index?g.index.getX(i):i
        xyz.push(p.getX(j),p.getY(j),p.getZ(j))
        rgb.push(c.r,c.g,c.b)
      }
      g.dispose()
    }
    function face(color,...vertices){
      const c=new T.Color(color)
      for(const v of vertices){
        xyz.push(...v)
        rgb.push(c.r,c.g,c.b)
      }
    }
    draw((c,x,y,z,top,bottom,h,angle=0)=>piece(new T.CylinderGeometry(top,bottom,h,10),c,x,y,z,1,1,1,angle),
      (...args)=>piece(new T.OctahedronGeometry(1),...args),face)
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.computeVertexNormals()
    cache.set(name,g)
  }
  const m=new T.Mesh(cache.get(name),material)
  m.position.set(x,y,z)
  m.name=name
  m.castShadow=material===cloth
  parent.add(m)
  return m
}

export function makeBinder(a){
  const root=new T.Group(),phase=Number(a.id.slice(-1))*1.257
  const robe=part(root,'Vesper • mantle',0,0,0,(band,gem,face)=>{
    // Pleated cloak. The lining and sun share the same folds as the outer cloth.
    const fold=(u,v,d=0)=>[
      u*(.48+.27*v),
      1.83-v*(1.68-.15*Math.abs(u)+.07*Math.cos(2*Math.PI*u)),
      -.35-.48*v+.17*u*u+.047*Math.cos(u*4*Math.PI)-d
    ]
    function panel(c,a,b,v,w,d=0){
      const A=fold(a,v,d),B=fold(b,v,d),C=fold(b,w,d),D=fold(a,w,d)
      face(c,A,B,C);face(c,A,C,D)
    }
    for(let i=-8;i<8;i++){
      const a=i/8,b=(i+1)/8
      panel(i%2?0x163780:0x214998,a,b,0,.96)
      panel(gold,a,b,.96,1)
      panel(silk,a,b,.91,.93,.006)
      panel(gold,a,b,0,.048,.01)
    }
    for(const s of [-1,1]){
      panel(gold,s*.94,s,.04,.97,.014)
      face(gold,fold(0,.21,.035),fold(s,.04,.035),fold(s*.74,.04,.035))
    }
    const sun=(x,y)=>[x,1.14+y,-.64+.285*y]
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,r=i%2?.26:.38
      const ray=(t,h)=>sun(Math.sin(t)*h,Math.cos(t)*h)
      face(gold,ray(a-.4,.15),ray(a,r),ray(a+.4,.15))
      face(0xffe8ad,sun(0,0),ray(a-.4,.15),ray(a+.4,.15))
    }
    band(navy,0,.65,0,.23,.55,1.26)
    band(gold,0,.1,0,.54,.555,.055)
    band(blue,0,1.49,0,.39,.225,.61)
    band(bronze,0,1.23,0,.29,.28,.15)
    band(gold,0,1.27,0,.3,.29,.045)
    for(let i=0;i<10;i++){
      const theta=i*Math.PI/5,x=Math.sin(theta),z=Math.cos(theta)
      gem(i%2?blue:silk,.42*x,.61,.42*z,.155,.62,.155)
      gem(gold,.526*x,.24,.526*z,.046,.105,.046)
    }
    for(const s of [-1,1]){
      gem(blue,0,1.06,s*.372,.24,1.04,.125)
      gem(gold,0,1.12,s*.484,.094,.29,.036)
      gem(silk,0,1.12,s*.511,.052,.18,.019)
      gem(gold,s*.345,1.76,0,.32,.19,.32,s*.28)
      gem(blue,s*.35,1.81,0,.28,.18,.29,s*.28)
    }
    band(gold,0,1.87,0,.398,.345,.08)
    band(navy,0,2.09,0,.286,.36,.4)
    band(blue,0,2.41,0,.15,.31,.3)
    gem(blue,0,2.53,-.082,.205,.226,.23)
    band(gold,0,2.285,0,.31,.32,.046)
    for(const s of [-1,1]){
      gem(gold,s*.33,1.91,-.105,.093,.34,.14,-s*.65)
      gem(0x46dbff,s*.404,1.86,.21,.082,.115,.072)
    }
    gem(0x091127,0,2.125,.271,.237,.295,.101)
    for(const s of [-1,1]){
      gem(gold,s*.135,2.272,.306,.037,.218,.048,s*.68)
      gem(0x87ffff,s*.072,2.133,.354,.049,.023,.028)
    }
    gem(gold,0,2.395,.25,.065,.137,.055)
  })
  const arm=part(robe,'Vesper • sigil hand',-.39,1.68,0,(band,gem)=>{
    band(blue,-.115,-.19,0,.147,.213,.53,-.5)
    band(gold,-.222,-.382,0,.218,.225,.07,-.5)
    gem(navy,-.29,-.52,0,.119,.215,.12,-.4)
    gem(gold,-.324,-.623,0,.11,.045,.11,-.4)
  })
  const staff=part(robe,'Vesper • crozier',.4,1.66,0,(band,gem)=>{
    gem(blue,.133,-.045,.131,.229,.207,.292)
    band(gold,.228,-.065,.26,.18,.189,.09,.92)
    gem(navy,.335,-.068,.341,.135,.12,.147)
    band(bronze,.34,-.432,.35,.049,.04,2.29)
    for(const y of [-1.47,-.26,.105,.62,.73])
      band(gold,.34,y,.35,.071,.078,.08)
    for(const s of [-1,1]){
      gem(gold,.34+s*.111,.84,.35,.06,.238,.066,-s*.62)
      gem(gold,.34+s*.205,1.074,.35,.044,.19,.047,s*.18)
    }
  })
  const flame=part(staff,'Vesper • cold fire',.34,1.06,.35,(_,gem)=>{
    gem(0x47ceff,0,0,0,.151,.36,.151)
    gem(0xe2ffff,0,-.033,0,.179,.205,.179)
    for(const s of [-1,1]){
      gem(0x209cff,s*.138,.103,0,.047,.26,.05,-s*.24)
      gem(0x87ffff,s*.08,.303,s*.058,.037,.101,.04,s*.18)
    }
  },frost)
  const hand=part(arm,'Vesper • seal',-.34,-.77,0,(_,gem)=>gem(0x8beaff,0,0,0,.105,.15,.105),frost)
  robe.scale.setScalar(1.18)
  let cast=0
  function update({time=0,dt=.016,form=a.form,attack,moving,hp}){
    const ice=form==='iceMage',t=time*2.6+phase
    cast+=((attack?1:0)-cast)*(1-Math.exp(-dt*12))
    const lift=(ice?.63:1.62)+cast*.95+.07*Math.sin(t)
    robe.rotation.x=.025*Math.sin(t)+(moving?.037:0)+cast*.04
    arm.rotation.x=-lift
    staff.rotation.z=-.105+.04*Math.sin(t)-cast*.18
    staff.rotation.x=.035*Math.cos(t)+cast*.34
    flame.rotation.y=t*1.7
    flame.scale.setScalar(.96+.088*Math.sin(t*4)+cast*.38)
    hand.scale.setScalar(.8+.2*Math.cos(t*3)+cast)
    hand.visible=flame.visible=!(hp<=0)
  }
  update(a)
  return {root,update}
}

