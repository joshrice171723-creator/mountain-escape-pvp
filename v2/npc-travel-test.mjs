import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {planRivals} from './npc-roster.js'
import {clearLine} from './navigation.js'
import {tickProspectors} from './mining.js'

const realm=new Realm(null,()=>false,{encounters:true}),s=realm.sim,r=s.roster
// Isolate the planner and real travel steps from unrelated ambient combat.
function advance(seconds){
  for(let i=0;i<seconds*20;i++){
    planRivals(s,.05,clearLine)
    for(const a of s.roster)if(a.returning){s.tickActor(a,.05);s.bot(a,10,.05)}
  }
}
advance(30)
const traveled=r.filter(a=>Math.hypot(a.x-a.origin.x,a.z-a.origin.z)>10).length
const near=r.filter(a=>Math.hypot(a.x,a.z)<16).length
console.log({traveled,near})
assert(traveled>200)
assert(near<=16)
assert(r.every(a=>a.z<0))
const a=r[0]
s.roster=[a]
function reset(x,z){
  Object.assign(a,{x,z,home:{x,z},returning:false,journey:0,route:null,dest:null,review:0,foe:null})
}
reset(1,-5)
Object.assign(a,{gold:111,claimed:100,bankGold:0})
advance(12)
assert.equal(a.bankGold,71)
assert.equal(a.gold,40)
assert(a.z<0)
reset(-53,-84)
Object.assign(a,{interest:'prospecting',claimed:0})
advance(5)
assert.equal(a.task,'mine')
const xp=a.craftXP.mining
for(let i=0;i<100;i++){
  s.tickActor(a,.05)
  tickProspectors(realm,.05,()=>8,()=>0)
}
assert(a.craftXP.mining>xp)
assert(a.bag.includes('ironOre'))
console.log('Travel, banking and mining passed')
