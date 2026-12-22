import assert from 'node:assert/strict'
import {teleportOnMap} from './map-teleport.js'
import {jumpToMap} from './owner-review.mjs'
import {MINE_GATES,mineComponent} from './mines.js'
import {Realm} from './realm.js'
import {nearestGrid} from './navigation.js'
import {soloGame} from './solo-profiles.js'
const storage=new Map()
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}
const realm=new Realm(null,()=>false,{encounters:true})
let tests=0,cross=0
for(const g of [realm.join('p1','Tester'),soloGame()]){
 const h=g.hero,online=h.id==='p1',jump=(x,z)=>online?jumpToMap(realm,g,x,z,true):teleportOnMap(g,x,z,true)
 const exits=MINE_GATES.filter(t=>t.id.startsWith('mine-out'))
 for(const gate of exits){
  const start=nearestGrid(h,gate.x,gate.z)
  const net=mineComponent(start.x,start.z)
  assert.notEqual(net,null)
  const end=Array.from({length:32},(_,i)=>nearestGrid(h,start.x+8*Math.cos(i),start.z+8*Math.sin(i))).find(p=>p&&mineComponent(p.x,p.z)===net&&Math.hypot(p.x-start.x,p.z-start.z)>3)
  assert(end)
  Object.assign(h,start,{hp:99,dead:0,returnGate:gate.id})
  if(!online)h.immortal=false
  g.testImmortal=g.vaultReview=false
  assert(!jump(end.x,end.z))
  if(online)g.vaultReview=true
  else h.immortal=g.testImmortal=true
  for(const other of exits){
   if(mineComponent(other.x,other.z)===net)continue
   Object.assign(h,start)
   assert(jump(other.x,other.z),g.mapTravelMessage)
   assert.equal(mineComponent(h.x,h.z),mineComponent(other.x,other.z))
   if(!online){
    const restored=soloGame().hero
    assert.deepEqual([restored.x,restored.z],[h.x,h.z])
   }
   cross++
  }
  Object.assign(h,start)
  assert(!jump(end.x,-99999))
  assert(jump(end.x,end.z),g.mapTravelMessage)
  assert.equal(h.x,end.x);assert.equal(h.z,end.z);assert.equal(h.returnGate,gate.id)
  if(!online){
   const restored=soloGame().hero
   assert.deepEqual([restored.x,restored.z],[end.x,end.z])
  }
  tests++
 }
}
assert.equal(cross,72)
console.log(cross,'cross-mine jumps and',tests,'mine teleports passed')
