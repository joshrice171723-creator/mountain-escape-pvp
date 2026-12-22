import {Worker as Thread} from 'node:worker_threads'
import assert from 'node:assert/strict'
import {terrainCache,terrainIndices} from './terrain-cache.mjs'
const cols=425,rows=480,xs=Array.from({length:cols},(_,i)=>i-212),zs=Array.from({length:rows},(_,j)=>-j*.5)
let delta=0
const vertex=(i,j)=>Math.fround(i*.25+j*.125+delta)
function original(){
  const positions=new Float32Array(cols*rows*3),indices=new Uint32Array((cols-1)*(rows-1)*6)
  let n=0
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const k=i+j*cols
    positions[3*k]=xs[i];positions[3*k+1]=vertex(i,j);positions[3*k+2]=zs[j]
    if(i+1<cols&&j+1<rows){
      indices[n++]=k;indices[n++]=k+1;indices[n++]=k+cols
      indices[n++]=k+1;indices[n++]=k+cols+1;indices[n++]=k+cols
    }
  }
  return {positions,indices}
}
function median(fn){
  const samples=[]
  for(let i=0;i<7;i++){
    const t=performance.now();fn();samples.push(performance.now()-t)
  }
  return samples.sort((a,b)=>a-b)[3]
}
const cache=terrainCache(xs,zs,vertex)
assert.deepEqual(cache.get(),original())
const before=median(original),after=median(cache.get)
delta=1;cache.invalidate();assert.deepEqual(cache.get(),original())
const sync=median(()=>terrainIndices(cols,rows))
let received
let workerSource
globalThis.Blob=class extends Blob {
  constructor(parts,options){super(parts,options);workerSource=parts.join('')}
}
globalThis.Worker=class {
  constructor(url){
    const src=workerSource
      this.thread=new Thread('const postMessage=(a,t)=>require("node:worker_threads").parentPort.postMessage(a,t);'+src,{eval:true})
      this.thread.once('message',data=>{received=data;this.onmessage({data})})
  }
  terminate(){this.thread?.terminate()}
}
const workerCache=terrainCache(xs,zs,vertex)
const t=performance.now(),pending=workerCache.prepare(),dispatch=performance.now()-t
await pending
const elapsed=performance.now()-t
assert.ok(received);assert.equal(workerCache.get().indices,received)
assert.deepEqual(workerCache.get(),original())
console.log({before,after,sync,dispatch,elapsed})
