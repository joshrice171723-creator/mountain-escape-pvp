import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {iceAxis,volley} from './ice-volley.js'
import {pilotBlocked} from './pilot-ground.js'
for(let z=-896;z>=-976;z-=.25){
 assert(!pilotBlocked(iceAxis(z),z),'blocked at '+z)
 assert(pilotBlocked(iceAxis(z)+6.7,z))
}
const r=new Realm(null,()=>false,{encounters:true,iceMembers:new Set(['p1'])})
const g=r.join('p1','Walker'),h=g.hero
Object.assign(h,{x:iceAxis(-918),z:-918,hp:160,maxHp:160})
function warn(){
 for(let i=0;i<20&&!g.iceShot;i++)volley(g,.05)
 assert.equal(r.snapshot('p1',0,false).iceShot.marks.length,3)
}
warn()
h.x+=4
volley(g,1.65)
assert.equal(h.hp,160)
h.x-=4
for(let i=1;i<=5;i++){
 warn()
 volley(g,1.65)
 assert.equal(h.hp,160-32*i)
}
assert(h.dead>0)
console.log('81 u clear, 5 direct hits fatal, lateral dodge and warning snapshot passed')
