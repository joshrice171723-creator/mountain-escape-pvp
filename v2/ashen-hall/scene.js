import {liveSites} from './sites.js'
import {vaultHeight} from './height.js'
import {updateWarnings} from '../boss-art.js'
import {vaultOcclusion} from './occlusion.js'
import {age} from './age.js'
import * as T from 'three'
import {batchStatic} from './batch.js'
import {walls} from './walls.js'
import {dressing} from './dressing.js'
import {altar} from './altar.js'
import {pavement} from './pavement.js'
import {votives} from './light.js'
import {blackLedger} from './vault.js'
import {gradeVault} from './grade.js'
import {rigging} from './rigging.js'
export function createHall(){
 const s=new T.Group(),parts=[]
 const arch=new T.Group(),props=new T.Group()
walls(arch,T);altar(arch,T);dressing(props,T);age(props,T)
arch.add(props)
const gate=new T.Group();gate.name='south'
for(let d of [-1,1])for(let y=0;y<9;y++)for(let i=0;i<7;i++){
 let a=new T.Mesh(new T.BoxGeometry(2.55,1.12,3),new T.MeshStandardMaterial({color:[0x626960,0x696f61,0x777962][(i+y)%3]}));a.position.set(d*(8.3+i*2.58),.56+1.14*y,36.5);gate.add(a)}
arch.add(gate)
// Keep the walk surface visible when the camera cuts away either arcade.
const underlay=new T.Group()
for(const x of [-31.5,31.5])for(const z of [-14,14]){
  const stone=new T.Mesh(new T.BoxGeometry(13.04,.15,7.1),new T.MeshStandardMaterial({color:0x525b50}))
  stone.position.set(x,-.09,z);underlay.add(stone)
}
arch.add(underlay)
for(let b of arch.children)batchStatic(b,s,parts)
arch.clear()
pavement(s,T);const flicker=votives(s,T)

 s.position.set(8114,0,-115.5)
 const annex=new T.Group()
 annex.position.copy(s.position).negate()
 s.add(annex)
 const updateVault=blackLedger(annex)
 const floors=gradeVault(annex)
 const fixtures=liveSites(annex,T,vaultHeight)
 const occlude=vaultOcclusion(annex)
 const cable=rigging(annex)
 const ray=new T.Ray(),eye=new T.Vector3(),target=new T.Vector3()
 const entranceLights=s.children.filter(o=>o.isPointLight)
 const center=new T.Vector3()
 return {root:s,floors,update(camera,hero,time,sites){
   fixtures(sites)
   updateWarnings(annex,(sites?.warnings??[]).map(warning=>({warning,hp:1})),time)
   updateVault(camera,hero,time)
   occlude(camera)
   cable(hero)
   eye.copy(camera.position).sub(s.position)
   const nearHall=Math.abs(hero.x-8114)<64&&Math.abs(hero.z+115.5)<78
   for(const light of entranceLights)light.visible=nearHall
   target.set(hero.x-8114,hero.towerY??1,hero.z+115.5)
   ray.set(eye,target.clone().sub(eye).normalize())
   for(const a of parts){
     const b=a.userData.bounds
     const blocking=ray.intersectsBox(b)&&eye.distanceTo(b.getCenter(center))<eye.distanceTo(target)
     a.visible=!(a.name==='east'&&eye.x>24||a.name==='west'&&eye.x< -24&&target.x> -24||a.name==='south'&&eye.z>33||a.name==='north'&&eye.z< -34&&target.z> -34||['pillar','shrine'].includes(a.name)&&blocking)
   }
   flicker(time)
 }}
}
