import {framePacer} from './frame-pacing.js'
import assert from 'node:assert/strict'
for(const duration of [9,18,24,38]){
 let samples=[]
 for(const enabled of [false,true]){
   const p=framePacer(),times=[]
   let free=0
   for(let i=0;i<1800;i++){
     const t=i*1000/60
     if(t<free||enabled&&!p.draw(t))continue
     const cost=duration+Math.sin(i)*5
     if(enabled)p.finish(t,cost)
     free=t+cost
     if(i>=300)times.push(t)
   }
   const gaps=times.slice(1).map((t,i)=>t-times[i])
   const mean=gaps.reduce((a,b)=>a+b)/gaps.length
   samples.push([times.length/25,Math.sqrt(gaps.reduce((a,b)=>a+(b-mean)**2,0)/gaps.length)])
 }
 console.log('modeled draw cost ms',duration,'before/after [fps, gap deviation ms]',JSON.stringify(samples))
}
