import {mineMouth} from './mine-gates-art.js'
import {frameMineExit} from './mine-cutaway.js'
import {undergroundHeight} from './dungeon-height.js'
import {addRiftFX} from './district-dusk-art.js'
import {dungeonAt} from './dungeons.js'
import {pilotTravel} from './pilot-ground.js'
import * as T from 'three'
import {LANDMARKS} from './navigation.js'

// The navigation target lies in the forecourt. The field and the pointer
// target both use the actual plane between the jambs, facing either way.
function stoneOpening({x,z}){
  return LANDMARKS.some(([u,v,,kind])=>u===x&&v===z&&(kind==='ruin'||kind==='rift'))
}
export function portalBounds(gate){
  const {x,z,id}=gate
  if(gate.dungeon===7&&gate.kind==='objective')return {x,z,halfWidth:1.55,bottom:0,top:3.4}
  if(gate.dungeon!=null&&['stair','objective','lift'].includes(gate.kind))
    return {x,z,halfWidth:1.48,bottom:0,top:gate.kind==='objective'?1.65:2.2,station:true}
  if(id.startsWith('rift-'))return {x,z,halfWidth:8.25,bottom:.04,top:19.7,rift:true}
  if(id==='mine-out-D')return {x,z:z+.6,halfWidth:2.56,bottom:.04,top:5.5}
  if(gate.gantry)return {x,z,halfWidth:.91,bottom:.02,top:.71}
  if(id.startsWith('mine-out')||id.startsWith('mine-in'))return {x,z,halfWidth:1.85,bottom:.04,top:3.24}
  return {x,z:stoneOpening(gate)?z-2.55:z,halfWidth:1.24,bottom:.04,top:4.375}
}

const themes={
  rift: ['#151646','#3537ad','#06abc7','#b8fffe',0x4ffbff],
  mine: ['#40132a','#9c3423','#f78a23','#ffef9d',0xffa43e],
  arena:['#360a34','#8d0d42','#ec2544','#ffbb77',0xff244b]
}

// Static stonework shares the surrounding terrain's batches. Existing ruins
// and the timber mine entrance already contain their own architecture.
function doorway({x,z},theme,{box,shape,chip,layer}){
  const ruby=theme==='arena',gold=0xe5a33a,dark=0x463848
  const stone=ruby?[0x65454d,0x79585a,0x76505a]:[0x676374,0x756c73,0x635c68]
  const trim=ruby?gold:0xb6a28a
  layer('base')
  for(const side of [-1,1]){
    const u=x+side*1.74
    box(dark,u,.26,z,1.36,.52,1.36)
    box(trim,u,.56,z,1.23,.1,1.23)
    for(let i=0;i<5;i++)box(stone[i%3],u,.96+.71*i,z,1,.7,1)
    box(trim,u,4.267,z,1.23,.216,1.23)
    for(const face of [-1,1]){
      box(dark,u,2.38,z+face*.512,.54,2.67,.06)
      for(const k of [-1,1])box(trim,u+k*.269,2.38,z+face*.55,.046,2.72,.07)
      for(let i=-1;i<=1;i++){
        box(gold,u,2.38+i*.78,z+face*.568,.31,.31,.08,0,Math.PI/4)
        layer('light')
        shape(chip,themes[theme][4],u,2.38+i*.78,z+face*.626,.135,.175,.068)
        layer('base')
      }
    }
    if(ruby){
      box(dark,u,5.15,z,.72,.57,.72)
      box(gold,u,5.42,z,.81,.09,.81)
      shape(chip,0xc02137,u,5.7,z,.25,.44,.25)
    }
  }
  box(stone[0],x,4.69,z,4.84,.63,1.2)
  box(trim,x,5.06,z,5.01,.13,1.31)
  for(const face of [-1,1]){
    box(gold,x,4.75,z+face*.64,.67,.67,.13,0,Math.PI/4)
    layer('light')
    shape(chip,themes[theme][4],x,4.75,z+face*.72,.33,.38,.17)
    layer('base')
  }
}

function paint(draw){
  const canvas=document.createElement('canvas')
  canvas.width=256;canvas.height=448
  const ctx=canvas.getContext('2d')
  const polygon=(fill,...points)=>{
    ctx.beginPath()
    for(const [x,y] of points)ctx.lineTo(x,y)
    ctx.closePath();ctx.fillStyle=fill;ctx.fill()
  }
  draw(ctx,polygon)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  return texture
}

function field([dark,mid,bright,light]){
  return paint((ctx,poly)=>{
    const wash=ctx.createLinearGradient(0,0,0,448)
    wash.addColorStop(0,dark);wash.addColorStop(.28,mid);wash.addColorStop(.75,bright);wash.addColorStop(1,light)
    ctx.fillStyle=wash;ctx.fillRect(0,0,256,448)
    // Staggered facets gather towards a suspended jewel.
    for(const s of [-1,1]){
      ctx.save();ctx.translate(128,0);ctx.scale(s,1)
      for(let i=0;i<9;i++){
        const y=i*56,p=45+30*Math.sin(5*i)
        poly(dark+'55',[128,y-70],[p,y+20],[128,y+60])
        poly(light+'35',[128,y+60],[p,y+20],[0,y+118])
      }
      poly(bright+'66',[0,57],[91,215],[0,392])
      poly(dark+'bb',[0,80],[74,215],[0,365])
      poly(light,[0,103],[58,215],[0,341],[52,215])
      poly(light,[0,134],[34,215],[0,287])
      poly(bright,[0,164],[34,215],[0,261])
      poly('#fffadf',[0,164],[13,215],[0,242])
      poly('#ffed9a',[21,215],[82,211],[99,215],[82,219])
      // Gilded edge tracery and repeated angular runes.
      ctx.fillStyle=dark;ctx.fillRect(105,0,23,448)
      ctx.fillStyle='#ffc85f';ctx.fillRect(105,0,3,448);ctx.fillRect(123,0,5,448)
      for(let y=24;y<448;y+=49){
        poly('#fff1a3',[115,y-16],[122,y],[115,y+16],[110,y],[114,y+5],[118,y],[115,y-6],[110,y])
      }
      for(const [y,d] of [[0,1],[448,-1]]){
        poly('#ffd273',[0,y],[118,y],[105,y+64*d],[81,y+27*d],[48,y+13*d],[0,y+7*d])
        poly(dark,[0,y],[115,y],[105,y+48*d],[85,y+20*d],[48,y+9*d])
      }
      ctx.restore()
    }
  })
}

// One repeating texture animates every field. No canvas redraws or per-gate
// particle systems are needed while the player moves around the map.
function wisps(){
  const map=paint((ctx,poly)=>{
    for(let i=0;i<41;i++){
      const x=37+(i*61)%182,y=(i*173)%448,r=1.7+(i%5)*.51
      for(const v of [y,y+448]){
        poly('#fffbda',[x,v-r*2],[x+r,v],[x,v+r*2],[x-r,v])
        poly('#fffece55',[x-r,v],[x+r,v],[x-4,v+12+i%39])
      }
    }
    for(let i=0;i<6;i++){
      const x=37+i*35,y=210+51*Math.sin(i*7)
      poly('#f8faff28',[x,y-171],[x+16,y],[x-6,y+142],[x+5,y])
    }
  })
  map.wrapT=T.RepeatWrapping
  return map
}

// A walkable brass tread and a hovering marker. Only the actual entrance
// and return portal carry a full-height rift.
function station(gate,{post,box,beam,layer,shape,chip}){
  const {x,z,kind}=gate,h=undergroundHeight(x,z),up=kind==='lift'||gate.nextFloor>gate.floor
  const accent=kind==='objective'?0xffc969:kind==='lift'?0x82e7ff:0xf6e6a2
  layer('base')
  for(const [y,r,c] of [[.045,1.46,0x282232],[.073,1.34,0xc79051],[.09,1.21,0x3a353e]])
    post(c,x,h+y,z,r,.026,1,16)
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    box(0xe1b362,x+Math.sin(a)*1.05,h+.12,z+Math.cos(a)*1.05,.14,.035,.14)
  }
  layer('light')
  if(kind==='objective')shape(chip,accent,x,h+1.08,z,.42,.53,.42)
  else for(const y of [h+1.12,h+1.68])for(const s of [-1,1]){
    const dy=up?.23:-.23
    beam(accent,[x+s*.53,y-dy,z],[x,y+dy,z],.105,.105)
    beam(accent,[x,y-dy,z+s*.53],[x,y+dy,z],.105,.105)
  }
  layer('base')
}

export function buildPortals(scene,gates,tools){
  const plane=new T.PlaneGeometry(1,1)
  const material=map=>new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true})
  const shimmer=material(wisps()),fields={}
  for(const [theme,palette] of Object.entries(themes))fields[theme]=material(field(palette))
  const groups=gates.filter(g=>!g.mineNote&&!g.mineCrossing&&!g.id.startsWith('mine-cable-')&&g.id!=='rift-6'&&!(g.dungeon===7&&g.kind==='objective')).map(gate=>{
    if(gate.id==='mine-out-D')return null
    const theme=gate.id.split('-')[0]
    const {x,z,bottom,top,halfWidth,rift,station:small}=portalBounds(gate)
    if(small){
      station(gate,tools)
      return null
    }
    const group=new T.Group()
    const h=pilotTravel(x,z)??0
    scene.add(group)
    if(rift){
      if(gate.kind==='exit')group.userData.exitGate=gate
      group.position.set(x,h,z)
      addRiftFX(group,0,0,0,false,gate.id==='rift-8')
      return group
    }
    if(theme==='mine'){
      group.position.set(x,h,z)
      // Sample the same surface as the hero without moving the portal or click plane.
      mineMouth(group,gate,(u,v)=>(pilotTravel(x+u,z+v)??0)-h)
      if(gate.id.startsWith('mine-out'))group.userData.frameExit=frameMineExit(group,gate)
      return group
    }
    if(!stoneOpening(gate))doorway(gate,theme,tools)
    group.position.set(x,h+(bottom+top)/2,z)
    group.scale.set(2*halfWidth,top-bottom,1)
    const sparkles=new T.Mesh(plane,shimmer)
    sparkles.renderOrder=1
    group.add(new T.Mesh(plane,fields[theme]),sparkles)
    return group
  }).filter(Boolean)
  // Portal animation changes uniforms and textures only. Keep world updates
  // enabled so the scene can still move the entire landscape.
  for(const group of groups)group.traverse(item=>{
    item.updateMatrix()
    item.matrixAutoUpdate=false
  })
  const materials=Object.values(fields)
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  return (time,hero,camera)=>{
    const t=reduce.matches?0:time
    shimmer.map.offset.y=-t*.122%1
    shimmer.opacity=.82+.17*Math.sin(t*2.4)
    const opacity=.9+.045*Math.sin(t*1.8)
    for(const mat of materials)mat.opacity=opacity
    const d=dungeonAt(hero.x),limit=d?288:96
    for(const group of groups){
      const {x,z}=group.position
      const dx=hero.x-x,dz=hero.z-z
      group.visible=Math.abs(dx)<limit&&Math.abs(dz)<limit&&
        (!d||dungeonAt(x)===d)&&Math.hypot(dx,dz)<limit
      if(group.visible)group.userData.frameExit?.(hero,camera?.position)
    }
  }
}
