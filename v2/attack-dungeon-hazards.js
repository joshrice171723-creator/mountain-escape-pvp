import * as T from 'three'
import {dungeonAt} from './dungeons.js'
import {isMineX} from './mines.js'
import {elevation} from './passes.js'

// The existing warning discs own the footprint. This layer adds moving facets,
// never another ground decal. Named Dragonfire and tail attacks stay in boss-art.
const states=new WeakMap()
const kinds=new Set(['pool','pulse','swing','bolt','dash','double','strip','fan','trap'])
const capacity=512
const palette=[0xff9b43,0xffc35b,0xbb96ff,0xff825a,0xffb254,0x79edff,0x60dccc,0xffd274,0xff623b]
const pin=new T.OctahedronGeometry(1)
const matrix=new T.Matrix4(),tint=new T.Color(),up=new T.Vector3(0,1,0)
const direction=new T.Vector3(),rotation=new T.Quaternion(),size=new T.Vector3(),position=new T.Vector3()
function create(scene){
  const mesh=new T.InstancedMesh(pin,new T.MeshBasicMaterial({transparent:true,opacity:.93,depthWrite:false}),capacity)
  mesh.name='Dungeon warning facets'
  mesh.frustumCulled=false
  mesh.renderOrder=9
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0
  scene.add(mesh)
  return {mesh,active:new Map(),bursts:[]}
}
function shard(mesh,x,y,z,dx,dy,dz,r,length,color){
  if(mesh.count>=capacity||r<.001)return
  rotation.setFromUnitVectors(up,direction.set(dx,dy,dz).normalize())
  matrix.compose(position.set(x,y,z),rotation,size.set(r,length,r))
  mesh.setMatrixAt(mesh.count,matrix)
  mesh.setColorAt(mesh.count++,tint.setHex(color))
}
function targets(cells){
  // Sample actual cells, including both ends of long strips. Never interpolate
  // a new target through cover or choose a position from the player's pose.
  const n=Math.min(15,cells.length)
  return Array.from({length:n},(_,i)=>{
    const {x,z,r}=cells[Math.round(i*(cells.length-1)/Math.max(1,n-1))]
    return {x,z,r,y:elevation(x,z)+.18}
  })
}
function approach(mesh,s,time){
  const left=Math.max(0,s.remaining-(time-s.changed))
  const p=1-Math.min(1,left/s.duration),f=1-Math.min(1,left/.53)
  const rise=s.kind==='trap'||s.kind==='pool'||s.kind==='pulse'
  for(const [i,c] of s.points.entries()){
    const angle=i*2.4+time*2.1
    const count=s.points.length===1?5:1
    for(let j=0;j<count;j++){
      const a=angle+j*6.283185/count,dx=Math.cos(a),dz=Math.sin(a)
      const spread=(rise?.82:.29)*Math.min(c.r,2.2)*(1-f)
      const x=rise?c.x:s.x+(c.x-s.x)*f
      const z=rise?c.z:s.z+(c.z-s.z)*f
      const y=rise?c.y+.28+p*.46+f*(1-f)*3-.66*f:s.y+(c.y-s.y)*f+3*f*(1-f)
      shard(mesh,x+dx*spread,y,z+dz*spread,rise?dx*.4:c.x-s.x,rise?1:3-6*f,c.z-z+dz*spread,
        .051+.055*p,.15+.24*p,j===0&&f>.58?0xfff6ca:s.color)
    }
  }
}
function fracture(mesh,b,time){
  const t=(time-b.at)/.38
  if(t>=1)return false
  for(const [i,c] of b.points.entries()){
    const hit=b.hit===c,n=hit?11:b.points.length===1?7:3
    for(let j=0;j<n;j++){
      const angle=i*2.4+j*6.283185/n,dx=Math.cos(angle),dz=Math.sin(angle)
      const d=Math.min(c.r,1.45)*(.09+.83*t)
      const h=(hit?1.25:.29)*(1+.27*Math.sin(j*7))
      shard(mesh,c.x+dx*d,c.y+4*h*t*(1-t),c.z+dz*d,dx,h*(2-4*t),dz,
        (hit?.105:.06)*(1-t),(hit?.31:.21)*(1-t),hit?(j%2?0xfff5bb:0xff5c25):b.color)
    }
  }
  return true
}
function confirm(b,events){
  for(const e of events||[]){
    if(e.type!=='damage'||e.sourceId!==b.id||!(e.amount>0))continue
    const cell=b.cells.find(c=>Math.hypot(e.x-c.x,e.z-c.z)<=c.r+.001)
    if(!cell)continue
    b.hit=b.points.find(c=>c.x===cell.x&&c.z===cell.z)
    if(!b.hit){
      b.hit=targets([cell])[0]
      b.points.push(b.hit)
    }
    break
  }
}
export function dungeonHazards(view,frame,time,dt){
  const hero=view.game.hero,dungeon=dungeonAt(hero.x)
  let state=states.get(view.scene)
  const mine=isMineX(hero.x)
  if(!dungeon&&!mine){
    if(state){state.active.clear();state.bursts.length=0;state.mesh.visible=false}
    return
  }
  if(!state){
    if(!frame.warnings.some(a=>kinds.has(a.warning?.kind)))return
    state=create(view.scene)
    states.set(view.scene,state)
  }
  const {mesh,active,bursts}=state
  mesh.count=0
  function resolve(s){
    const a=s.actor
    if(s.remaining>.601||a.hp<=0||a.interrupted)return
    if((mine||s.kind==='dash')&&(a.stun>0||a.root>0||a.silence>0))return
    const b={...s,at:time,points:s.points.slice()}
    confirm(b,frame.events)
    bursts.push(b)
  }
  for(const s of active.values())s.seen=false
  for(const actor of frame.warnings){
    const w=actor.warning
    if(!kinds.has(w?.kind)||!w.circles?.length||actor.hp<=0)continue
    if(mine?(!isMineX(actor.x)||!['fan','strip'].includes(w.kind)):dungeonAt(actor.x)!==dungeon)continue
    let s=active.get(actor.id)
    if(!s||s.kind!==w.kind||w.remaining>s.remaining+.001){
      if(s)resolve(s)
      s={id:actor.id,kind:w.kind,color:palette[dungeon?.index]??0xffae57,duration:w.duration}
      active.set(actor.id,s)
    }
    if(s.remaining!==w.remaining||s.cells!==w.circles){
      if(s.remaining!==w.remaining)s.changed=time
      s.remaining=w.remaining
      s.cells=w.circles
      s.points=targets(w.circles)
    }
    s.actor=actor
    s.seen=true
    s.x=actor.x;s.z=actor.z;s.y=elevation(s.x,s.z)+1.54
    if(w.remaining>0)approach(mesh,s,time)
    else if(!s.landed||w.kind==='dash'&&(s.lastX!==s.x||s.lastZ!==s.z)){
      if(w.kind==='dash'){
        const step=s.cells.find(c=>Math.hypot(c.x-s.x,c.z-s.z)<.75)
        if(step)resolve({...s,points:targets([step]),cells:[step]})
      }else resolve(s)
      s.landed=true;s.lastX=s.x;s.lastZ=s.z
    }
  }
  for(const [id,s] of active)if(!s.seen){
    if((mine?isMineX(s.x):dungeonAt(s.x)===dungeon)&&Math.abs(hero.z-s.z)<180){
      const actor=view.game.rivals?.find(a=>a.id===id)??s.actor
      if(s.kind==='dash'){
        const step=s.cells.find(c=>Math.hypot(c.x-actor.x,c.z-actor.z)<.75)
        if(step&&(actor.x!==s.lastX||actor.z!==s.lastZ))resolve({...s,actor,points:targets([step]),cells:[step]})
      }else if(!s.landed)resolve({...s,actor})
    }
    active.delete(id)
  }
  let n=0
  for(const b of bursts){
    if(!b.hit&&time-b.at<.18)confirm(b,frame.events)
    if(fracture(mesh,b,time))bursts[n++]=b
  }
  bursts.length=n
  mesh.visible=mesh.count>0
  if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
}
