import assert from 'node:assert/strict'
import * as T from 'three'
import {pilotMesh} from './pilot-ground.js'
import {addLandDetail as before} from './land-detail-before.js'
import {addLandDetail as after} from './land-detail.js'
pilotMesh()
// Give each scheduler exactly one tile per frame to simulate a busy device.
// Compare against the settled instance counts at the same positions.
function run(build,settle){
 const scene=new T.Scene(),update=build(scene),hero={x:-161,z:-282}
 const batches=scene.children.filter(m=>m.isInstancedMesh)
 const frames=[]
 const clock=globalThis.performance
 let tick=0
 try{
  globalThis.performance={now:()=>++tick}
  for(let frame=-250;frame<180;frame++){
   if(frame>=0){
    const speed=frame<12?.1:.48
    if(frame<49||frame>=136)hero.x+=speed
    else if(frame<94)hero.z-=speed
    else hero.x-=speed
   }
   update(hero)
   if(settle&&frame>=0)for(let i=0;i<45;i++)update(hero)
   if(frame>=0)frames.push(batches.map(m=>m.count))
   for(const mesh of batches)for(const attr of [mesh.instanceMatrix,mesh.instanceColor,mesh.geometry.attributes.endRange])attr?.clearUpdateRanges()
  }
 }finally{globalThis.performance=clock}
 return frames
}
const reference=run(after,true)
assert(reference[0].length>0)
function compare(build){
 const counts=run(build,false)
 let incomplete=0,missing=0
 counts.forEach((row,i)=>{
  const gap=row.reduce((sum,n,j)=>sum+Math.abs(reference[i][j]-n),0)
  if(gap)incomplete++
  missing+=gap
 })
 return {incomplete,missing}
}
console.log({frames:180,before:compare(before),after:compare(after)})
