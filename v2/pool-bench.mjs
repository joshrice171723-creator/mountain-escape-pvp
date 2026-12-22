import {posePool} from './pose-pool.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync('online-before.js','utf8')
const baseline=new Function('state',source.slice(source.indexOf('const poses=new Map()'),source.indexOf('frames.push({at,poses})'))+';return poses')
const state={hero:{id:'hero',yaw:0,x:1,z:2},travelers:[],adventurers:[],rivals:Array.from({length:300},(_,id)=>({id,x:id,z:id*2,yaw:1,attack:0,hurt:0}))}
const pool=posePool()
let last=[]
function run(mode,n){
 const start=performance.now()
 for(let i=0;i<n;i++){
   state.hero.x=i
   const poses=mode?pool.capture(state):baseline(state)
   assert.equal(poses.size,301)
   if(mode){
     assert.equal(poses.get('hero').distance,undefined)
     poses.get('hero').distance=123
     last.push({poses})
     if(last.length>4)pool.release(last.shift())
   }
 }
 return (performance.now()-start)*1000/n
}
const seen=new Set()
for(let i=0;i<100;i++){
 const poses=pool.capture(state)
 for(const v of poses.values())seen.add(v)
 last.push({poses});if(last.length>4)pool.release(last.shift())
}
let results=[[],[]]
for(let i=0;i<12;i++)for(let mode of [i%2,1-i%2]){
 const t=run(mode,1000);if(i>=3)results[mode].push(t)
}
console.log('pose records per 100 frames',30100,seen.size,'median us',results.map(a=>a.sort((a,b)=>a-b)[4]))
for(let i=0;i<24;i++){
 state.rivals.reverse()
 if(i%2)state.rivals.pop()
 else state.rivals.push({id:'new'+i,x:2,z:i,yaw:0})
 const poses=pool.capture(state),old=baseline(state)
 assert.equal(poses.size,old.size)
 for(const [id,v] of old)assert.deepEqual([...poses.get(id)],v)
 pool.release({poses})
}
