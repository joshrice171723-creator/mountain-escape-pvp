import * as T from 'three'
import {elevation} from './passes.js'
import {dungeonHazards} from './attack-dungeon-hazards.js'
import {fieldHazards} from './attack-field-hazards.js'
import {siegeHazards} from './attack-siege-hazards.js'

const pools=new WeakMap()
const stone=new T.DodecahedronGeometry(1,0)
const chip=new T.OctahedronGeometry(1,0)
const tooth=new T.ConeGeometry(.16,.48,4)
const rockMat=new T.MeshLambertMaterial({color:0x95745a,flatShading:true})
const shale=new T.MeshLambertMaterial({color:0x584637,flatShading:true})
const amber=new T.MeshBasicMaterial({color:0xffb442})
const flash=new T.MeshBasicMaterial({color:0xffedba})
function part(parent,geo,mat){
  const o=new T.Mesh(geo,mat)
  parent.add(o)
  return o
}
function release(scene){
  const group=new T.Group()
  group.name='Downhill rock release'
  scene.add(group)
  const rock=part(group,stone,rockMat)
  const ridge=part(rock,chip,shale)
  ridge.position.set(.33,.24,.12)
  ridge.scale.set(.85,.88,.82)
  return {group,rock,arrows:Array.from({length:4},()=>part(group,tooth,amber))}
}
function burst(scene){
  const group=new T.Group()
  group.name='Rock contact'
  scene.add(group)
  return {group,pieces:Array.from({length:9},(_,i)=>part(group,chip,i%3?shale:flash))}
}
function downhill(view,time,events){
  const {hero,fieldTraps}=view.game
  let pool=pools.get(view.scene)
  if(!pool&&!fieldTraps?.length)return
  const contacts=events.filter(e=>e.type==='damage'&&e.style==='trap'&&e.amount>0&&
    Number.isFinite(e.x+e.z)&&Math.hypot(hero.x-e.x,hero.z-e.z)<65)
  if(!pool)pools.set(view.scene,pool={lanes:new Map(),free:[],bursts:[]})
  for(const lane of pool.lanes.values())lane.active=false
  for(const t of fieldTraps??[]){
    if(t.type!=='rock'||t.state!=='warning'||!(t.remaining>0)||
      !Number.isFinite(t.downhillX+t.downhillZ+t.x+t.z)||Math.hypot(hero.x-t.x,hero.z-t.z)>65)continue
    let lane=pool.lanes.get(t.id)
    if(!lane){
      lane=pool.free.pop()??release(view.scene)
      lane.remaining=null
      pool.lanes.set(t.id,lane)
    }
    lane.active=lane.group.visible=true
    lane.removed=null
    lane.trap=t
    if(lane.remaining!==t.remaining){
      lane.remaining=t.remaining
      lane.sync=time
    }
    const left=Math.max(0,t.remaining-Math.min(.6,time-lane.sync))
    const dx=t.downhillX-t.x,dz=t.downhillZ-t.z
    const place=(mesh,f,lift)=>{
      const x=t.x+dx*f,z=t.z+dz*f
      mesh.position.set(x,elevation(x,z)+lift,z)
    }
    // The amber teeth point along the surveyed slope. The boulder accelerates
    // over the final tick and never steers towards a moving player.
    const f=Math.max(0,1-left/.6)**2
    place(lane.rock,f,.51+.09*Math.abs(Math.sin(f*10)))
    lane.rock.rotation.set(f*dz*2,.3+.03*Math.sin(time*29),-f*dx*2)
    lane.rock.scale.set(.57,.51,.6)
    lane.arrows.forEach((arrow,i)=>{
      const u=(i+1)/4
      place(arrow,u,.17)
      arrow.rotation.set(Math.PI/2,Math.atan2(dx,dz),0,'YXZ')
      arrow.visible=u>f
      arrow.material=left<.6||Math.floor((3-left)*5)%4===i?flash:amber
    })
  }
  for(const [id,lane] of pool.lanes)if(!lane.active){
    // A removed warning can be a cancellation. Only an actual damage event
    // near this lane warrants a contact burst. A dodge gets no hit marker.
    lane.group.visible=false
    lane.removed??=time
    const t=lane.trap
    const hit=lane.remaining<=.61&&time-lane.removed<=.18&&contacts.find(e=>{
      const dx=e.x-t.x,dz=e.z-t.z
      return Math.max(Math.abs(dx),Math.abs(dz))<=(t.radius??4)&&
        dx*(t.downhillX-t.x)+dz*(t.downhillZ-t.z)>0
    })
    // A Realm damage event may trail the snapshot that retired the warning.
    if(!hit&&lane.remaining<=.61&&time-lane.removed<.18)continue
    if(hit){
      const b=pool.bursts.find(o=>!o.group.visible)??burst(view.scene)
      if(!pool.bursts.includes(b))pool.bursts.push(b)
      b.group.visible=true
      b.group.position.set(hit.x,elevation(hit.x,hit.z)+.15,hit.z)
      b.start=time
      contacts.splice(contacts.indexOf(hit),1)
    }
    lane.trap=null
    pool.lanes.delete(id)
    pool.free.push(lane)
  }
  for(const b of pool.bursts)if(b.group.visible){
    const p=(time-b.start)/.36
    if(p>=1||p<0){b.group.visible=false;continue}
    b.pieces.forEach((o,i)=>{
      const a=i*2.4,r=p*(.7+.2*(i%4))
      o.position.set(r*Math.cos(a),p*(1-p)*(2+i%3),r*Math.sin(a))
      o.scale.setScalar((1-p)*(.09+.025*(i%3)))
      o.rotation.set(a+p*6,p*4,a)
    })
  }
}

export function updateAttackHazards(view,frame,time,dt,events=[]){
  const cues={...frame,events}
  dungeonHazards(view,cues,time,dt)
  fieldHazards(view,cues,time,dt)
  siegeHazards(view,cues,time,dt)
  downhill(view,time,events)
}

