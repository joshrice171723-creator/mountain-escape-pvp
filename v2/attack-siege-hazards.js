import * as T from 'three'
import {elevation} from './passes.js'

// regularStrike owns the projectile. Pierced targets share the original cast ID,
// but arrive independently and may each miss, block or take damage.
const casts=new WeakMap()
const collar=new T.RingGeometry(.82,1,24)
const splinter=new T.OctahedronGeometry(1)
const floor=e=>e.galleryY??e.shortcutY??e.towerY??elevation(e.x,e.z,!!e.upper)

function pressure(view,e,shot,release){
  const miss=e.outcome==='miss',hit=e.amount>0
  const obj=new T.Group()
  obj.position.set(e.x,floor(e)+(release?1.2:miss?.12:1),e.z)
  obj.rotation.y=Math.atan2(shot.dx,shot.dz)
  const paint=new T.MeshBasicMaterial({
    color:release?shot.color:miss?0xb6a58b:hit?0xffce72:0xb3ddff,
    transparent:true,depthWrite:false,side:T.DoubleSide
  })
  const ring=new T.Mesh(collar,paint)
  ring.visible=!miss
  obj.add(ring)
  const count=release?4:miss?3:hit?8:5
  for(let i=0;i<count;i++)obj.add(new T.Mesh(splinter,paint))
  view.scene.add(obj)
  view.effects.push({obj,age:0,life:release?.21:miss?.26:.34,dispose:()=>paint.dispose(),step(t){
    const spread=1-(1-t)**2
    paint.opacity=.95*(1-t*t)
    ring.scale.setScalar(.08+spread*(release?.36:.57))
    ring.position.z=release?.46+spread*.49:hit?spread*.36:-spread*.18
    for(let i=0;i<count;i++){
      const chip=obj.children[i+1],angle=i*2.4
      const r=(.16+.09*(i%4))*spread
      const forward=release?.52+spread*.67:miss?.58*t:(hit?1:-1)*(.38+.14*(i%3))*spread
      chip.position.set(Math.sin(angle)*r,(miss?.68*t*(1-t):Math.cos(angle)*r-.22*t*t),forward)
      chip.rotation.set(-Math.cos(angle)*.54,Math.sin(angle)*.54,angle)
      chip.scale.set(.026,.026,(miss?.09:.24)*(1-t))
    }
  }})
}

export function siegeHazards(view,frame,time,dt){
  let active=casts.get(view)
  if(active)for(const [id,shot] of active)if((shot.ttl-=dt)<=0)active.delete(id)
  for(const e of frame.events){
    if(e.castId==null||!Number.isFinite(e.x+e.z))continue
    if(e.type==='attack'&&e.special?.kind==='heavyCrossbow'){
      if(!Number.isFinite(e.targetX+e.targetZ)||!frame.actors.some(a=>a.id===e.actorId))continue
      if(!active)casts.set(view,active=new Map())
      const shot={source:e.actorId,dx:e.targetX-e.x,dz:e.targetZ-e.z,color:e.special.color??0xffc664,
        ttl:(e.flight||0)+6,contacts:new Set()}
      active.set(e.castId,shot)
      pressure(view,e,shot,true)
    }else if(e.type==='damage'){
      const shot=active?.get(e.castId)
      if(!shot||shot.source!==e.sourceId||shot.contacts.has(e.actorId))continue
      if(!frame.actors.some(a=>a.id===e.actorId))continue
      shot.contacts.add(e.actorId)
      pressure(view,e,shot,false)
      if(shot.contacts.size===3)active.delete(e.castId)
    }
  }
}
