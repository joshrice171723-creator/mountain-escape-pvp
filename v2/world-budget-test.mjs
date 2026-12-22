import * as T from 'three'
import assert from 'node:assert/strict'
import {createWorld} from './world.js'
// Texture drawing is irrelevant to the geometry budget. No WebGL context required.
const context=new Proxy({},{get:()=>()=>context})
globalThis.document={createElement:()=>({getContext:()=>context})}
globalThis.matchMedia=()=>({matches:false})
const scene=new T.Scene(),world=createWorld(scene)
for(const hero of [{x:0,z:6},{x:12,z:-80},{x:0,z:6}]){
  const count=quality=>{
    world.update(0,hero,null,quality)
    return scene.children.reduce((n,m)=>n+(m.visible&&m.geometry?.index&&Number.isFinite(m.geometry.drawRange.count)?m.geometry.drawRange.count/3:0),0)
  }
  const high=count('high'),low=count('low'),medium=count('medium')
  assert.ok(low>0&&low<=medium&&medium<=high)
  assert.equal(count('high'),high)
  console.log({high,medium,low,attached:scene.children.length})
}

