// Actual graded vault architecture, no rendering, no generated world or character saves.
import assert from 'node:assert/strict'
import * as T from 'three'
import {blackLedger} from './ashen-hall/vault.js'
import {gradeVault} from './ashen-hall/grade.js'
import {vaultOcclusion} from './ashen-hall/occlusion.js'
import {vaultHeight} from './ashen-hall/height.js'
import {dungeonWalkable} from './dungeons.js'
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({data:[],addColorStop(){}})})})}
const root=new T.Group(),update=blackLedger(root)
gradeVault(root)
root.updateMatrixWorld(true)
const hide=vaultOcclusion(root),camera=new T.PerspectiveCamera(50,1.64,.1,400),ray=new T.Raycaster()
const M=new T.Matrix4(),v=new T.Vector3(),center=new T.Vector3(),impacts=new Map()
const groups=root.children.filter(g=>g.children.some(m=>m.isInstancedMesh&&m.geometry.type==='BoxGeometry'))
const nearby=groups.map(g=>({g,b:new T.Box3().setFromObject(g)}))
let hits=0,views=0,front=0
function sample(x,z,a,pitch,r=12.26){
 const y=vaultHeight(x,z),h={x,z},dist=r*Math.cos(pitch),aim=new T.Vector3(x,y+1,z)
 camera.position.set(x+Math.sin(a)*dist,y+1+r*Math.sin(pitch),z+Math.cos(a)*dist)
 camera.lookAt(aim);camera.updateMatrixWorld()
 update(camera,h,views);hide(camera)
 const targets=[]
 for(const {g,b} of nearby){
  if(!g.visible||b.distanceToPoint(aim)>r+1)continue
  for(const m of g.children)if(m.visible&&m.isInstancedMesh&&m.geometry.type==='BoxGeometry')targets.push(m)
 }
 if(!views)console.log({y,eye:camera.position.toArray(),boxes:targets.length})
 views++
 for(const height of [.34,1.1,1.76]){
  const end=new T.Vector3(x,y+height,z)
  ray.set(camera.position,end.clone().sub(camera.position).normalize())
  ray.far=end.distanceTo(camera.position)-.04
  const hit=ray.intersectObjects(targets,false)[0]
  if(!hit)continue
  const key=hit.object.parent.name||("Block group "+root.children.indexOf(hit.object.parent))
  if(!impacts.has(key)||impacts.get(key)===1)console.log('wall',x,z,+a.toFixed(2),height,key,hit.point.toArray().map(n=>+n.toFixed(1)),(hit.object.getMatrixAt(hit.instanceId,M),[...M.elements.slice(12,15),M.elements[0],M.elements[5],M.elements[10]].map(x=>+x.toFixed(1))))
  impacts.set(key,(impacts.get(key)||0)+1)
  hits++
 }
 const dir=camera.getWorldDirection(v)
 if(nearby.some(o=>o.g.visible&&o.b.getCenter(center).sub(aim).dot(dir)>0))front++
}
sample(8014.5,-113.5,1.32,.765)
const original=hits
for(let x=8013.5;x<=8018.5;x++)for(let z=-116.5;z<=-109.5;z+=2){
 if(!dungeonWalkable(x,z))continue
 for(const pitch of [.36,.75,1.1])for(let k=0;k<12;k++)sample(x,z,k*Math.PI/6,pitch)
}
console.log({views,original,hits,front,groups:groups.length,impacts:Object.fromEntries(impacts)})
assert(front>views*.9)
assert.equal(original,0)
assert.equal(hits,0)
