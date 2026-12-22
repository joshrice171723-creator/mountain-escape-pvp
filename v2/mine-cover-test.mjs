import {mineZones} from './mine-cards.js'
import {pathTo,gridSweep,walkable} from './navigation.js'
import {meleeContact,shotClear} from './combat-grid.js'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const at=([x,z])=>({x,z})
const results=[]
for(const zone of mineZones)for(const c of zone.groups){
 if(!c.rail)continue
 const [x,z]=c.rail[2],dx=+(x===c.rail[0][0]),dz=1-dx
 const l={x:x-dx,z:z-dz},r={x:x+dx,z:z+dz}
 const h=at(c.pts[0]),a=at(c.pull[0])
 const shot=(a,b)=>shotClear(a,b,6)&&shotClear(b,a,6)
 const flank=pathTo(h.x,h.z,a.x,a.z)
 let prev=h
 const valid=flank.every(p=>{const ok=gridSweep(h,prev.x,prev.z,p.x,p.z);prev=p;return ok})
 const [u,v]=c.screen
 const block=[[1,0],[0,1]].filter(([dx,dz])=>{
   const p={x:u-dx,z:v-dz},q={x:u+dx,z:v+dz}
   return walkable(p.x,p.z)&&walkable(q.x,q.z)&&!shotClear(p,q,3)&&!shotClear(q,p,3)
 })
 const contact=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>({x:a.x+dx,z:a.z+dz})).find(p=>meleeContact(p,a)&&pathTo(h.x,h.z,p.x,p.z).length>0)
 const checks={shot:shot(l,r)&&shot(h,a),melee:!meleeContact(l,r)&&!gridSweep(l,l.x,l.z,r.x,r.z),solid:block.length>0,flank:valid&&flank.length>6&&!!contact}
 results.push({id:c.card,home:h,pull:a,low:[x,z],solid:c.screen,steps:flank.length,contact,checks})
}
const bad=results.filter(c=>Object.values(c.checks).includes(false))
console.log(results.length,'checks, failures:',bad.length,bad.slice(0,2))
writeFileSync('../audit/mine-cover.json',JSON.stringify(results))
assert.equal(results.length,62)
assert.equal(bad.length,0)
