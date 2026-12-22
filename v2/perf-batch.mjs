import assert from 'node:assert/strict'
import * as T from 'three'
import {addArena} from './arena-art.js'
import {instanceFlights,batchPigments} from './arena-batches.js'

const root=addArena(new T.Scene(),{flights(){},pigments(){}})
const stairs=root.children.filter(m=>m.name==='Gallery staircase')
const bytes=g=>Object.values(g.attributes).reduce((sum,a)=>sum+a.array.byteLength,0)
const original=stairs.reduce((sum,m)=>sum+bytes(m.geometry),0)
instanceFlights(root)
const batches=root.children.filter(m=>m.isInstancedMesh)
assert.equal(batches.length,4)
let maxError=0
const matrix=new T.Matrix4(),p=new T.Vector3(),q=new T.Vector3()
for(const [i,batch] of batches.entries()){
  assert.equal(batch.count,5)
  for(let j=0;j<batch.count;j++){
    batch.getMatrixAt(j,matrix)
    const src=stairs[i*5+j].geometry.attributes,dst=batch.geometry.attributes
    assert.deepEqual(src.color.array,dst.color.array)
    assert.deepEqual(src.normal.array,dst.normal.array)
    for(let k=0;k<src.position.count;k++){
      p.fromBufferAttribute(src.position,k)
      q.fromBufferAttribute(dst.position,k).applyMatrix4(matrix)
      maxError=Math.max(maxError,p.distanceTo(q))
    }
  }
}
assert.ok(maxError<.00001)
const packed=batches.reduce((sum,m)=>sum+bytes(m.geometry)+m.instanceMatrix.array.byteLength,0)
console.log({sections:stairs.length,batches:batches.length,original,packed,maxError})
const material=root.children[0].material
const baseline=root.children.filter(m=>m.material===material&&m.name!=='Sunstone vault'&&!m.isInstancedMesh)
  .map(m=>({m,...m.geometry.attributes}))
const texture=batchPigments(root,material)
const data=texture.image.data
let rgbBytes=0,paletteBytes=data.byteLength
for(const {m,color,position,normal} of baseline){
  const a=m.geometry.attributes
  assert.equal(a.position,position)
  assert.equal(a.normal,normal)
  assert.equal(a.color.itemSize,1)
  rgbBytes+=color.array.byteLength
  paletteBytes+=a.color.array.byteLength
  for(let i=0;i<color.count;i++)for(let j=0;j<3;j++)assert.equal(color.array[i*3+j],data[a.color.array[i]*4+j])
}
const shader={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader}
root.children[0].material.onBeforeCompile(shader)
assert.ok(shader.vertexShader.includes('texelFetch(arenaPalette'))
assert.equal(shader.uniforms.arenaPalette.value,texture)
console.log({meshes:baseline.length,colors:texture.image.width,rgbBytes,paletteBytes})
const camera=new T.PerspectiveCamera()
let minimum=20
for(const z of [80,81,82,83,90,91,92,93,94,95,100]){
  camera.position.set(-40,1,2*z-40)
  camera.updateMatrixWorld()
  root.userData.cutaway(-40,2*z-43,camera,0)
  const visible=stairs.filter(m=>m.visible).length
  assert.equal(batches.reduce((n,m)=>n+m.count,0),visible)
  minimum=Math.min(minimum,visible)
}
console.log({minimum})
assert.ok(minimum<20)
import {landscapeFinish} from './land-finish.js'
import {propContacts} from './prop-contacts.js'
const {surface}=landscapeFinish(material)
const contacts=propContacts()
contacts.mark(0,0,.5)
contacts.apply(surface)
for(const m of root.children)m.material=m.userData.arenaSurface?.(surface)??surface
for(const mesh of [baseline[0].m,batches[0]]){
  const shader={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader}
  mesh.material.onBeforeCompile(shader)
  assert.equal(mesh.material.clippingPlanes,surface.clippingPlanes)
  assert.ok(shader.uniforms.landDetail&&shader.uniforms.propMask)
  if(mesh.isInstancedMesh)assert.ok(shader.vertexShader.includes('naturalPos=(instanceMatrix*'))
  else assert.equal(shader.uniforms.arenaPalette.value,texture)
}
console.log('Landscape shader, contacts, stair transforms and camera cutaway passed')
