import assert from 'node:assert/strict'
import {WebGLObjects} from './node_modules/three/src/renderers/webgl/WebGLObjects.js'
import {makeAlderwatch} from './alderwatch-body.js'
function replay(legacy){
  const avatar=makeAlderwatch()
  const mesh=avatar.root.getObjectByProperty('isSkinnedMesh',true)
  const info={render:{frame:0}}
  const gpu=WebGLObjects({},{get:(o,g)=>g,update(){}},{},info)
  const stale=[]
  for(let i=0;i<22;i++){
    const shadow=i>=12||i%2===0
    mesh.skeleton.bones[0].position.z+=.27
    avatar.root.updateMatrixWorld(true)
    gpu.update(mesh)
    ++info.render.frame
    if(shadow){
      gpu.update(mesh)
      if(!legacy)mesh.onBeforeShadow({info})
    }
    if(!legacy)mesh.onBeforeRender({info})
    const actual=mesh.skeleton.boneMatrices.slice()
    mesh.skeleton.update()
    if(actual.some((v,k)=>Math.abs(v-mesh.skeleton.boneMatrices[k])>1e-5))stale.push(i)
  }
  avatar.dispose()
  return stale
}
const before=replay(true),after=replay(false)
assert.deepEqual(before,[1,3,5,7,9,11])
assert.deepEqual(after,[])
console.log('PASS 22 pose changes. Stale skeleton frames',before.length,'before,',after.length,'after.')
