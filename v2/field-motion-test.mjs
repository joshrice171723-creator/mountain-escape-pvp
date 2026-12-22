import {strict as assert} from 'node:assert'
import {fieldLayouts,fieldTiers} from './field-courses.js'
import {fieldSurface,fieldMotion,drawField,fieldReceipt} from './field-motion.js'
import {Game} from './game.js'
import {elevation} from './passes.js'
import {activeCourse,courseStep} from './circuits.js'
import {agilityThreshold} from './district-agility.js'
import {walkable} from './navigation.js'
import {requiredLevel} from './district-high-gates.js'
const close=(a,b)=>assert(Math.abs(a-b)<1e-5,a+' vs '+b)
let samples=0
const gestures=new Set()
for(const layout of fieldLayouts)for(const e of layout.edges){
 for(const p of [e.a,e.b]){
   assert(walkable(p.x,p.z))
   assert(requiredLevel(p.x,p.z)<=e.level)
 }
 for(const safe of e.branch?[true,false]:[false]){
  const trip={route:{field:e,safe},ticks:e.ticks+(safe?6:0),start:e.a}
  const r=fieldReceipt(trip)
  let prev
  for(let j=0;j<=trip.ticks*30;j++){
    const t=j/(trip.ticks*30)
    r.tick=Math.floor(j/30)
    const p=drawField(r,(j%30)/30,elevation)
    assert(Number.isFinite(p.x+p.z+p.y+p.phase+p.yaw))
    const actual=fieldMotion(e,t,safe,elevation)
    for(const key of ['x','z','y','yaw','phase'])close(p[key],actual[key])
    if(prev)assert(Math.hypot(p.x-prev.x,p.y-prev.y,p.z-prev.z)<.24,e.id+' '+e.slot+' discontinuity')
    prev=p
    gestures.add(p.pose)
    if(!j||j===trip.ticks*30){
      const landing=!j?e.a:e.b
      close(p.x,landing.x);close(p.z,landing.z);close(p.y,elevation(landing.x,landing.z)+landing.height)
    }
    const v=(j/30-e.runTicks)/(trip.ticks-e.runTicks)
    if(v<0)assert(p.runUp&&p.pose==='stride'&&p.u===0)
    if(!v){
      close(p.x,e.takeoff.x);close(p.z,e.takeoff.z)
      assert(Math.hypot(p.x-e.a.x,p.z-e.a.z)>1.99)
    }
    if(v>=0&&e.type==='posts'&&Number.isInteger(v*4))close(p.y,fieldSurface(e,v,0,elevation).y)
    if(['wheel','fire'].includes(e.type)&&v>.32&&v<.68)close(p.u,.5)
    if(t===.5&&!safe){
      const fallen=drawField({...r,fell:true},1,elevation)
      assert.equal(fallen.pose,'fall')
      close(fallen.y,elevation(fallen.x,fallen.z)+.04)
    }
    samples++
  }
 }
}
const g=new Game({server:true})
g.rivals=[];g.actors=[g.hero]
for(const c of fieldTiers){
  const start='lap:'+c.id+':0'
  Object.assign(g.hero,c.points[0],{hp:50,dead:0})
  delete g.hero.shortcutY
  g.circuit=null;g.agilityXP=agilityThreshold(c.level);g.agilityLevel=c.level
  assert.equal(activeCourse(g,c.id),c)
  assert(!courseStep(g,start+':t'+c.level+':safe',elevation))
  assert(!courseStep(g,start+':t999',elevation))
  const next=fieldTiers.find(n=>n.id===c.id&&n.level>c.level)
  if(next){
    assert(!g.useShortcut(start+':t'+next.level))
    g.agilityXP=agilityThreshold(next.level)-1
    g.agilityLevel=next.level-1
  }
  g.agilityRewards={}
  assert(g.useShortcut(start))
  while(g.shortcut)g.tickShortcut(.6)
  if(next)assert.equal(g.agilityLevel,next.level)
  assert.equal(activeCourse(g,c.id),c)
  assert(!g.useShortcut(start))
  const second='lap:'+c.id+':1'
  assert(!g.useShortcut(second+':t'+c.level))
  delete g.hero.shortcutY
  assert(!g.useShortcut(second))
  g.circuit=null;Object.assign(g.hero,c.points[0])
  g.agilityXP=agilityThreshold(99);g.agilityLevel=99
  assert(g.useShortcut(start+':t'+c.level))
  while(g.shortcut)g.tickShortcut(.6)
  assert.equal(activeCourse(g,c.id),c)
  assert(g.useShortcut(second))
  g.walk(g.hero.x+1,g.hero.z)
  assert(!g.shortcut&&!g.circuit&&g.hero.shortcutY==null)
  g.goal=null
}
console.log(samples,'samples across',fieldLayouts.reduce((v,l)=>v+l.edges.length,0),'obstacles;',gestures.size,'poses; tier locks, ground skips, older routes, voluntary exits passed')

// A queued input is accepted at a tick boundary. The first pose is the
// takeoff point, including when the server drains several inputs at once.
import {enqueue} from './gameplay-clock.js'
for(const c of fieldTiers){
 const game=new Game({server:true})
 game.actors=[game.hero];game.rivals=[]
 game.agilityXP=agilityThreshold(99);game.agilityLevel=99
 Object.assign(game.hero,c.points[0])
 for(const [i,e] of c.items.entries()){
  const id='lap:'+c.id+':'+i+(i?'':':t'+c.level)
  enqueue(game,'useShortcut',()=>assert(game.useShortcut(id),id),1+(game.worldTick||0))
  game.update(.6)
  const trip=game.shortcut,first=fieldReceipt(trip)
  assert.equal(first.tick,0,'first fraction missing at '+id)
  close(game.hero.x,e.a.x);close(game.hero.z,e.a.z)
  const p=drawField(first,0,elevation)
  close(p.x,e.a.x);close(p.z,e.a.z)
  for(let j=1;j<=e.ticks;j++)game.update(.6)
  assert(!game.shortcut)
  close(game.hero.x,e.b.x);close(game.hero.z,e.b.z)
 }
}
console.log('All 15 queued laps start at the takeoff point and preserve the advertised duration')

// An animal on the ground below a raised spire is not on the spire.
{
 const c=fieldTiers.find(c=>c.level===95),i=7
 const g=new Game({server:true}),a=c.items[i].a,b=c.items[i].b
 g.agilityXP=agilityThreshold(99);g.agilityLevel=99
 g.actors=[g.hero];g.rivals=[]
 const unit={x:b.x,z:b.z,species:'wolf',hp:1}
 const begin=()=>{
   Object.assign(g.hero,a,{shortcutY:elevation(a.x,a.z)+a.height})
   g.circuit={key:'signal',tier:95,index:i}
   return g.useShortcut('lap:signal:7')
 }
 assert(begin())
 g.actors.push(unit)
 while(g.shortcut)g.tickShortcut(.6)
 assert.equal(g.circuit?.index,i+1,'ground patrol cancelled raised landing')
 assert(begin())
 g.finishShortcut(false)
 unit.shortcutY=elevation(b.x,b.z)+b.height
 assert(!begin(),'occupied upper landing')
 assert(g.shortcutBlocked(b.x,b.z,1.45),'ordinary landings retain their occupancy rule')
 console.log('Cloudstep spire 8 clears ground patrol and respects upper-level occupancy')
}

for(const c of fieldTiers.filter(c=>c.id==='bell')){
 const end=c.items.at(-1)
 assert.equal(end.type,'dismount')
 assert.equal(end.b.height,0)
 assert(Math.hypot(end.b.x-c.points[0].x,end.b.z-c.points[0].z)>3)
 const at=t=>fieldMotion(end,(end.runTicks+(end.ticks-end.runTicks)*t)/end.ticks,false,elevation)
 assert.equal(at(.5).pose,'vault')
 assert(at(.3).y>at(0).y+.4)
 assert(at(.6).y>at(.9).y&&at(.9).y>at(1).y)
 close(at(1).y,elevation(end.b.x,end.b.z))
}
console.log('Four Alderwatch tiers finish with a jump onto the paving, clear of the start')
