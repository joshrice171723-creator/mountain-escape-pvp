import {CombatPaintPool,combatPaint} from './combat-paint.js'
import assert from 'node:assert/strict'
function run(pool){
 const start=performance.now()
 let count=0
 for(let i=0;i<1000;i++){
  const active=[]
  for(let j=0;j<32;j++){
   if(!pool?.free.length)count++
   const m=pool?pool.take(i+j):combatPaint(i+j)
   if(m.opacity!==1||m.color.getHex()!==i+j)throw Error('paint mismatch')
   m.opacity=.17
   active.push(m)
  }
  assert.equal(new Set(active).size,32)
  for(const m of active)pool?pool.release(m):m.dispose()
 }
 return {count,ms:performance.now()-start}
}
const median=a=>a.sort((a,b)=>a.ms-b.ms)[Math.floor(a.length/2)]
const a=[],b=[]
for(let n=0;n<9;n++){if(n%2){b.push(run(new CombatPaintPool()));a.push(run())}else{a.push(run());b.push(run(new CombatPaintPool()))}}
console.log(median(a),median(b))
