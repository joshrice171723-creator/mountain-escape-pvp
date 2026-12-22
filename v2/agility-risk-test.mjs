import assert from 'node:assert/strict'
import {fieldTiers} from './field-courses.js'
import {Game} from './game.js'
import {Realm} from './realm.js'
import {circuits,arenaTiers,deckAt,fallChance,courseStep,platformY} from './circuits.js'
import {agilityThreshold} from './district-agility.js'
import {elevation} from './passes.js'
import {requiredLevel} from './district-high-gates.js'
import {walkable} from './navigation.js'
const [bell,wheel,signal,,balcony]=circuits
for(const c of fieldTiers){
 const failure=1-c.items.reduce((p,e,i)=>p*(1-fallChance(c,i,c.level)/100),1)
 assert(Math.abs(failure-.66)<.02,c.name+' '+failure)
 for(let i=0;i<c.items.length;i++){
  for(let lv=c.level;lv<99;lv++)assert(fallChance(c,i,lv+1)<=fallChance(c,i,lv))
  assert.equal(fallChance(c,i,99),0)
 }
}
const cases=[[bell,1,1,13,42],[bell,4,1,13,42],[wheel,3,30,45,30],[signal,4,55,75,24],
 [arenaTiers[0],1,10,20,25],[arenaTiers[1],6,15,30,30],[balcony,1,20,35,25]]
for(const [c,i,min,max,rate] of cases){
 assert.equal(fallChance(c,i,min),rate)
 for(let level=min+1;level<=max;level++)assert(fallChance(c,i,level)<fallChance(c,i,level-1))
 assert.equal(fallChance(c,i,max),0);assert.equal(fallChance(c,i,99),0)
}
for(const tier of arenaTiers)for(const [i,[source,slot]] of tier.slots.entries())
 for(let level=tier.level;level<=99;level++)assert.equal(fallChance(tier,i,level),fallChance(source,slot,level))
const rand=Math.random
const realm=new Realm(null,()=>false,{encounters:true})
let rolls=0
for(const g of [new Game({server:true}),realm.join('p1','Runner')]){
 const h=g.hero
 for(const point of signal.points){
   assert(walkable(point.x,point.z));assert.equal(requiredLevel(point.x,point.z),55)
   assert(!g.shortcutBlocked(point.x,point.z,1.45))
 }
 for(const [c,i,min,max,rate] of cases){
   for(const lv of [min,Math.floor((max+min)/2),max,99]){
     g.agilityLevel=lv;g.agilityXP=agilityThreshold(lv)
     let slips=0
     for(let n=0;n<100;n++){
       g.circuit={key:c.id,index:i,tier:c.level}
       Object.assign(h,c.points[i],{hp:1,root:0,dead:0})
       delete h.galleryY
       if(deckAt(c,i))h.galleryY=deckAt(c,i)
       if(c.field)h.shortcutY=elevation(h.x,h.z)+c.items[i].a.height
       if(c.deck!=null)h.shortcutY=platformY(deckAt(c,i))
       const id='lap:'+c.id+':'+i
       assert(g.useShortcut(id),id+' '+lv)
       if(c.branch===i)assert(!g.useShortcut(id+':safe'))
       const trip=g.shortcut
       try{
         Math.random=()=>(n+.5)/100
         while(trip.elapsed<.55*trip.route.action_s&&!trip.fell)g.tickShortcut(.6)
         if(!trip.fell&&!trip.balanceChecked&&trip.route.risk)g.tickShortcut(.6)
       }finally{Math.random=rand}
       if(trip.fell)slips++
       assert.equal(h.hp,1)
       g.finishShortcut(false)
       rolls++
     }
     assert.equal(slips,Math.round(rate*Math.max(0,max-lv)/(max-min)),c.id+' '+lv)
   }
 }
 for(const c of arenaTiers){
   delete h.galleryY
   const i=c.points.length-1,id='lap:yard:'+i
   g.circuit=null
   Object.assign(h,c.points[0],{hp:50})
   g.agilityLevel=c.level;g.agilityXP=agilityThreshold(c.level)
   assert(!g.tryObstacle(id));assert(!g.useShortcut(id))
   g.circuit={key:'yard',index:i,tier:c.level}
   Object.assign(h,c.points[i])
   delete h.shortcutY
   assert(!g.useShortcut(id),'cannot start jump from below')
   h.shortcutY=platformY(0)
   const route=courseStep(g,id,elevation)
   assert.equal(route.type,'drop')
   assert.equal(route.travel_XZY[10][2],platformY(0))
   assert(route.travel_XZY[13][2]>platformY(0))
   assert.equal(route.travel_XZY.at(-1)[2],0)
   assert(g.useShortcut(id));const poses=new Set()
   while(g.shortcut){g.tickShortcut(.6);poses.add(h.logPose)}
   assert(poses.has('vault')&&poses.has('stride'))
   assert.equal(h.x,c.points[0].x);assert.equal(h.z,c.landings[i].z);assert.equal(h.z,96.5)
   assert.equal(h.shortcutY,undefined)
   assert(!g.tryObstacle(id))
 }
}
console.log('Solo + Realm:',rolls,'stratified slip checks, 1 HP floor, mastered obstacles, summit pads and all one-way finishes passed')

