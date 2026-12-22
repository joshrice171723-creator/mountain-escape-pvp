import assert from 'node:assert/strict'
import * as T from 'three'
import {addLandDetail} from './land-detail.js'
import {pilotMesh,pilotGround} from './pilot-ground.js'

// Match the game's startup order. Cover uses the graded terrain.
pilotMesh()
const scene=new T.Scene(),camera=new T.PerspectiveCamera(47,16/9,.15,345)
const start=performance.now(),update=addLandDetail(scene)
const bakeMs=Math.round(performance.now()-start)
const batches=()=>scene.children.filter(m=>m.isInstancedMesh)
const horizon=()=>batches().filter(m=>!m.material.defines?.LOCAL_COVER)
const snapshot=()=>horizon().map(m=>m.instanceMatrix.array.slice(0,m.count*16))
const place=(x,z)=>{
 const y=pilotGround(x,z)
 camera.position.set(x,y+6.65,z+10.3)
 camera.lookAt(x,y+1,z)
 camera.updateMatrixWorld()
 const hero={x,z}
 update(hero,camera,'ultra')
 return hero
}
const hero=place(-161,-282),initial=snapshot()
const firstFrameCover=horizon().reduce((n,m)=>n+m.count,0)
assert.ok(firstFrameCover>1000)
for(let i=0;i<260;i++)update(hero,camera,'ultra')
assert.deepEqual(snapshot(),initial)
const stable=()=>batches().map(m=>[m.id,m.count,m.instanceMatrix.version])
const previous=stable()
update(hero,camera,'low')
assert.deepEqual(stable(),previous)
let triangles=0,full=0,calls=0
for(const m of batches()){
 if(!m.visible)continue
 const n=(m.geometry.index?.count??m.geometry.attributes.position.count)/3
 triangles+=n*m.count
 full+=(m.name==='Bent grass'&&m.material.defines?.LOCAL_COVER?27:n)*m.count
 calls++
}
assert.ok(calls<=6&&triangles<full)
place(310,-929)
assert.ok(horizon().every(m=>m.count>0))
assert.ok(snapshot().every(array=>array[12]>90))
place(hero.x,hero.z)
assert.deepEqual(snapshot(),initial)
// No camera is valid for headless world updates. This submits every direction.
update(hero,null,'high')
assert.ok(snapshot().some(array=>array.some((x,i)=>i%16===12&&Math.hypot(x-hero.x,array[i+2]-hero.z)>140)))
for(let i=0;i<260;i++)update(hero,null,'high')
for(const mesh of batches())assert.ok(mesh.count<=mesh.instanceMatrix.count)
const fire=place(-112,-1383)
for(let i=0;i<260;i++)update(fire,camera,'ultra')
for(const mesh of batches().filter(m=>m.name==='Bent grass'||m.name==='Fern')){
 for(let n=0;n<mesh.count;n++)assert.ok(mesh.instanceMatrix.array[16*n+14]>=-1320)
}
assert.ok(scene.getObjectByName('Cinder fields').visible)
assert.ok(batches().some(m=>m.name==='Scree and outcrops'&&m.count>0))
console.log({bakeMs,firstFrameCover,triangles,full,calls})
