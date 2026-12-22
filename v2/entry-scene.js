import {dressKeepEntrance} from './blackpine-entry.js'
import * as T from 'three'
import {batchStatic} from './ashen-hall/batch.js'
import {entryWalls} from './entry-walls.js'
import {entryProps} from './entry-props.js'
import {entryRelic} from './entry-relics.js'
import {orrery} from './entry-orrery.js'
import {entryDeck} from './entry-deck.js'
import {createDungeonFloor} from './dungeon-art.js'
import {DUNGEONS,dungeonFloor} from './dungeons.js'
const palettes=[
 [0x51496b,0xc0bfd4,0xd7a354,0x97ddff,0x242042],
 [0x674338,0xdca66b,0xcf7639,0xff8426,0x291f23],
 [0x505b45,0xc1c68b,0xac8746,0xb6f47a,0x203d36],
 [0x426060,0xc1d9bc,0xae6d39,0x62efed,0x203943],
 [0x535963,0xbbad96,0xc08641,0xffc267,0x27222d],
 [0x749bbd,0xe1f7ff,0x8cb5d9,0x6dfaff,0x162f51],
 [0x57466b,0xd6b7cd,0xc79665,0xea86ff,0x2a1c39],
 null,[0x51373a,0xbda08d,0xa45b36,0xff5127,0x221c25]]
export function createEntry(room){
 const [stone,trim,metal,glow,dark]=palettes[room.index],p={...room,stone,trim,metal,glow,dark}
 const root=new T.Group(),arch=new T.Group(),props=new T.Group(),parts=[]
 root.position.set(p.x,0,p.z)
 entryWalls(arch,T,p)
 const masonry=p.index===4?new T.Group():props
 if(masonry!==props){masonry.name='footings';arch.add(masonry)}
 entryProps(props,T,p,masonry);arch.add(props)
 const center=new T.Group();center.name='shrine';center.position.set(p.cx,0,p.cz)
 let animate
 if(!p.index){animate=orrery(center,T,p);root.add(center)}
 else{entryRelic(center,T,p);arch.add(center)}
 const below=entryDeck(root,p)
 const metalMat=new T.MeshStandardMaterial({color:metal,metalness:.42,roughness:.4})
 const lit=new T.MeshStandardMaterial({color:glow,emissive:glow,emissiveIntensity:1.15})
 const stoneMat=new T.MeshStandardMaterial({color:dark})
 function mesh(to,geo,m,x,y,z){const a=geo.isLight?geo:new T.Mesh(geo,m);a.position.set(x,y,z);to.add(a);return a}
 // Entry walls are at x=±25 and z=±27. Keep the light on the hall side
 // even when the camera cuts away a complete wall panel.
 function hallLight(x,y,z,color,power,radius){
   const reach=Math.min(radius,25-Math.abs(x),27-Math.abs(z))
   mesh(root,new T.PointLight(color,power,Math.max(.01,reach)),null,x,y,z)
 }
 function lamp(x,z){
   for(let [y,r,h,m] of [[.13,.8,.26,stoneMat],[.37,.62,.24,metalMat],[1.14,.38,1.4,stoneMat],[1.78,.54,.14,metalMat],[2,.64,.32,stoneMat],[2.2,.78,.12,metalMat]]){
     mesh(props,new T.CylinderGeometry(r,r*.94,h,8),m,x,y,z)}
   for(let k=0;k<6;k++){let a=k*Math.PI/3;mesh(props,new T.ConeGeometry(.14,.83,5),metalMat,x+.63*Math.cos(a),2.58,z+.63*Math.sin(a))}
   mesh(props,new T.OctahedronGeometry(.46),lit,x,2.81,z).scale.y=1.7
   hallLight(x,3.4,z,glow,40,11)
 }
 for(let xy of p.lamps)lamp(...xy)
 hallLight(p.cx+1,5,p.cz+3,glow,110,17)
 hallLight(p.cx-3,6,p.cz-4,p.index?trim:0xb989ff,125,17)
 for(let a of arch.children)batchStatic(a,root,parts)
 if(p.index===4)dressKeepEntrance(root,parts,p)
 if(animate){parts.push(center);center.userData.bounds=new T.Box3().setFromObject(center,true)}
 const eye=new T.Vector3(),aim=new T.Vector3(),ray=new T.Ray(),hit=new T.Vector3()
 const entrance=root.children.slice()
 let current
 return {root,room,update(cam,h,t,removed){
   const floor=dungeonFloor(h.x,h.z)??current?.floor??1
   if(current?.floor!==floor){
     current?.dispose()
     current=createDungeonFloor(DUNGEONS[p.index],floor,p,below.surface)
     current.root.position.set(-p.x,0,-p.z)
     root.add(current.root)
   }
   current.update(cam,h,t,removed)
   const nearby=floor===1&&Math.abs(h.x-p.x)<110&&Math.abs(h.z-p.z)<110
   for(const part of entrance)part.visible=nearby
   if(!nearby)return
   eye.copy(cam.position).sub(root.position);aim.set(h.x-p.x,1.3,h.z-p.z)
   ray.origin.copy(eye)
   ray.lookAt(aim)
   const distance=eye.distanceToSquared(aim)
   for(let a of parts){
     let b=a.userData.bounds
     const sight=ray.intersectBox(b,hit)
     const near=sight&&eye.distanceToSquared(sight)<distance
     a.visible=!(a.name==='east'&&eye.x>24&&aim.x<25||a.name==='west'&&eye.x< -24&&aim.x> -25||
        a.name==='north'&&eye.z< -26&&aim.z> -27||a.name==='south'&&eye.z>26||
        near&&['pillar','shrine'].includes(a.name))
   }
   below.update(t);animate?.(t)
 }}
}



