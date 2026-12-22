import assert from 'node:assert/strict'
import * as T from 'three'
import {pilotMesh,pilotGround} from './pilot-ground.js'
import {addLandDetail as before} from './land-detail-before.js'
import {addLandDetail as after} from './land-detail.js'
pilotMesh()
function run(build){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(47,16/9,.15,345)
 const update=build(scene),batches=scene.children.filter(m=>m.isInstancedMesh)
 const hero={x:-161,z:-282},times=[],uploads=[]
 function frame(){
  const {x,z}=hero,y=pilotGround(x,z)
  camera.position.set(x,y+6.65,z+10.3)
  camera.lookAt(x,y+1,z)
  camera.updateMatrixWorld()
  const start=performance.now()
  update(hero,camera,'ultra')
  times.push(performance.now()-start)
  let bytes=0
  for(const m of batches)for(const a of [m.instanceMatrix,m.instanceColor,m.geometry.attributes.endRange]){
   if(!a)continue
   for(const r of a.updateRanges)bytes+=r.count*a.array.BYTES_PER_ELEMENT
   a.clearUpdateRanges()
  }
  uploads.push(bytes)
 }
 for(let i=0;i<260;i++)frame()
 times.length=uploads.length=0
 for(let i=0;i<480;i++){
  hero.x+=i<240?.2:-.2
  frame()
 }
 const stats=a=>{a.sort((x,y)=>x-y);return {mean:a.reduce((x,y)=>x+y)/a.length,p95:a[Math.floor(.95*a.length)],max:a.at(-1)}}
 const metrics={cpuMs:stats(times),requestedUploadBytes:stats(uploads)}
 for(let i=0;i<260;i++)frame()
 const cover=batches.map(m=>{
  const roots=[]
  for(let i=0;i<m.count;i++)roots.push(m.instanceMatrix.array.slice(16*i,16*i+16).join(',')+','+m.instanceColor.array.slice(3*i,3*i+3).join(','))
  return roots.sort()
 })
 assert(cover.some(a=>a.length))
 return {metrics,cover}
}
const baseline=run(before),candidate=run(after)
assert.deepEqual(candidate.cover,baseline.cover)
console.log(JSON.stringify({before:baseline.metrics,after:candidate.metrics}))
