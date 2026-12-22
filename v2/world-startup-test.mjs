// Run on the private cloud. Each process starts with the same module caches.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import * as T from 'three'
import {createWorld,prepareWorld} from './world.js'

const mode=process.argv[2]
if(!mode){
  const run=mode=>{
    const p=spawnSync(process.execPath,[fileURLToPath(import.meta.url),mode],{encoding:'utf8'})
    assert.equal(p.status,0,p.stderr)
    return JSON.parse(p.stdout)
  }
  run('cancel')
  const sync=run('sync'),staged=run('staged')
  assert.deepEqual(staged,sync)
  assert(staged.meshes>0)
  console.log('Identical staged and synchronous geometry',staged)
}else{
  const context=new Proxy({},{get:()=>()=>context})
  globalThis.document={createElement:()=>({getContext:()=>context})}
  globalThis.matchMedia=()=>({matches:false})
  const hash=createHash('sha256')
  let meshes=0
  const geometry=g=>{
    if(!g?.attributes.position)return
    meshes++
    for(const attr of [...Object.values(g.attributes),g.index])if(attr)hash.update(attr.array)
  }
  // Also cover detached batches outside each sample camera.
  const compute=T.BufferGeometry.prototype.computeBoundingBox
  T.BufferGeometry.prototype.computeBoundingBox=function(){
    geometry(this)
    return compute.call(this)
  }
  let scene,world
  if(mode==='sync'){
    scene=new T.Scene()
    world=createWorld(scene)
  }else if(mode==='staged'){
    let yields=0
    globalThis.scheduler={yield:async()=>{yields++}}
    ;({scene,world}=await prepareWorld({}))
    assert(yields>0)
  }else{
    const stale={staleTab:false}
    globalThis.scheduler={yield:async()=>{stale.staleTab=true}}
    assert.equal(await prepareWorld(stale),null)
    // A separate process keeps cancellation out of the geometry trace.
    process.stdout.write('null')
    process.exit(0)
  }
  // Keep the real scheduler through construction. During camera replay the
  // land-detail streamer stops at 0.9 ms or three tiles. Use identical frame
  // time so host contention cannot change which endRange bytes get written.
  let frameTime=0
  globalThis.performance={now:()=>frameTime}
  const counts=[]
  for(const h of [{x:0,z:6},{x:12,z:-80},{x:0,z:6}]){
    frameTime+=16
    world.update(0,h,null,'high')
    let visible=0
    scene.traverse(o=>{if(o.geometry){geometry(o.geometry);if(o.visible)visible++}})
    counts.push(visible)
  }
  console.log(JSON.stringify({meshes,counts,sha256:hash.digest('hex')}))
}
