import * as T from 'three'
import assert from 'node:assert/strict'
import {poseClock,poseDue,occlude} from './visibility.js'
const baseline=(m,t,g)=>!g||m.poseTime==null||t-m.poseTime>=g
for(const hz of [60,144])for(const due of [baseline,poseDue]){
 const actors=Array.from({length:120},(_,i)=>({phase:((i+1)*.61803398875)%1}))
 let peak=0,total=0
 const counts=[],clock={}
 for(let i=0;i<600;i++){
   const t=i/hz
   poseClock(clock,t,.05)
   let updates=0
   for(const m of actors)if(due(m,t,.05,m.phase,clock)){
     m.poseTime=t;updates++
   }
   if(i>8)counts.push(updates)
   total+=updates
 }
 assert.ok(due(actors[0],actors[0].poseTime,0,0,clock))
 console.log({hz,mode:due.name,peak:Math.max(...counts),p95:counts.sort((a,b)=>a-b)[561],total})
}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,200)
const add=(x,z,w)=>{
 const g=new T.BoxGeometry(w,w,1).translate(x,0,z)
 g.computeBoundingBox()
 const m=new T.Mesh(g,new T.MeshLambertMaterial())
 m.matrixAutoUpdate=m.matrixWorldAutoUpdate=false
 scene.add(m);return m
}
const wall=add(0,-5,5)
wall.userData.cutBox=wall.geometry.boundingBox
wall.castShadow=true
const hidden=Array.from({length:40},(_,i)=>add(-3+i*.15,-14,.2))
const edge=add(8,-14,3),shadow=add(0,-14,1)
shadow.castShadow=true
const restore=occlude(scene,camera)
assert.ok(edge.visible&&shadow.visible&&wall.visible)
const culled=hidden.filter(m=>!m.visible).length
console.log({baseline:0,culled})
assert.equal(culled,40)
restore()
assert.ok(hidden.every(m=>m.visible))

wall.material.clippingPlanes=[new T.Plane()]
const reset=occlude(scene,camera)
assert.ok(hidden.every(m=>m.visible))
reset()
