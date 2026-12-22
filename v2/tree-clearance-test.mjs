import assert from 'node:assert/strict'
import {Game} from './game.js'
import {pilotTrees} from './pilot-ground.js'
import {blockingTree,clearLine} from './navigation.js'
const g=new Game({server:true,shared:true})
g.running=true
g.rivals=[]
g.botBudget=null
let count=0
for(const t of pilotTrees){
  const {x,z}=t
  if(z>-60||z< -850||blockingTree(x,z)!==t)continue
  const start={x:x-2,z},goal={x:x+2,z}
  if(![1.5,-1.5].every(d=>clearLine(x-2,z,x-2,z+d)&&clearLine(x-2,z+d,x+2,z+d)&&clearLine(x+2,z+d,x+2,z)))continue
  assert(!clearLine(x-2,z,x+2,z))
  for(const mode of ['player','wolf','manual']){
    const a=mode==='wolf'?{...g.hero,id:'beast',species:'wolf',home:start}:g.hero
    Object.assign(a,start,{route:null,upper:false,towerY:undefined,root:0,energy:100,hp:100})
    g.actors=[a]
    const manual=mode==='manual'
    for(let i=0;i<100&&a.x<goal.x-.05;i++){
      g.step(a,manual?{x:a.x+1,z}:goal,manual?0:3.6,.05,manual)
      assert(Math.hypot(a.x-x,a.z-z)>=t.walkRadius-.001,mode+' penetrated '+t.name)
    }
    assert(a.x>=goal.x-.05,mode+' stalled '+JSON.stringify([t.name,x,z,a.x,a.z]))
  }
  if(++count===30)break
}
assert.equal(count,30)
console.log(count*3,'tree crossings passed')
