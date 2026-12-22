import assert from 'node:assert/strict'
import {Game} from './game.js'
import {miningNodes,miningCommand,tickMining,miningData} from './mining.js'
import {gridSweep,nearestGrid,pathTo,clearLine} from './navigation.js'
import {restoreGrid} from './grid-save.js'
const bad=[]
for(const {x,z,id} of miningNodes){
 const p=nearestGrid(null,x,z)
 if(!p||Math.max(Math.abs(p.x-x),Math.abs(p.z-z))>3.2||!clearLine(x,z,p.x,p.z)||gridSweep(null,x,z,x,z))bad.push(id)
}
console.log('nodes',miningNodes.length,'bad',bad.length,bad.slice(0,6))
for(const shared of [false,true]){
 const g=Object.assign(Object.create(Game.prototype),{shared,resourceRealm:{},...miningData(),energy:100,worldTick:1,actors:null})
 const h=g.hero={id:1,hp:15,bag:[],x:-7.5,z:-1.5}
 restoreGrid(h)
 console.log('restored',h.x,h.z)
 assert(gridSweep(h,h.x,h.z,h.x,h.z))
 for(const [x,z,n,dx,dz,steps] of [[-8.5,-1.5,1,1,0,0],[-8.5,-1.5,2,1,0,0],[-9.5,-1.5,2,1,0,1],[-57.5,-93.5,1,1,1,0]]){
   Object.assign(h,{x,z})
   g.worldTick++
   g.step(h,{x:x+dx,z:z+dz},1,.6,true,null,n)
   assert.equal(h.tileTrail.length,steps)
 }
 const route=pathTo(-8.5,-1.5,-5.5,-1.5,false,false,192,h)
 console.log('route',route)
 assert.deepEqual(route.at(-1),{x:-5.5,z:-1.5})
 assert(route.every(p=>Math.hypot(p.x+7,p.z+1.5)>1))
 Object.assign(h,{x:-8.5,z:-1.5})
 assert(miningCommand(g,'mine','west'),g.miningStatus)
 tickMining(g,3.2,()=>0)
 assert.equal(g.mineXP,10)
 assert(!miningCommand(g,'mine','west'))
 assert.match(g.miningStatus,/depleted/)
 assert(!gridSweep(h,-8.5,-1.5,-7.5,-1.5))
 console.log({shared,xp:g.mineXP})
}
assert.deepEqual(bad,[])
