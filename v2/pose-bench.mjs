import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as before from './visibility-before.js'
import * as after from './visibility.js'
function scheduler(file,api){
  const src=readFileSync(new URL(file,import.meta.url),'utf8')
  const start=src.indexOf('    let strikes')<0?src.indexOf('    const clock=poseClock'):src.indexOf('    let strikes')
  const loop=src.indexOf('      const knight=',start)
  const body=src.indexOf('      // Move all roots',loop)
  const end=src.indexOf('        const poseDt=',body)
  assert.ok(start>=0&&loop>start&&body>loop&&end>body)
  return new Function('poseClock','poseDue','return function(actors,events,time,g,h,out){'+src.slice(start,loop)+src.slice(body,end)+'model.poseTime=time;out.push(a.id,attack)}}}')(api.poseClock,api.poseDue)
}
const original=scheduler('./view-before.js',before),current=scheduler('./view.js',after)
const actors=Array.from({length:96},(_,id)=>({id,hp:10,x:id%32,z:id%19,attack:0}))
const batches=Array.from({length:60},(_,frame)=>Array.from({length:frame%5?2:25},(_,j)=>({type:j%3?'effect':'attack',actorId:(frame+j)%12,flight:j===24?0:.3,style:'melee'})))
function run(fn,verify=false){
  const view={models:new Map(actors.map(a=>[a.id,{}]))},out=[],g={targetId:48}
  const start=performance.now()
  for(let i=0;i<6000;i++){
    view.underLoad=i%600>=300
    if(!verify)out.length=0
    fn.call(view,actors,batches[i%60],i/60,g,actors[0],out)
    if(verify)out.push(-1)
  }
  return verify?out:(performance.now()-start)/6000
}
assert.deepEqual(run(current,true),run(original,true))
run(original);run(current)
console.log({beforeMsPerFrame:run(original),afterMsPerFrame:run(current)})

