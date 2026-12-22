import {framePacer} from './frame-pacing.js'
import assert from 'node:assert/strict'
for(const hz of [20,30,40,60,90,120,144]){
 const p=framePacer()
 let n=0
 for(let i=0;i<hz*10;i++){
   const t=i*1000/hz
   if(!p.draw(t))continue
   p.finish(t,18)
   if(i>=hz*2)n++
 }
 console.log(hz,n/8)
 assert(Math.abs(n/8-(hz>46?hz:Math.min(hz,30)))<1)
 p.reset();assert(!p.limited)
}
const p=framePacer()
for(let t=0;t<2000;t+=25)if(p.draw(t))p.finish(t,18)
assert(p.limited)
for(let i=0;i<560;i++){let t=2000+i*1000/60;if(p.draw(t))p.finish(t,6)}
assert(!p.limited)
