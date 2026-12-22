import * as T from 'three'
import {elevation} from './passes.js'

// One draw call for ore splinters, charging facets, flight trails and debris.
const fields=new WeakMap()
const tau=Math.PI*2
function createField(view){
  const mesh=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({toneMapped:false}),384)
  mesh.name='Mine strike fragments'
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0
  view.scene.add(mesh)
  const pose=new T.Object3D(),color=new T.Color()
  function shard(tint,x,y,z,r,h,spin,tilt){
    if(mesh.count>=mesh.instanceMatrix.count)return
    pose.position.set(x,y,z)
    pose.rotation.set(tilt,spin,0,'YXZ')
    pose.scale.set(r,h,r*.74)
    pose.updateMatrix()
    mesh.setMatrixAt(mesh.count,pose.matrix)
    mesh.setColorAt(mesh.count++,color.setHex(tint))
  }
  const field={mesh,shard,casts:new Map()}
  fields.set(view,field)
  return field
}

function windup(draw,c,p){
  const flight=Math.max(0,(p-.53)/.47)
  const spin=p*tau
  const x=c.sx+(c.x-c.sx)*flight,z=c.sz+(c.z-c.sz)*flight
  const y=c.sy+(c.y-c.sy)*flight+(c.bolt ? .38:1.44)*4*flight*(1-flight)
  const width=(c.bolt ? .105:.19)*(.52+.48*p)
  const pitch=Math.atan2(c.length,c.y-c.sy+(c.bolt?1.52:5.76)*(1-2*flight))
  draw(0xfff2c2,x,y,z,width,width*2.1,c.angle,pitch)
  // The crown closes around the projectile as it leaves the caster.
  for(let i=0;i<6;i++){
    const a=spin+i*tau/6,r=.36*(1-flight)+.055
    const tail=Math.min(flight,.028*(i+1))
    const f=flight-tail
    draw(i%2?c.tint:0xffdc91,x+r*Math.cos(a)-(c.x-c.sx)*tail,
      c.sy+(c.y-c.sy)*f+(c.bolt ? .38:1.44)*4*f*(1-f)+.07*Math.sin(a*2),
      z+r*Math.sin(a)-(c.z-c.sz)*tail,.041,.094+tail*.55,flight?c.angle:a,flight?pitch:.65)
  }
  // Four inward-facing chips bracket the exact destination within the floor tell.
  for(let i=0;i<4;i++){
    const a=i*tau/4+c.angle,r=c.radius*(.87-.48*flight)
    draw(c.tint,c.x+r*Math.sin(a),c.y,c.z+r*Math.cos(a),.042,.104,a,Math.PI/2)
  }
}

function shatter(draw,c,t){
  const fade=1-t
  // Only a confirmed strike in the marked area produces a high contact burst.
  const rise=c.hit?1.13:.39
  draw(0xffedbc,c.x,c.y,c.z,.19*fade*fade,rise*.42*fade*fade,c.angle,.12)
  for(let i=0;i<12;i++){
    const a=i*2.4+c.angle,d=(.12+t*(.64+.13*(i%4)))*c.radius
    const lift=4*t*fade*rise*(.44+.21*(i%3))
    draw(i%3===0?0xffe1a7:i%3===1?c.tint:0x966552,
      c.x+Math.sin(a)*d,c.y+lift,c.z+Math.cos(a)*d,.056*fade,.146*fade,a,t*5+i)
  }
}

export function fieldHazards(view,frame,time,dt){
  let field=fields.get(view)
  const g=view.game,h=g.hero
  for(const a of frame.eliteWarnings){
    const w=a.mineWarning
    if(!w||a.hp<=0||!(w.duration>0)||Math.hypot(h.x-a.x,h.z-a.z)>44)continue
    field??=createField(view)
    let c=field.casts.get(a.id)
    if(!c||c.due!==w.due||c.end!=null){
      const {fromX:sx,fromZ:sz,x,z,radius,due}=w
      const bolt=w.kind==='line'
      c={sx,sz,x,z,radius,due,bolt,sy:elevation(sx,sz)+1.04,y:elevation(x,z)+.17,
        angle:Math.atan2(x-sx,z-sz),length:Math.hypot(x-sx,z-sz),
        tint:bolt?0x79eaff:0xff8038,elapsed:0}
      field.casts.set(a.id,c)
    }
    c.actor=a
    c.active=true
    const elapsed=w.duration-w.remaining
    if(c.remaining!==w.remaining)c.elapsed=elapsed
    else c.elapsed+=dt
    c.remaining=w.remaining
    c.phase=Math.min(.996,Math.max(0,Math.min(c.elapsed,elapsed+.6)/w.duration))
  }
  if(!field)return
  const {mesh,casts,shard}=field
  mesh.count=0
  for(const [id,c] of casts){
    if(c.active){
      c.active=false
      windup(shard,c,c.phase)
      continue
    }
    if(c.end==null){
      const a=c.actor
      if(c.remaining>.601||a.hp<=0||a.root>0||a.stun>0||a.silence>0||
        (!g.online&&g.worldTick<c.due)||Math.hypot(h.x-c.x,h.z-c.z)>44){
        casts.delete(id)
        continue
      }
      c.end=time
    }
    if(!c.hit&&time-c.end<.2){
      c.hit=frame.events?.some(e=>e.type==='damage'&&e.sourceId===id&&e.amount>0&&
        Math.hypot(e.x-c.x,e.z-c.z)<=c.radius+.001)
    }
    const age=(time-c.end)/.38
    if(age>=1||age<0)casts.delete(id)
    else shatter(shard,c,age)
  }
  mesh.visible=mesh.count>0
  if(mesh.visible){
    mesh.instanceMatrix.needsUpdate=true
    mesh.instanceColor.needsUpdate=true
  }
}
