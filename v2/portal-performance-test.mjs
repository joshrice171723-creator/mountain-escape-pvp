import assert from 'node:assert/strict'
import {Scene} from 'three'
import {GATES} from './instances.js'
import {dungeonAt} from './dungeons.js'
import {buildPortals} from './portal-art.js'

const noop=()=>{}
const ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(obj,key)=>obj[key]??noop})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
globalThis.matchMedia=()=>({matches:false})
const scene=new Scene()
const update=buildPortals(scene,GATES,{box:noop,shape:noop,layer:noop,post:noop,beam:noop})
scene.updateMatrixWorld()
let matrices=0,draws=0,frames=0
scene.traverse(item=>{
  if(item===scene)return
  const original=item.updateMatrix
  item.updateMatrix=function(){matrices++;original.call(this)}
})
for(const gate of GATES){
  const {x,z}=gate,d=dungeonAt(x),limit=d?288:96
  for(const delta of [0,limit-.001,limit,limit+.001,0]){
    for(const group of scene.children)if(group.userData.exitGate)group.visible=false
    update(frames++,{x,z:z+delta})
    scene.updateMatrixWorld()
    for(const group of scene.children){
      const p=group.position
      assert.equal(group.visible,(!d||dungeonAt(p.x)===d)&&Math.hypot(x-p.x,z+delta-p.z)<limit)
      if(group.visible)draws+=group.children.length
    }
  }
}
console.log({frames,matrices,visibleMeshes:draws})
