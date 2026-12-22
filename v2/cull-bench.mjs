import * as T from 'three'
import assert from 'node:assert/strict'
import * as before from './visibility-before.js'
import * as after from './visibility.js'
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,200)
function box(x,y,z,w,h){
  const g=new T.BoxGeometry(w,h,.4).translate(x,y,z)
  g.computeBoundingBox()
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial())
  mesh.matrixAutoUpdate=mesh.matrixWorldAutoUpdate=false
  scene.add(mesh)
  return mesh
}
const walls=[-3,3].map(x=>box(x,0,-9,4,6))
for(const wall of walls)wall.userData.cutBox=wall.geometry.boundingBox
const tiles=Array.from({length:180},(_,i)=>box(i%20-9.5,Math.floor(i/20)-4,-18,.7,.7))
const guards=[box(0,0,-18,1,1),box(5,0,-5,1,1),box(6,0,-18,1,1)]
guards[2].castShadow=true
function run(api){
  const counts=[]
  const start=performance.now()
  for(let i=0;i<600;i++){
    camera.position.x=.35*Math.sin(i*.03)
    camera.updateMatrixWorld()
    const restore=api.occlude(scene,camera)
    assert.ok(guards.every(m=>m.visible))
    counts.push(tiles.filter(m=>!m.visible).length)
    restore()
    assert.ok(tiles.every(m=>m.visible))
  }
  return {msPerFrame:(performance.now()-start)/600,hidden:counts.reduce((a,b)=>a+b)/600}
}
run(before);run(after)
const a=run(before),b=run(after)
console.log({before:a,after:b})
assert.ok(b.hidden>a.hidden)
for(const wall of walls)wall.material.wireframe=true
const restore=after.occlude(scene,camera)
assert.ok(tiles.every(m=>m.visible))
restore()
