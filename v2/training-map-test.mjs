import {circuits} from './circuits.js'
import assert from 'node:assert/strict'
import {drawTraining,trainingAt} from './training-map.js'
import {fishingSpots} from './fishing-spots.js'
import {miningForges,miningNodes} from './mining.js'
globalThis.Path2D=class {}
const c=new Proxy({},{get:()=>()=>{}})
const all=[...circuits.map(c=>c.points[0]),...fishingSpots,...miningForges,...miningNodes]
for(const site of all){
 const canvas={},w=164,s=8
 const hero={x:site.x-4,z:site.z}
 const frame={w,X:x=>82+(x-hero.x)*s,Y:z=>82+(z-hero.z)*s}
 drawTraining(canvas,c,frame,hero,false,[])
 const hit=trainingAt(canvas,114,82)
 assert(hit&&hit.x===site.x&&hit.z===site.z,site.name)
}
const canvas={},frame={w:610,X:x=>305+x*610/1968,Y:z=>305+(z+547)*610/1968}
drawTraining(canvas,c,frame,{x:0,z:2},true,[])
const hits=new Set()
for(let x=120;x<490;x+=4)for(let y=60;y<540;y+=4){
 const site=trainingAt(canvas,x,y)
 if(site)hits.add(site)
}
assert.equal([...hits].filter(a=>a.type==='Fishing').length,15)
assert.equal([...hits].filter(a=>a.type==='Forge').length,2)
assert([...hits].some(a=>a.name.includes('Runite')))
assert.deepEqual([...hits].filter(a=>a.type==='Agility').map(a=>a.name).sort(),circuits.filter(c=>c.id!=='wheel').map(c=>c.name).sort())
console.log(all.length,'local targets and full-map surface training markers passed')
