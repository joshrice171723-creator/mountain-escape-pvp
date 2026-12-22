import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {rulesVersion} from './grid-version.js'
const realm=new Realm(),g=realm.join('p1','Runner')
Object.assign(g.hero,{x:2,z:118,galleryY:5,yaw:Math.PI/2})
let now=0,poll
globalThis.document={querySelector:()=>({style:{}}),hidden:false}
globalThis.location={protocol:'http:',hash:''}
globalThis.performance={now:()=>now,timeOrigin:0}
globalThis.setTimeout=fn=>{poll=fn}
globalThis.clearTimeout=()=>{}
globalThis.fetch=async path=>{
 const tick=Math.floor(now/600)
 const state={...structuredClone(realm.snapshot('p1')),rulesVersion,worldTick:tick,simAt:tick*600}
 return {ok:true,json:async()=>path==='/join'?{controller:'mock',state}:state}
}
const {connect}=await import('./online.js')
const client=await connect()
let x=2,flat=0,jump=0
for(now=0;now<=5400;now+=20){
 if(now&&now%600===0&&now<=4800){g.running=true;g.energy=100;g.walk(45,118);g.tick(.6,false)}
 if(now&&now%200===0)await poll()
 client.update()
 const next=client.hero.gridPose?.x??client.hero.x
 if(now>600&&now<=5200&&next===x)flat++
 jump=Math.max(jump,next-x)
 assert(next>=x-.0001)
 x=next
}
console.log({flat,jump,x,server:g.hero.x})
assert(flat<=2&&jump<.2&&x>32)
const {galleryPose}=await import('./prediction.js')
const {Game}=await import('./game.js')
const {makeAlderwatch}=await import('./alderwatch-body.js')
const {stridePhase}=await import('./motion-phase.js')
const {Vector3}=await import('three')
const rig=makeAlderwatch(),ankle=rig.root.children[0].skeleton.getBoneByName('Left foot')
for(const running of [false,true]){
 const solo=new Game({server:true})
 solo.rivals=[];solo.actors=[solo.hero];solo.bot=()=>{}
 Object.assign(solo.hero,{x:2,z:118,galleryY:5})
 solo.running=running;solo.energy=100
 solo.walk(45,118)
 let last=2,phase=0
 const heights=[]
 for(let i=0;i<120;i++){
   solo.update(i?.02:.6)
   const pose=galleryPose(solo.hero,solo.galleryStride,solo.worldTick,solo.debtMs)
   assert(pose)
   const distance=pose.x-last
   if(i)assert(distance>0&&distance<.15)
   last=pose.x
   phase+=stridePhase(distance,true,running)
   rig.update({moving:true,reviewPace:1,reviewGait:phase,dt:.02,running,equipped:{armor:'plate8',legs:'legs8'}})
   rig.root.updateMatrixWorld(true)
   heights.push(new Vector3().setFromMatrixPosition(ankle.matrixWorld).y)
 }
 const lift=Math.max(...heights)-Math.min(...heights)
 assert(lift>.1)
 console.log({running,lift,last})
}
