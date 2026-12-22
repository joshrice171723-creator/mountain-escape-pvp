import {walkHeight} from './gallery.js'
import {courtAt} from './duel-venue.js'
import {fields,fieldTier,fieldTiers} from './field-courses.js'
import {fieldMotion} from './field-motion.js'
export const circuits=[...fields,
 {
  id:'yard',name:'Arena Training Court',level:15,deck:0,xp:5,bonus:45,color:0x267da1,
  floors:[0,0,0,0,10,5,5,5,5,0,0,0,0],
  legs:[[14.5,93.5,22.5,93.5],[26.5,93.5,34.5,93.5],[37.5,96.5,37.5,104.5],
    [37.5,112.5,37.5,117.5],[53.5,117.5,53.5,117.5],
    [51.5,117.5,47.5,117.5],[45.5,117.5,41.5,117.5],[39.5,117.5,35.5,117.5],
    [34.5,117.5,34.5,112.5],[34.5,107.5,26.5,107.5],[22.5,107.5,14.5,107.5],[14.5,103.5,14.5,96.5]],
  steps:['Scale the cargo net','Balance on the log','Vault the leather horse','Climb to Floor 3','Descend to Floor 2','Jump the first hurdle','Jump the second hurdle','Jump the last hurdle','Descend to the swing deck','Swing across the rope frame','Hop across the posts','Jump down to the finish'],
  types:['steps','beam','vault','ropeUp','ropeDown','hurdle','hurdle','hurdle','ropeDown','swing','deck','drop'],
  ticks:[9,10,7,13,8,5,5,5,8,10,8,7],risk:[1,6,9]
 },
 {
  id:'balcony',name:'East Balcony Run',level:20,deck:5,xp:6,bonus:57,color:0xa1324a,
  // Keep every obstacle beyond the east staircase (Z 140–152).
  legs:[[58.5,158.5,51.5,158.5],[51.5,162.5,51.5,171.5],[51.5,175.5,51.5,183.5],[51.5,187.5,51.5,195.5],[51.5,199.5,58.5,199.5],[58.5,195.5,58.5,187.5],[58.5,183.5,58.5,174.5],[58.5,170.5,58.5,158.5]],
  steps:['Scale the balcony net','Balance on the oak log','Swing from the trapeze','Cross the narrow log','Leap the gap','Walk the return log','Slide down the ramp','Vault the finish rail'],
  types:['steps','beam','swing','beam','jump','beam','slide','hurdle'],ticks:[14,15,15,16,12,15,14,12],risk:[1,2,4]
 }
]
export const deckAt=(c,i)=>c.floors?.[i]??c.deck
// Floor identity stays independent of the raised walking surface.
export const platformY=y=>y+(y?1.05:1.65)
// Finish on foot. The launch lip and the ground run are separate from the entry stairs.
export const dropPhase=t=>Math.min(1,Math.max(0,(t-.5)/.5))
export function courseHeight(c,i,t){
 if(c.deck==null)return 0
 const y=deckAt(c,i)
 if(c.types[i]==='drop')return (platformY(y)-y)*(1-dropPhase(t))
 if(c.types[i]==='steps')return (platformY(y)-y)*Math.min(1,Math.max(0,(t-.15)/.6))
 if(c.id==='balcony'&&i===7||c.slots?.[i][0].id==='balcony'&&c.slots[i][1]===7)return (platformY(y)-y)*Math.min(1,Math.max(0,(.75-t)/.5))
 return platformY(y)-y
}
export function onCourseFloor(g,c,index=g.circuit?.key===c.id?g.circuit.index:0){
 if(c.deck==null)return g.area===(c.id==='wheel'?'mine':'wild')
 return g.area==='arena'&&!g.flightOfStairs&&(g.hero.galleryY??0)===deckAt(c,index)&&!courtAt(g.hero)
}
// [unlock level, level with no slips, slip percent at unlock]. A tier upgrade
// must never make a familiar log harder. Look up the original physical station.
const slipProfiles={
 yard:[10,20,25],rope:[15,30,30],balcony:[20,35,25]
}
export function slipProfile(c,i){
 if(c.field)return c.items[i]?.profile
 const [source,slot]=c.slots?.[i]??[c,i]
 if(!source.risk?.includes(slot)&&slot!==source.branch)return
 return slipProfiles[source.id==='yard'&&slot>=3&&slot<=8?'rope':source.id]
}
export function fallChance(c,i,level){
 const profile=slipProfile(c,i)
 if(!profile)return 0
 const [unlock,mastered,initial]=profile
 return Math.round(initial*Math.max(0,mastered-Math.max(unlock,level))/(mastered-unlock))
}
export function arenaLanding(g,c,x,z,y=c.deck,index){
 return onCourseFloor(g,c,index)&&!courtAt({x,z})&&(!y||walkHeight(x,z,y)===y)
}
for(const c of circuits){
 if(!c.legs)c.legs=c.nodes.map(([x,z],i)=>[x,z,...c.nodes[(i+1)%c.nodes.length]].map(n=>n+.5))
 c.points=c.legs.map(([x,z])=>({x,z}))
 c.landings=c.legs.map(([,,x,z])=>({x,z}))
 c.nodes=c.points.map(p=>[Math.floor(p.x),Math.floor(p.z)])
}
// Keep one set of physical obstacles. A lap captures its tier at the first click.
const yard=circuits.find(c=>c.id==='yard'),balcony=circuits.find(c=>c.id==='balcony')
function arenaTier(level,bonus,order){
 const slots=order.map(n=>[n<12?yard:balcony,n<12?n:n-12])
 const c={...yard,level,bonus,slots,name:'Arena · '+({10:'Training Court',15:'Rope Relay',20:'Grand Circuit'})[level]}
 for(const key of ['legs','points','landings','steps','types','ticks','nodes'])c[key]=slots.map(([src,i])=>src[key][i])
 c.floors=[...slots.map(([src,i])=>deckAt(src,i)),0]
 c.risk=slots.flatMap(([src,i],j)=>src.risk.includes(i)?[j]:[])
 if(level===10)c.ticks=[13,14,11,15,13,12]
 return c
}
export const arenaTiers=[
 arenaTier(10,35,[0,1,2,9,10,11]),
 arenaTier(15,45,[0,1,2,3,4,5,6,7,8,9,10,11]),
 arenaTier(20,120,[0,1,2,3,4,12,13,14,15,16,17,18,19,5,6,7,8,9,10,11])
]
export function activeCourse(g,id){
 if(id!=='yard')return fieldTier(id,g.circuit?.key===id?g.circuit.tier??g.agilityLevel:g.agilityLevel)??circuits.find(c=>c.id===id)
 const level=g.circuit?.key==='yard'?g.circuit.tier??g.agilityLevel:g.agilityLevel
 return arenaTiers[level>=20?2:level>=15?1:0]
}
export const near=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
export function needsApproach(g,c,i){
 const run=g.circuit
 return c.deck!=null&&i>0&&run?.key===c.id&&run.index===i&&!run.atEntry&&
   g.hero.shortcutY!=null&&near(g.hero,c.landings[i-1])<.05&&near(c.points[i],c.landings[i-1])>.05
}
export function courseStep(g,id,floor){
 const [,key,index,option]=id.split(':')
 const explicit=option?.startsWith('t')
 if(explicit&&(index!=='0'||g.circuit))return null
 const c=explicit?fieldTiers.find(f=>f.id===key&&'t'+f.level===option):activeCourse(g,key),i=Number(index),h=g.hero
 if(!c||!Number.isInteger(g.agilityLevel)||!Number.isInteger(i)||!c.points[i]||g.agilityLevel<c.level||!onCourseFloor(g,c,i))return null
 const run=g.circuit
 if(i!==(run?.key===key?run.index:0))return null
 if(c.field&&i&&(near(h,c.points[i])>.05||h.shortcutY==null||
   Math.abs(h.shortcutY-floor(h.x,h.z)-c.items[i].a.height)>.06))return null
 // A raised approach is only valid from the exact landing earned on this lap.
 const approach=needsApproach(g,c,i)
 if(!approach&&near(h,c.points[i])>1.45)return null
 const safe=option==='safe'
 if(id!=='lap:'+key+':'+i+(approach?':approach':safe?':safe':explicit?':'+option:'')||safe&&i!==c.branch)return null
 const a=c.points[i],b=c.landings[i],type=safe?'deck':c.types[i]
 const deck=deckAt(c,i),arrival=deckAt(c,i+1)
 if(type==='drop'&&(h.shortcutY==null||Math.abs(h.shortcutY-platformY(deck))>.01))return null
 const path=[]
 if(c.field){
   for(let j=0;j<=40;j++){
     const p=fieldMotion(c.items[i],j/40,safe,floor)
     path.push([p.x,p.z,p.y])
   }
 }else if(deck!==arrival){
   if(!arenaLanding(g,c,b.x,b.z,arrival,i))return null
   // Clear the lip before moving vertically. The rope hangs outside both slabs.
   const edge=112.5,up=arrival>deck
   for(let j=0;j<=40;j++){
    const t=j/40,v=Math.min(1,Math.max(0,(t-(up?0:.25))/(up||!arrival ? .75 : .5)))
    const out=Math.min(1,t*4),into=Math.max(0,t*4-3)
    const z=a.z+(edge-a.z)*out+(b.z-edge)*into
    const ledge=up?into:out
    path.push([a.x,z,platformY(deck)+(platformY(arrival)-platformY(deck))*v+.85*Math.sin(Math.PI*ledge)+(arrival&&!up ? .85*Math.sin(Math.PI*into):0)])
   }
 }else
 for(let j=0;j<=20;j++){
   const t=j/20,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t
   if(c.deck!=null&&!arenaLanding(g,c,x,z,deck,i))return null
   path.push([x,z,(deck??floor(x,z))+courseHeight(c,i,t)+trainingHeight(type,t)])
 }
 return {id,deck,arrival,approach,field:c.items?.[i],tier:c.level,risk:safe?0:fallChance(c,i,g.agilityLevel),circuit:key,index:i,choice:i===c.branch,safe,type,level:c.level,name:safe?c.safe:c.steps[i],action_s:(c.ticks[i]+(safe?6:0))*.6,
   travel_XZY:path,landing_diameter_u:2.9,animation_overhead_s:.35}
}
// Each short transfer has one or two open jumps. Long transfers use the castle floor.
export function approachSample(distance,base,from,to,t){
 if(distance>10){
   const edge=Math.min(1,Math.min(t,1-t)*distance/3.5)
   const y=(t<.5?from:to)-base
   return {height:base+y*(1-edge)+.78*4*edge*(1-edge),pose:edge<1&&y>0?'vault':'stride',phase:edge}
 }
 const hops=Math.ceil(distance/5),phase=(t*hops)%1
 return {height:from+(to-from)*t+Math.min(.94,distance/hops*.22)*4*phase*(1-phase),pose:'vault',phase}
}
export function trainingHeight(type,t){
 if(type==='drop'){
  const u=dropPhase(t)
  return 4.4*u*(1-u)
 }
 if(type==='steps')return 0
 if(type==='swing')return Math.sin(Math.PI*t)*(.12+1.02*Math.cos(Math.PI*t)**2)
 if(type==='deck')return .52*Math.abs(Math.sin(5*Math.PI*t))
 if(type==='beam')return Math.min(.94,t*7.52,(1-t)*7.52)
 if(type==='hurdle'||type==='vault'||type==='jump'){
   const u=Math.max(0,1-Math.abs(2*t-1)*1.55)
   return (type==='hurdle'?1.06:1.38)*u*(2-u)
 }
 return drillHeight(type,t)
}
export function drillHeight(type,t){
 const a=Math.sin(Math.PI*t)
 if(type==='steps')return Math.min(1.05,2.6*t,3.6*(1-t))
 if(type==='beam')return Math.min(.69,4*t,4*(1-t))
 if(type==='deck')return .43*a+.18*Math.abs(Math.sin(5*Math.PI*t))
 if(type==='slide')return Math.min(3*t,1.4*(1-t))
 if(type==='swing')return .68*a+.48*Math.sin(2*Math.PI*t)**2
 return 1.13*a
}
export function updateCircuit(g){
 const r=g.circuit
 if(!r||g.shortcut?.route.circuit)return
 const c=activeCourse(g,r.key)
 if((c?.field||c?.deck!=null)&&!g.shortcut&&(!onCourseFloor(g,c)||near(g.hero,r.atEntry?c.points[r.index]:c.landings[r.index-1])>.12||g.goal||g.dx||g.dz)){
   g.circuit=null
   delete g.hero.shortcutY
   g.log('You left the course. Return to the start.')
   return
 }
 const a=c?.landings[r.index-1],b=c?.points[r.index],h=g.hero
 if(!a||!b||!h.hp||h.dead||g.shortcut||!onCourseFloor(g,c)){
   g.circuit=null
   return
 }
 // Progress survives the run between stations, but not leaving the approach.
 const dx=b.x-a.x,dz=b.z-a.z
 const t=Math.max(0,Math.min(1,((h.x-a.x)*dx+(h.z-a.z)*dz)/(dx*dx+dz*dz||1)))
 if(Math.hypot(h.x-a.x-t*dx,h.z-a.z-t*dz)>(c.floors?5:3)){
   g.circuit=null
   g.log('You left the course. Return to the start.')
 }
}
export function awardStation(g,r,levelFor){
 const c=r.field?fieldTier(r.circuit,r.tier):activeCourse(g,r.circuit),index=r.index+1,complete=index===c.steps.length
 const seconds=(g.courseTicks*.6).toFixed(1)
 // Persist the furthest paid station across interruptions until this lap closes.
 const paid=g.agilityRewards['lap:'+c.id]||0
 const xp=Math.min(192080-g.agilityXP,(index>paid?c.xp:0)+(complete?c.bonus:0))
 if(complete)delete g.agilityRewards['lap:'+c.id]
 else g.agilityRewards['lap:'+c.id]=Math.max(index,paid)
 const oldLevel=g.agilityLevel
 g.agilityXP+=xp
 g.agilityLevel=levelFor(g.agilityXP)
 for(const next of fieldTiers)if(next.level>oldLevel&&next.level<=g.agilityLevel)
   g.log('Agility '+next.level+' · '+next.subtitle+' unlocked at '+fields.find(f=>f.id===next.id).name+'.')
 g.circuit=complete?null:{key:c.id,index,tier:c.level}
 g.log(c.name+' · '+(complete?'Lap complete · '+seconds+' s':index+'/'+c.steps.length)+(xp?' · +'+xp+' Agility XP':g.agilityLevel===99?' · Maximum level':' · Already credited'))
}
