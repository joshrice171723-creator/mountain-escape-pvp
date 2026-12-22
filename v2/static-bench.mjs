import * as T from 'three'
import assert from 'node:assert/strict'
import {createWorld as before} from './world-before.js'
import {createWorld as after} from './world.js'
const context=new Proxy({},{get:()=>()=>context})
globalThis.document={createElement:()=>({getContext:()=>context})}
globalThis.matchMedia=()=>({matches:false})

// Hash each ordered triangle including normals, colors and shadow flags.
// Sum the hashes independently of cell order.
function measure(scene){
  let calls=0,triangles=0,sum=0,xor=0
  for(const mesh of scene.children){
    const g=mesh.geometry
    if(!mesh.visible||!g?.index||!Number.isFinite(g.drawRange.count)||!g.attributes.color||
      mesh.matrixAutoUpdate||mesh.userData.classicTree===undefined)continue
    const arrays=['position','normal','color'].map(k=>new Uint32Array(g.attributes[k].array.buffer))
    const flags=1+2*mesh.castShadow+4*mesh.receiveShadow+8*!!mesh.material.isMeshBasicMaterial
    if(g.drawRange.count)calls++
    for(let i=0;i<g.drawRange.count;i+=3){
      let h=flags
      for(let k=i;k<i+3;k++){
        const j=g.index.array[k]*3
        for(let a=0;a<3;a++)for(let b=j;b<j+3;b++)h=Math.imul(h^arrays[a][b],16777619)
      }
      triangles++
      sum=(sum+h)|0
      xor^=h
    }
  }
  return {calls,triangles,sum,xor}
}
function run(create){
  const scene=new T.Scene(),world=create(scene),camera=new T.PerspectiveCamera(47,16/9,.15,345)
  const results=[]
  for(const [x,z] of [[0,6],[12,-80],[-161,-282],[0,96],[0,6]]){
    for(const quality of ['high','low','medium']){
      camera.position.set(x,7,z+10)
      camera.lookAt(x,1,z)
      camera.updateMatrixWorld()
      world.update(0,{x,z},camera,quality)
      results.push(measure(scene))
    }
  }
  return results
}
const baseline=run(before)
globalThis.gc?.()
const current=run(after)
let oldCalls=0,newCalls=0
for(const [i,{calls,...geometry}] of baseline.entries()){
  const {calls:n,...actual}=current[i]
  assert.deepEqual(actual,geometry)
  assert.ok(n<=calls)
  oldCalls+=calls
  newCalls+=n
}
console.log({views:current.length,oldCalls,newCalls,triangles:current.reduce((s,r)=>s+r.triangles,0)})
assert.ok(newCalls<oldCalls)
