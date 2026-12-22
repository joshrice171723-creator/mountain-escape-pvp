import assert from 'node:assert/strict'
import {pilotBlocked,pilotClear,pilotTravel,pilotCover} from './pilot-ground.js'
import {pathTo} from './navigation.js'
import {courtPoint} from './court-floor.js'
import {buildHomeCatalog} from './district-homes.js'
console.log('Homes',buildHomeCatalog().length)
const at=(r,i)=>{const [x,,z]=courtPoint(r,i*Math.PI/48,0);return [x,z]}
for(let i=6;i<96;i+=12){
 const a=at(33.2,i), b=at(58.5,i)
 assert(pilotClear(...a,...b)&&pilotClear(...b,...a),'stairs '+i)
 assert(Math.abs(pilotTravel(...b)-30.3)<1e-6)
 const t=i-3.5
 assert(pilotBlocked(...at(45,t)))
 assert(pilotCover(...at(44.25,t).slice(0,1),19.4,at(44.25,t)[1],at(45.75,t)[0],19.4,at(45.75,t)[1]))
 assert(!pilotClear(...at(31,t),...at(62,t)))
}
for(let i=0;i<96;i++){
 assert(pilotClear(...at(33.18,i),...at(33.18,i+1)))
 if(Math.abs(Math.sin(i*Math.PI/48))*22>2)assert(pilotBlocked(...at(22,i)))
}
assert(!pilotClear(-320,-600,-320,-633))
for(const [a,b] of [[[-249,-600],[-320,-600]],...Array.from({length:8},(_,j)=>[[-280,-600],at(57.9,6+12*j)]),[at(57.9,18),at(57.9,66)],[at(57.9,66),[-249,-600]]]){
 let last=a
 const route=pathTo(...a,...b)
 console.log('walk',a,b,route.length)
 assert(route.length)
 for(const {x,z} of route){assert(pilotClear(...last,x,z));last=[x,z]}
 assert(Math.hypot(last[0]-b[0],last[1]-b[1])<.1)
}
