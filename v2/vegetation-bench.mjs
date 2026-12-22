import assert from 'node:assert/strict'
import * as T from 'three'
import {pilotMesh,pilotGround} from './pilot-ground.js'
import {addLandDetail as before} from './land-detail-before.js'
import {addLandDetail as after} from './land-detail.js'
pilotMesh()
const camera=new T.PerspectiveCamera(47,16/9,.15,345)
const hero={x:-162.5,z:-282.5}
function setup(build){
 const scene=new T.Scene(),update=build(scene)
 const grass=scene.children.filter(m=>m.isInstancedMesh&&m.name==='Bent grass'&&m.geometry.attributes.endRange)
 const buffers=grass.flatMap(m=>[m.instanceMatrix,m.instanceColor,m.geometry.attributes.endRange])
 for(let i=0;i<270;i++)update(hero,camera)
 const gpu=buffers.map(a=>{a.clearUpdateRanges();return a.array.slice()})
 let bytes=0,calls=0
 return ()=>{
  update(hero,camera)
  buffers.forEach((a,i)=>{
   for(const {start,count} of a.updateRanges){
    gpu[i].set(a.array.subarray(start,start+count),start)
    bytes+=a.array.BYTES_PER_ELEMENT*count
    calls++
   }
   a.clearUpdateRanges()
   const length=grass[Math.floor(i/3)].count*a.itemSize
   assert.deepEqual(gpu[i].subarray(0,length),a.array.subarray(0,length))
  })
  return {bytes,calls,grass}
 }
}
const old=setup(before),current=setup(after)
let a,b,total=0
function roots(mesh){
 const rows=[]
 for(let i=0;i<mesh.count;i++)rows.push(mesh.instanceMatrix.array.subarray(i*16,i*16+16).join(',')+','+mesh.instanceColor.array.subarray(i*3,i*3+3).join(',')+','+mesh.geometry.attributes.endRange.array[i]/(mesh.geometry.attributes.endRange.array instanceof Uint16Array?32:1))
 return rows.sort()
}
for(let frame=0;frame<240;frame++){
 hero.x=-162.5+2.4*Math.sin(frame*.13)
 hero.z=-282.5+2.4*Math.cos(frame*.13)
 const y=pilotGround(hero.x,hero.z)
 camera.position.set(hero.x+10*Math.sin(frame*.026),y+6.65,hero.z+10*Math.cos(frame*.026))
 camera.lookAt(hero.x,y+1,hero.z);camera.updateMatrixWorld()
 a=old();b=current()
 for(let j=0;j<b.grass.length;j++){
  total+=b.grass[j].count
  assert.equal(a.grass[j].count,b.grass[j].count)
  if(frame%30===0)assert.deepEqual(roots(a.grass[j]),roots(b.grass[j]))
 }
}
assert(total>0)
console.log({frames:240,total,beforeBytes:a.bytes,afterBytes:b.bytes,beforeCalls:a.calls,afterCalls:b.calls})
