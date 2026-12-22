import {ledgerSite} from './sites.js'
import {arcade,masonry} from './arcade.js'
import {aisles} from './aisles.js'
import {galleries} from './galleries.js'
import {furnish,accents} from './flanks.js'
import {west} from './inner-west.js'
import {east} from './inner-east.js'
import {vaultHeight} from './height.js'
import * as T from 'three'
import {DUNGEONS} from '../dungeons.js'
import {vaultRooms,vaultRails} from './layout.js'
import {survey} from './survey.js'
import {ledgerFloor} from './ledger-floor.js'
import {chambers} from './chambers.js'

const stone=[0x73796a,0x858778,0x696f61,0x7d8471,0x686f63,0x626960]
const bronze=0xa08150,brass=0xc9aa69,ash=0x424b43,pale=0xaba88e,patina=0x496d62
export function blackLedger(root){
  const d=DUNGEONS[7],plan=survey(d.tiles)
  ledgerFloor(root,plan)
  chambers(root,T,vaultRooms)
  const shapes={
    ...masonry(T),
    block:new T.BoxGeometry(),pillar:new T.CylinderGeometry(.47,.5,1,10),
    gem:new T.OctahedronGeometry(.5),chip:new T.DodecahedronGeometry(.5,0),
    hoop:new T.TorusGeometry(.5,.045,6,24)
  }
  const matte=new T.MeshStandardMaterial({roughness:.91,flatShading:true})
  const glow=new T.MeshBasicMaterial(),obj=new T.Object3D(),color=new T.Color()
  let seed=30211
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const rock=()=>stone[Math.floor(random()*stone.length)]
  const cuts=[],lights=[],fixtures=[]
  let batches=new Map()
  function put(shape,c,x,y,z,w,h,b,yaw=0,roll=0,lit=false){
    const key=shape+(lit?'lit':'')
    if(!batches.has(key))batches.set(key,{shape,lit,items:[]})
    obj.position.set(x,y,z);obj.rotation.set(0,yaw,roll,'YXZ');obj.scale.set(w,h,b);obj.updateMatrix()
    batches.get(key).items.push([obj.matrix.clone(),c])
  }
  function flush(){
    const group=new T.Group();root.add(group)
    for(const {shape,lit,items} of batches.values()){
      const mesh=new T.InstancedMesh(shapes[shape],lit?glow:matte,items.length)
      items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color.setHex(c))})
      mesh.receiveShadow=!lit
      group.add(mesh)
    }
    batches.clear()
    return group
  }
  // The base stays on the floor so the occupied tile remains readable.
  // Only the upper structure of a foreground fixture may lift out of view.
  function silhouette(x,z,w,d,h,name){
    const shared=batches
    batches=new Map()
    return ()=>{
      const group=flush()
      batches=shared
      group.name=name
      const y=vaultHeight(x,z)
      fixtures.push({group,x,z,box:new T.Box3(
        new T.Vector3(x-w/2-1.08,y+.13,z-d/2-1.08),
        new T.Vector3(x+w/2+1.08,y+h+1,z+d/2+1.08))})
    }
  }
  arcade(T,plan,put,flush,lights,cuts,random,rock)
  aisles(put,lights,flush,silhouette)
  galleries(put,lights,flush)
  furnish(put,flush)
  west(put,lights,silhouette);east(put,lights);flush()
  for(const rail of vaultRails){
    for(let i=-5;i<=5;i+=2){
      put('pillar',pale,rail.x+i,.34,rail.z,.55,.68,.55)
      put('pillar',bronze,rail.x+i,.72,rail.z,.64,.15,.64)
    }
    put('block',patina,rail.x,.6,rail.z,10,.24,.43)
    put('block',brass,rail.x,.755,rail.z,10,.09,.46)
    put('hoop',0x74e3ff,rail.x,.045,rail.z+2.4,2.7,2.7,2.7,0,0,true)
    batches.get('hooplit').items.at(-1)[0].multiply(new T.Matrix4().makeRotationX(Math.PI/2))
  }
  // The two matching bronze winches and the golden reliquary are real interaction targets.
  for(const g of d.gates.filter(g=>g.kind==='objective')){
    if(g.site){ledgerSite(put,g);continue}
    const {x,z}=g
    const rope=g.requiredAgility===60,cache=g.name==='Ledger cache'
    const tint=rope?0x9cffe2:cache?0xffcf65:0x77eaff
    for(let i=0;i<3;i++)put('pillar',[ash,brass,patina][i],x,.1+i*.17,z,3.46-i*.32,.2,3.46-i*.32)
    if(rope){
      for(const s of [-1,1]){
        put('block',0x714832,x+s,1.33,z,.32,2.17,.36)
        put('block',brass,x+s,2.4,z,.48,.22,.48)
        put('hoop',bronze,x+s*.76,1.67,z,1.42,1.42,1.42,Math.PI/2)
      }
      for(let i=-6;i<=6;i++)put('pillar',i%2?0xc39758:0x936738,x+i*.12,1.67,z,.86,.128,.86,0,Math.PI/2)
      put('block',0xd8b67a,x,1.15,z+.43,.11,1.25,.11)
    }else if(cache){
      put('block',0x422b24,x,1.15,z,2.66,1.38,1.53)
      for(let i=-3;i<=3;i++)put('block',i%2?0x8f5937:0x714632,x,1.85+.56*Math.cos(i*.43),z+.7*Math.sin(i*.43),.32,.25,2.68,Math.PI/2,i*.43)
      for(const s of [-1,0,1])put('block',brass,x+s*1.11,1.22,z,.17,1.48,1.65)
    }else{
      put('pillar',pale,x,1,z,1.54,1.24,1.54)
      put('pillar',bronze,x,1.62,z,1.96,.24,1.96)
      put('hoop',brass,x,2.51,z,1.49,1.49,1.49)
    }
    put('gem',tint,x,rope?2.82:cache?2.96:2.53,z,.75,1.14,.75,0,0,true)
    lights.push([x,3,z,tint])
  }
  flush()
  // Use the surveyed masonry, independent of camera cutaways. Recompute
  // only when a pool changes sockets, never during the flame animation.
  function lightRadius(x,z){
    let r=15
    for(const {vertical,start,end,cross} of plan.edges){
      const u=vertical?z:x,v=vertical?x:z
      if(Math.abs(v-cross)>=r)continue
      r=Math.min(r,Math.hypot(v-cross,Math.max(0,start-u,u-end)))
    }
    return Math.max(.01,r)
  }
  const pools=Array.from({length:8},()=>{const l=new T.PointLight(0xffda82,48,15,2);root.add(l);return l})
  let lx=0,lz=0,lastTime
  const frustum=new T.Frustum(),vp=new T.Matrix4()
  for(const c of cuts){
    const rx=c.vertical?6:c.len/2+4,rz=c.vertical?c.len/2+4:6
    c.bounds=new T.Box3(new T.Vector3(c.x-rx,-19,c.z-rz),new T.Vector3(c.x+rx,18,c.z+rz))
    c.base=vaultHeight(c.x,c.z)
    const offset=c.portal?0:c.sign*1.05
    const x=c.x+(c.vertical?offset:0),z=c.z+(c.vertical?0:offset)
    const w=c.vertical?2.85:c.len/2+1.22,d=c.vertical?c.len/2+1.22:2.85
    c.solid=new T.Box3(new T.Vector3(x-w,c.base-1,z-d),new T.Vector3(x+w,c.base+c.height+1.35,z+d))
  }
  for(const p of lights)p[1]+=vaultHeight(p[0],p[2])
  const ray=new T.Ray(),hit=new T.Vector3(),aim=new T.Vector3()
  // Test the entire camera segment, not only the wall's front plane. The eye
  // can be inside a parapet or behind a second, oppositely facing arcade.
  let length2
  const crosses=box=>box.containsPoint(ray.origin)||
    (ray.intersectBox(box,hit)!==null&&hit.distanceToSquared(ray.origin)<length2)
  return (camera,h,time)=>{
    const eye=camera.position,base=(h.shortcutY??vaultHeight(h.x,h.z))+1.5
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    aim.set(h.x,base-.88,h.z)
    ray.origin.copy(eye)
    ray.direction.subVectors(aim,eye).normalize()
    length2=eye.distanceToSquared(aim)
    for(const {group,box} of fixtures)group.visible=frustum.intersectsBox(box)&&!crosses(box)
    for(const {group,x,z,vertical,sign,cross,mid,len,height,portal,bounds,solid,base:wallBase} of cuts){
      const dx=x-h.x,dz=z-h.z
      if(dx*dx+dz*dz>315*315||!frustum.intersectsBox(bounds)){group.visible=false;continue}
      const a=vertical?h.x:h.z,b=vertical?eye.x:eye.z
      const t=(cross-a)/(b-a||1e-6)
      const along=vertical?h.z+(eye.z-h.z)*t:h.x+(eye.x-h.x)*t
      group.visible=!crosses(solid)&&!((portal||sign*(b-cross)>0)&&t>=0&&t<=1&&Math.abs(along-mid)<len/2+2.6&&base+(eye.y-base)*t<wallBase+height+1.3)
    }
    const travel=Math.abs(h.x-lx)+Math.abs(h.z-lz)
    const snap=lastTime===undefined||travel>30
    const step=Math.min(1,Math.max(0,time-(lastTime??time))*6)
    lastTime=time
    if(snap||travel>2){
      lx=h.x;lz=h.z
      const dist=p=>(lx-p[0])**2+(lz-p[2])**2
      lights.sort((a,b)=>dist(a)-dist(b))
      const found=accents.find(([x,z])=>Math.hypot(lx-x,lz-z)<33)
      // Preserve the flicker phase of each retained lamp when distances reorder.
      const wanted=lights.slice(0,found?4:8).map(([x,y,z,color])=>({x,y,z,color,gain:1}))
      if(found)for(const [dx,y,dz,color,gain] of found.slice(2,6)){
        const x=found[0]+dx,z=found[1]+dz
        wanted.push({x,y:vaultHeight(x,z)+y,z,color:color??0xffa23a,gain:gain??1})
      }
      const free=[]
      for(const l of pools){
        const i=wanted.findIndex(p=>p.x===l.position.x&&p.y===l.position.y&&p.z===l.position.z)
        if(i<0)free.push(l)
        else l.userData.target=wanted.splice(i,1)[0]
      }
      free.forEach((l,i)=>l.userData.target=wanted[i])
    }
    pools.forEach((l,i)=>{
      const state=l.userData,{x,y,z,color,gain}=state.target
      // Fade out at the old fixture before moving the same light to its new socket.
      if(x!==l.position.x||y!==l.position.y||z!==l.position.z){
        state.level=snap?0:Math.max(0,state.level-step)
        if(!state.level){
          l.position.set(x,y,z)
          l.distance=lightRadius(x,z)
        }
      }else state.level=Math.min(1,(state.level??0)+step)
      if(snap)state.level=1
      if(l.position.x===x&&l.position.y===y&&l.position.z===z){
        l.color.setHex(color)
        state.gain=gain
      }
      l.intensity=state.level*state.gain*(76+Math.sin(time*5+i*7)*6+Math.sin(time*12+i)*3)
    })
  }
}
