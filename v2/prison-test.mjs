import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {iceAccess} from './ice-access.js'
import {extent} from './combat-grid.js'
import {clearLine} from './navigation.js'
import {PENTAGON,skirtDome,inDome} from './prison-site.js'
const r=new Realm(null,()=>false,{encounters:true,iceMembers:new Set(['p1','p2']),fireKeys:new Set(['p2'])})
const g=r.join('p1','One'),h=g.hero,pass=r.join('p2','Two'),guest=r.join('p3','Guest')
for(const a of [g,pass,guest]){
  Object.assign(a.hero,{x:0,z:-1320,icefallCleared:true})
  assert.equal(iceAccess(a,0,-1321,true),a===pass)
}
assert(!iceAccess(guest,-13,-865,true))
const p=PENTAGON[0],s=r.prison,m=s.mages
Object.assign(h,{x:.96*p.x-.04*13,z:.96*p.z-.04*865,hp:1000,maxHp:1000})
assert(!iceAccess(g,-13,-865,true))
const route=skirtDome(h,[PENTAGON[2]],clearLine)
assert(route.length>1)
for(let i=0,a=h;i<route.length;a=route[i++]){
  const b=route[i]
  for(let j=0;j<=20;j++)assert(!inDome(a.x+(b.x-a.x)*j/20,a.z+(b.z-a.z)*j/20))
}
assert(!s.allowed(h,r.vesper))
const ward=m[0]
Object.assign(h,{x:ward.x+(extent(ward)%1),z:ward.z+extent(ward)+1})
g.fight(h,ward,.05)
assert.equal(s.phase,'mages')
assert.equal(m.filter(a=>a.foe===h.id).length,4)
assert(!s.allowed(h,m[1]))
r.step(2.6)
for(const i of [0,2,3,4])g.die(m[i],h)
assert.equal(s.phase,'break')
assert(!iceAccess(g,-13,-865,true))
r.step(.8)
assert.equal(s.living(),0)
assert(iceAccess(g,-13,-865,true))
r.step(1.9)
assert.equal(s.phase,'ice')
assert.equal(s.living(),31)
assert(s.allowed(h,r.vesper))
g.die(r.vesper,h)
assert.equal(s.phase,'open')
assert.equal(s.living(),0)
console.log('Prison waves, membership and Icefall clearance passed')
