import assert from 'node:assert/strict'
import {teleportOnMap} from './map-teleport.js'
import {jumpToMap} from './owner-review.mjs'
import {DUNGEONS,dungeonFloor} from './dungeons.js'
import {Realm} from './realm.js'
import {nearestGrid} from './navigation.js'
import {soloGame} from './solo-profiles.js'
globalThis.localStorage={getItem(){return null},setItem(){}}
const realm=new Realm(null,()=>false,{encounters:true})
let tests=0
for(const g of [realm.join('p1','Tester'),soloGame()]){
 const h=g.hero,online=h.id==='p1',jump=(x,z)=>online?jumpToMap(realm,g,x,z,true):teleportOnMap(g,x,z,true)
 for(const d of DUNGEONS)for(const floor of new Set(d.deckTiles.map(t=>t.floor))){
  const spots=d.deckTiles.filter(t=>t.floor===floor).map(t=>nearestGrid(h,t.x,t.z)).filter(p=>p&&dungeonFloor(p.x,p.z)===floor)
  const start=spots[0],end=spots.find(p=>Math.hypot(p.x-start.x,p.z-start.z)>4)
  assert(end,d.name+floor)
  const run=g.run={d,monsters:[],seals:['test']};Object.assign(h,start,{hp:99,dead:0,returnGate:d.gateId,root:2})
  if(!online)h.immortal=false;g.testImmortal=g.vaultReview=false;g.combatTimer=10
  assert(!jump(end.x,end.z))
  if(online)g.vaultReview=true
  else h.immortal=g.testImmortal=true
  assert(!jump(end.x,-99999))
  const other=DUNGEONS[(d.index+1)%9].entry
  assert(!jump(other.x,other.z))
  assert(jump(end.x,end.z),d.name+' '+floor+' '+g.mapTravelMessage)
  assert.equal(g.run,run);assert.equal(h.returnGate,d.gateId);assert.equal(h.x,end.x);assert.equal(h.z,end.z)
  tests++
 }
}
console.log(tests,'floor teleports passed')
