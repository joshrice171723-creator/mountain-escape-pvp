import {agilityThreshold} from './district-agility.js'
import assert from 'node:assert/strict'
import {Game} from './game.js'
import {Realm} from './realm.js'
const realm=new Realm()
for(const g of [new Game({server:true}),realm.join('p1','Runner')]){
 const h=g.hero
 g.actors=[h];g.rivals=[]
 const tick=()=>g.tick(.6,false)
 Object.assign(h,{x:37.5,z:118.5,galleryY:5})
 g.agilityLevel=14
 const hurdle='lap:yard:6:practice'
 assert(!g.tryObstacle(hurdle))
 g.agilityLevel=15;g.agilityXP=agilityThreshold(15)
 assert(!g.tryObstacle('lap:yard:6'))
 assert(!g.tryObstacle(hurdle))
 assert(!g.useShortcut(hurdle))
 delete h.galleryY
 Object.assign(h,{x:17.5,z:98.5})
 assert(!g.tryObstacle(hurdle))
 assert(g.tryObstacle('lap:yard:0'))
 const dest=g.goal
 assert(g.tryObstacle('lap:yard:0'));assert.equal(dest,g.goal)
 for(let i=0;i<15&&!g.shortcut;i++)tick()
 assert.equal(g.shortcut?.id,'lap:yard:0')
 for(let i=0;i<25;i++)tick()
 assert.equal(g.circuit?.index,1)
 assert(h.shortcutY>1)
 assert(!g.tryObstacle('lap:yard:0'))
 g.walk(18.5,95.5);tick()
 assert.equal(g.circuit,null)
 assert.equal(h.shortcutY,undefined)
 for(const keyboard of [false,true]){
   Object.assign(h,{x:14.5,z:93.5})
   g.goal=h.route=null
   const before=g.agilityXP
   assert(g.tryObstacle('lap:yard:0'))
   tick();tick();tick()
   assert(g.shortcut)
   g.move(0,0)
   assert(g.shortcut)
   if(keyboard)g.move(0,1)
   else g.walk(17.5,98.5)
   assert(!g.shortcut&&!g.circuit)
   const z=h.z
   tick()
   assert(h.z>z,'walk must move on the cancellation tick')
   assert.equal(g.agilityXP,before)
   assert.equal(h.shortcutY,undefined)
   g.move(0,0)
 }
 g.gold=4
 assert(!g.petDragon())
 g.gold=10
 assert(g.petDragon())
 g.walk(18.5,95.5)
 for(let i=0;i<12;i++)tick()
 assert.equal(g.gold,10)
 assert(g.petDragon());assert(g.petDragon())
 for(let i=0;i<18;i++)tick()
 assert.equal(g.gold,5)
 assert.equal(g.events.filter(e=>e.type==='dragonPet').length,1)
}
console.log('Solo and Realm approach, blocked replay, floor, level, cancellation and single payment passed')
