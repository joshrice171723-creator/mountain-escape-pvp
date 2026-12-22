import * as T from 'three'
import {elevation} from './passes.js'

const up=new T.Vector3(0,1,0)
const clamp=t=>Math.max(0,Math.min(1,t))
function material(color,opacity=1){
  return new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide})
}
function mesh(parent,shape,paint){
  const item=new T.Mesh(shape,paint)
  parent.add(item)
  return item
}
function circle(parent,inner,outer,paint){
  const ring=mesh(parent,new T.RingGeometry(inner,outer,40),paint)
  ring.rotation.x=-Math.PI/2
  return ring
}
function prepare(view){
  const group=view.salvo=new T.Group()
  view.scene.add(group)
  const ice=material(0x65dcff),white=material(0xf5ffff)
  const red=material(0xff2535),fill=material(0xe81429,.2)
  const crystal=new T.OctahedronGeometry(1)
  const charge=mesh(group,crystal,white)
  const halo=circle(group,.86,1,ice)
  const burst=material(0x86ebff),flash=material(0xeaffff)
  const lanes=Array.from({length:3},()=>{
    const target=new T.Group(),bolt=new T.Group(),impact=new T.Group()
    group.add(target,bolt,impact)
    circle(target,.01,.89,fill)
    circle(target,.9,1,red)
    const clock=circle(target,.86,.9,white)
    clock.position.y=.014
    mesh(bolt,crystal,ice).scale.set(.24,1.24,.24)
    const point=mesh(bolt,crystal,white)
    point.scale.set(.14,.59,.14)
    point.position.y=.79
    const tail=mesh(bolt,new T.ConeGeometry(.13,2.6,5),material(0x45b8ff,.55))
    tail.rotation.z=Math.PI
    tail.position.y=-1.68
    const wave=circle(impact,.86,1,flash)
    const shards=[]
    for(let i=0;i<6;i++){
      const shard=mesh(impact,crystal,i%2?flash:burst)
      const a=i*Math.PI/3
      shard.rotation.order='YXZ'
      shard.rotation.y=a
      shards.push({shard,x:Math.sin(a),z:Math.cos(a)})
    }
    return {target,bolt,clock,impact,wave,shards}
  })
  return {group,charge,halo,lanes,fill,burst,flash,direction:new T.Vector3(),ended:null}
}

// The realm clears iceShot on both a dodge and a hit. Retain the last
// marked ground points for the fracture, never the runner's new position.
export function showVolley(view,shot,time){
  if(!shot&&!view.iceArt)return
  const art=view.iceArt??=prepare(view)
  const {group,charge,halo,lanes,fill,direction}=art
  if(!shot){
    if(!group.visible)return
    if(art.ended===null){
      art.ended=time
      // An early disappearance means the battery stopped tracking.
      if(art.left>.32+time-art.seen){group.visible=false;return}
      charge.visible=halo.visible=false
      for(const {target,bolt,impact} of lanes){
        impact.visible=target.visible
        impact.position.copy(target.position)
        target.visible=bolt.visible=false
      }
    }
    const f=clamp((time-art.ended)/.42)
    if(f===1){group.visible=false;return}
    art.flash.opacity=(1-f)**2
    art.burst.opacity=1-f
    for(const {impact,wave,shards} of lanes){
      if(!impact.visible)continue
      wave.scale.setScalar(art.radius*(.16+.84*Math.sqrt(f)))
      for(const [i,{shard,x,z}] of shards.entries()){
        const distance=art.radius*(.06+f*(i%2?.74:.94))
        shard.position.set(x*distance,.28+f*(1-f)*(i%2?4:6),z*distance)
        shard.rotation.x=.26+f*2
        shard.scale.set(.13,.43+.12*(i%3),.13).multiplyScalar(1-f)
      }
    }
    return
  }
  group.visible=true
  art.radius=shot.radius
  if(art.ended!==null||art.left!==shot.left)art.seen=time
  art.ended=null
  art.left=shot.left
  // Interpolate between snapshots without predicting damage or clearing warnings.
  const t=clamp(1-(shot.left-Math.min(.16,time-art.seen))/shot.duration)
  const p=clamp((t-.3)/.7)
  const [u,v,w]=shot.from
  charge.visible=halo.visible=t<.3
  charge.position.set(u,v,w)
  charge.scale.setScalar(.12+1.75*t)
  halo.position.copy(charge.position)
  halo.scale.setScalar(1.55-3.9*t)
  fill.opacity=.18+.14*t+.055*Math.sin(time*14)
  for(const [i,{target,bolt,clock,impact}] of lanes.entries()){
    impact.visible=false
    target.visible=!!shot.marks[i]
    bolt.visible=target.visible&&t>=.3
    if(!target.visible)continue
    const [x,z]=shot.marks[i],y=elevation(x,z)+.12
    target.position.set(x,y,z)
    target.scale.setScalar(shot.radius)
    clock.scale.setScalar(1-.94*t)
    if(!bolt.visible)continue
    bolt.position.set(u+(x-u)*p,v+(y-v)*p+15*p*(1-p),w+(z-w)*p)
    bolt.quaternion.setFromUnitVectors(up,direction.set(x-u,y-v+15-30*p,z-w).normalize())
  }
}
