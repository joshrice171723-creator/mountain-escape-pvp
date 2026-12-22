import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {walkable} from './navigation.js'
import {iceAccess} from './ice-access.js'
const r=new Realm(null,()=>false,{encounters:true,iceMembers:new Set(['p1','p2'])})
const a=r.join('p1','One'),b=r.join('p2','Two'),guest=r.join('p3','Three'),v=r.vesper
const now=Date.now()
Date.now=()=>now
assert(walkable(v.x,v.z))
assert.deepEqual([v.x,v.z,v.level],[-13,-865,160])
for(const g of [a,b,guest])Object.assign(g.hero,{x:-13,z:-895.9})
assert(!iceAccess(a,-13,-896,true))
a.die(v,a.hero)
assert.equal(r.snapshot('p2',0,false).icefallSeconds,60)
assert(iceAccess(b,-13,-896,true))
assert(!iceAccess(guest,-13,-896,true))
b.running=true
b.walk(-13,-977)
for(let i=0;i<450&&b.hero.z> -976;i++)b.tick(.05,false)
assert(b.hero.z< -976,'failed corridor '+b.hero.z)
Date.now=()=>now+59999
assert(iceAccess(a,-13,-896,true))
Date.now=()=>now+60000
assert(!iceAccess(a,-13,-896,true))
assert.equal(r.snapshot('p1',0,false).icefallSeconds,0)
console.log('Vesper, shared 60-second gate, full member passage, guest denial and expiry passed')
