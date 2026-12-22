import * as T from 'three'
import {ITEMS} from './game.js'
import {vesperLift} from './vesper-ground.js'
import {elevation} from './passes.js'
import {strikeDuration} from './strike-pose.js'

const floor=a=>a.galleryY??a.shortcutY??a.towerY??(elevation(a.x,a.z,!!a.upper)+(a.upper?0:vesperLift(a.x,a.z)))
const valid=a=>Number.isFinite(a?.x)&&Number.isFinite(a?.z)
const unit=t=>Math.max(0,Math.min(1,t))
const smooth=t=>T.MathUtils.smoothstep(t,0,1)
const splinter=new T.OctahedronGeometry(1)
const shaft=new T.CylinderGeometry(1,1,1,6).rotateX(Math.PI/2)
const point=new T.ConeGeometry(1,1,4).rotateX(Math.PI/2)
// A pair of tapered strips. The inner seam is narrow enough to read at player zoom.
function blade(inner,outer){
  const xyz=[],faces=[]
  for(let i=0;i<=28;i++){
    const t=i/28,a=(t-1)*1.68,width=Math.sin(Math.PI*t)**.71
    for(const r of [1-inner*width,1-outer*width])
      xyz.push(r*Math.sin(a),0,r*Math.cos(a))
    const j=i*2
    if(i)faces.push(j-2,j-1,j,j,j-1,j+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  return g.setIndex(faces)
}
const bevel=blade(0,.049),wake=blade(.049,.206)
const plane=new T.PlaneGeometry(1,1)
const up=new T.Vector3(0,1,0)
const ray=new T.Vector3()
const payloads=new Map([
  ['Wick slinger',['wick',0xff8d31,0xffec9a]],
  ['Slag trolls',['slag',0x4c3546,0xff9036]],
  ['Foam vipers',['venom',0x3aab64,0xd1ff88]],
  ['M2 Brass Widow',['silk',0xe9d8b9,0xfff8ee]]
])
const pebble=new T.DodecahedronGeometry(1)
const loop=new T.TorusGeometry(1,.099,4,12)
function payloadModel(kind,obj,mesh,body,light){
  if(kind==='silk'){
    mesh(obj,pebble,body,0,0,0,.084,.1,.104)
    for(let j=0;j<3;j++)mesh(obj,loop,light,0,0,0,.159,.107,.124).rotation.set(.64*j,.68,j*1.05)
    for(let j=-1;j<=1;j++)mesh(obj,splinter,body,.046*j,.063*j,-.231,.013,.013,.226).rotation.x=.28*j
  }else if(kind==='venom'){
    mesh(obj,pebble,body,0,0,0,.107,.108,.146)
    mesh(obj,point,body,0,0,-.147,.091,.091,.277).rotation.y=Math.PI
    mesh(obj,splinter,light,.036,.066,.048,.036,.037,.062)
    for(let j=0;j<3;j++)mesh(obj,pebble,light,.038*(j-1),.062*Math.sin(4*j),-.304-.089*j,.03,.03,.049)
  }else if(kind==='slag'){
    mesh(obj,pebble,body,0,0,0,.24,.213,.226)
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3
      mesh(obj,splinter,light,.184*Math.cos(a),.178*Math.sin(a),.058,.059,.079,.165).rotation.set(.36,a,.54)
    }
  }else{
    mesh(obj,pebble,body,0,0,0,.148,.139,.16)
    mesh(obj,pebble,light,0,.03,.056,.107,.103,.125)
    for(let i=-1;i<=1;i++)mesh(obj,point,i?body:light,.058*i,0,-.157,.068,.067,i?.237:.34).rotation.set(0,Math.PI-.26*i,0)
  }
}

function settle(view,e){
  if(e.castId==null)return false
  const fx=view.effects.find(f=>f.physical&&f.castId===e.castId&&!f.settled)
  if(!fx)return false
  if(e.sourceId!=null&&fx.sourceId!=null&&e.sourceId!==fx.sourceId)return false
  if(e.type==='fizzle'){
    fx.settled=true
    fx.obj.visible=false
    fx.life=0
    return true
  }
  if(e.actorId!=null&&fx.targetId!=null&&e.actorId!==fx.targetId)return false
  fx.settled=true
  fx.hitAt=Math.max(fx.age,fx.contact)
  fx.life=fx.hitAt+.31
  // Misses use the original aim point. Only damage can place a hit at a new cell.
  if(e.amount>0&&valid(e)&&e.outcome!=='miss'&&e.outcome!=='blocked'){
    fx.impact={...e}
    fx.contactPoint.set(e.x,floor(e),e.z)
  }else if(e.outcome==='miss'||e.amount===0)fx.miss=true
  return false
}

export function physicalStrike(view,e,actors=[]){
  if(e.type==='damage'||e.type==='fizzle')return settle(view,e)
  if((e.type!=='attack'&&!(e.preview&&e.type==='hit'))||e.special||e.spell||e.areaResolved||e.area||e.hazard||
     Number.isFinite(e.impactX)||Number.isFinite(e.impactZ)||!valid(e))return false
  const melee=e.style==='melee'
  if(!melee&&e.style!=='ranged')return false
  const a=actors.find(v=>v.id===e.actorId)
  const weapon=e.weapon??a?.equipped?.weapon,item=ITEMS[weapon]
  const payload=!melee&&payloads.get(a?.name)
  if(!melee&&!payload&&(weapon&&!/^(bow|shortBow|crossbow|heavyCrossbow|riftArc)/.test(weapon)&&
      !/^(bow|crossbow):/.test(item?.icon??'')))return false
  const marked={x:e.targetX,z:e.targetZ,upper:e.targetUpper,towerY:e.targetTowerY,
    galleryY:e.targetGalleryY,shortcutY:e.targetShortcutY}
  const b=valid(marked)?marked:e.preview&&e.targetId==null?actors[1]:actors.find(v=>v.id===e.targetId)
  if(!valid(b))return false
  const target=new T.Vector3(b.x,floor(b),b.z)
  const origin=new T.Vector3(e.x,floor(e),e.z)
  let range=Math.hypot(target.x-origin.x,target.z-origin.z)
  const yaw=Math.atan2(target.x-origin.x,target.z-origin.z)
  const flight=e.flight>0&&Number.isFinite(e.flight)?e.flight:0
  const heavy=/^(greataxe|warhammer|hammer|greatSword)/.test(item?.icon??weapon??'')
  const thrust=melee&&((e.stance??a?.stance)==='accurate'||/^(dagger|spear|pike)/.test(weapon??''))
  const bolt=/^(heavyCrossbow|crossbow)/.test(weapon??'')||a?.name==='Bolt crews'||a?.name==='Rivet thrower'
  const duration=strikeDuration(item,e.style,flight,!!a?.species)
  const contact=flight||(melee?duration*(a?.species?.5:heavy?.65:.59):(bolt?.16:.21)+range/(bolt?34:25))
  const release=melee?contact*.26:Math.min(contact*.95,a?.species?duration*.5:bolt?.16:.21)
  const obj=new T.Group()
  const paints=[]
  function paint(color,opacity=1){
    const material=new T.MeshBasicMaterial({color,opacity,transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false})
    paints.push(material)
    return material
  }
  const bright=paint(payload?.[2]??0xfff8db),edge=paint(payload?.[1]??(bolt?0x82dced:heavy?0xffaa52:0xdd9a59))
  const trail=paint(payload?.[2]??(bolt?0x69bacf:0xf1ac63),payload?.[0]==='silk'?.22:.42),dust=paint(0xd6ac82)
  function group(name,parent=obj){
    const g=new T.Group()
    g.name=name
    parent.add(g)
    return g
  }
  function mesh(parent,geo,mat,x,y,z,w,h,d){
    const m=new T.Mesh(geo,mat)
    m.position.set(x,y,z)
    m.scale.set(w,h,d)
    parent.add(m)
    return m
  }
  const line=group('launch')
  line.position.copy(origin)
  line.rotation.y=yaw
  const flightModel=group(melee?'swing':'projectile',line)
  const contactFx=group('contact'),chips=group('chips')
  contactFx.visible=chips.visible=flightModel.visible=false
  const path=group('trail',line)
  path.visible=false
  const height=a?.species?.94:1.19
  let lift=target.y-origin.y
  let arc=melee?0:Math.min(bolt?.34:1.64,range*(bolt?.026:.069))
  const reach=Math.max(.35,range-.19)
  if(melee&&!thrust){
    mesh(flightModel,bevel,bright,0,0,0,1,1,1)
    mesh(flightModel,wake,trail,0,0,0,1,1,1)
    mesh(flightModel,splinter,edge,0,0,.884,.034,.031,.138)
  }else if(thrust){
    mesh(flightModel,splinter,bright,0,0,-.28,.046,.066,.31)
    for(const side of [-1,1])mesh(flightModel,splinter,edge,side*.055,0,-.424,.021,.023,.224).rotation.y=-side*.19
  }else{
    if(payload){
      const shape=group(payload[0],flightModel)
      payloadModel(payload[0],shape,mesh,edge,bright)
    }else{
      const length=bolt?.53:.81,r=bolt?.031:.019
      mesh(flightModel,shaft,edge,0,0,-length*.5,r,r,length)
      mesh(flightModel,point,bright,0,0,.015,bolt?.088:.065,bolt?.071:.041,.208)
      for(const side of [-1,1]){
        const feather=mesh(flightModel,splinter,bolt?bright:edge,0,side*.049,-length+.102,.027,.056,.145)
        feather.rotation.x=side*.27
      }
    }
    for(const roll of [0,Math.PI/2]){
      const strip=mesh(path,plane,trail,0,0,0,.054,1,1)
      strip.rotation.order='ZXY'
      strip.rotation.set(Math.PI/2,0,roll)
    }
  }
  // Contact streaks sit on the confirmed victim, grit sits on the actual ground.
  for(let i=0;i<7;i++){
    mesh(contactFx,splinter,i%2?edge:bright,0,0,0,.024,.12,.021)
    mesh(chips,splinter,dust,0,0,0,.034,.041,.022)
  }
  // Keep the effect origin on the confirmed tile. Emit on the approach side
  // of the surface so a chest plate cannot completely occlude the sparks.
  const victim=actors.find(v=>v.id===e.targetId)
  const surface=Math.min(1.24,.43+.19*Math.max(0,(victim?.gridFootprint??1)-1))
  const flash=mesh(contactFx,splinter,bright,0,0,0,1,1,1)
  const fx={physical:true,obj,age:0,castId:e.castId,sourceId:e.actorId,targetId:e.targetId,
    contact,release,life:contact+(e.castId!=null?1.25:.19),target:Object.freeze(target),
    contactPoint:target.clone(),impact:null,hitAt:Infinity,settled:false,
    dispose(){for(const m of paints)m.dispose()},
    step(t){
      const age=t*fx.life
      // Ordinary shots follow a living target until the realm settles them.
      // Area warnings never enter this module. Misses stay on the launch mark.
      const pending=!melee&&!e.preview&&!fx.settled&&e.castId!=null
      if(!melee){
        const live=pending?(view.game?.hero&&view.game.hero.id===e.targetId?view.game.hero:
          view.game?.rivals?.find(v=>v.id===e.targetId)??actors.find(v=>v.id===e.targetId)):null
        const end=fx.impact??(valid(live)?live:target)
        range=Math.hypot(end.x-origin.x,end.z-origin.z)
        lift=(end===target?target.y:floor(end))-origin.y
        line.rotation.y=Math.atan2(end.x-origin.x,end.z-origin.z)
        arc=Math.min(bolt?.34:1.64,range*(bolt?.026:.069))
      }
      const u=Math.min(pending?.975:1,unit((age-release)/(contact-release)))
      const q=smooth(u),after=age-contact
      const p=unit((age-fx.hitAt)/.31)
      const visible=age>=release&&(pending||after<(melee?.095:0))
      flightModel.visible=visible
      path.visible=visible&&!melee
      if(visible){
        if(melee&&!thrust){
          const fade=unit(1-after/.095)
          const size=reach*(.64+.36*q)
          flightModel.position.y=height+lift*q-.164*q
          flightModel.rotation.order='ZXY'
          flightModel.rotation.set(heavy?.28:.09,-1.23+q*1.34+.46*(1-fade),heavy?-.56:.34)
          flightModel.scale.set(size,1,size)
          trail.opacity=.57*fade*smooth(u*4)
          bright.opacity=edge.opacity=fade*smooth(u*4)
        }else{
          const d=melee?reach*(.32+.68*q):range*u
          const y=height+lift*u+4*arc*u*(1-u)
          flightModel.position.set(0,y,d)
          flightModel.rotation.x=-Math.atan2(lift+4*arc*(1-2*u),Math.max(.1,range))
          if(!melee){
            if(payload)flightModel.rotation.z=age*(payload[0]==='slag'?9:4)
            path.position.copy(flightModel.position)
            path.rotation.x=flightModel.rotation.x
            path.scale.z=Math.min(d,payload?.[0]==='silk'?.72:bolt?.84:1.38)
            path.position.z-=Math.cos(path.rotation.x)*path.scale.z*.5
            path.position.y+=Math.sin(path.rotation.x)*path.scale.z*.5
          }
        }
      }
      const confirmed=!!fx.impact&&age>=fx.hitAt
      contactFx.visible=confirmed
      chips.visible=confirmed||!!fx.miss&&age>=fx.hitAt
      if(!chips.visible)return
      chips.position.copy(fx.contactPoint)
      contactFx.position.copy(fx.contactPoint)
      contactFx.position.y+=.89
      const toward=line.rotation.y,dx=Math.sin(toward),dz=Math.cos(toward)
      flash.position.set(-surface*dx,.13,-surface*dz)
      flash.scale.setScalar(.21*(1-unit(p*2.4)))
      dust.opacity=(confirmed?.83:.46)*(1-p)
      for(let i=0;i<7;i++){
        const angle=i*2.399+yaw,x=Math.cos(angle),z=Math.sin(angle)
        const r=(.29+.059*i)*Math.sqrt(p)
        const chip=chips.children[i],spark=contactFx.children[i]
        chip.position.set(x*r,.026+(.13+.038*(i%3))*4*p*(1-p),z*r)
        chip.rotation.set(i+p*4,angle,p*7)
        chip.scale.setScalar((1-p)*(.036+i*.004))
        const spoke=i*2*Math.PI/7+.23
        const side=Math.cos(spoke),rise=Math.sin(spoke)
        ray.set(side*dz-.49*dx,rise,-side*dx-.49*dz).normalize()
        spark.position.copy(ray).multiplyScalar((.45+.072*i)*Math.sqrt(p)+.088)
        spark.position.x-=surface*dx
        spark.position.z-=surface*dz
        spark.position.y+=.13-.31*p*p
        spark.quaternion.setFromUnitVectors(up,ray)
        spark.scale.set(.049*(1-p),(.19+.038*(i%4))*(1-p),.05*(1-p))
      }
      if(confirmed)bright.opacity=edge.opacity=1-p
    }}
  view.scene.add(obj)
  view.effects.push(fx)
  return true
}

