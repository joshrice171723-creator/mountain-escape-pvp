import {shortcuts,ascents,mountainRoutes} from './pilot-ground.js'
import {playableTrail} from './district-agility.js'
import {cloudCrossings} from './district-cloud.js'
import {stairTransfers} from './district-stair-transfer.js'
import {GLIDER,FLIGHTS} from './glider.js'
import {ICE_CORRIDOR} from './ice-gates.js'
import {walkable,clearLine,pathTo} from './navigation.js'
import {requiredLevel} from './district-high-gates.js'
import data from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}

const point=([x,z])=>({x,z})
const center=p=>({x:Math.floor(p.x)+.5,z:Math.floor(p.z)+.5})
// Only use the original landing pad. Never resolve a blocked pad across a wall,
// a membership boundary, or a summit gate.
export function shortcutLanding(x,z){
  const tile=center({x,z})
  let nearest=null, distance=1.5
  for(const dx of [0,-1,1])for(const dz of [0,-1,1]){
    const u=tile.x+dx,v=tile.z+dz,d=Math.hypot(x-u,z-v)
    if(d>=distance || (z<=-896)!==(v<=-896) || (z< -1320)!==(v< -1320))continue
    if(requiredLevel(x,z)!==requiredLevel(u,v)||!walkable(u,v)||!clearLine(x,z,u,v))continue
    nearest={x:u,z:v}
    distance=d
  }
  return nearest
}

// Display and planning metadata only. Never execute a transition from an
// overlay row. The game rechecks the live actor, entry pad and reservation.
// Sum steps before rounding. A manual transition consumes its own whole ticks.
import {ticks as gameplayTicks} from './gameplay-clock.js'
export const linkTicks=seconds=>Math.max(1,gameplayTicks(seconds))
export const travelTicks=(steps,running=true)=>Math.ceil(steps/(running?2:1))
export function travelTime(legs,running=true){
  let steps=0,ticks=0
  for(const leg of legs){
    if(leg.manual){
      ticks+=travelTicks(steps,running)+linkTicks(leg.seconds)
      steps=0
    }else steps+=leg.steps
  }
  return Number(((ticks+travelTicks(steps,running))*.6).toFixed(1))
}
export const gridLinks=[]
function link(id,kind,name,from,to,level,seconds,both,manual,points=[from,to]){
  const members=points.some(p=>p.z<=-896)
  const fire=points.some(p=>p.z< -1320)
  const ticks=manual?linkTicks(seconds):0
  const record={id,kind,name,from,to,level,ticks,seconds:manual?Number((ticks*.6).toFixed(1)):seconds,manual,members,fire,points,oneWay:!both}
  gridLinks.push(record)
  if(both)gridLinks.push({...record,id:id+':return',from:to,to:from,
    level:kind==='trail'?0:level,points:points.slice().reverse()})
}
for(const r of [...shortcuts,...ascents,...mountainRoutes,...cloudCrossings]){
  const points=r.travel_XZY.map(point)
  link(r.id,r.kind||'shortcut',r.name,points[0],points.at(-1),r.level,r.action_s,r.direction==='Both',true,points)
}
for(const {index,foot,top} of stairTransfers)
  link('tower:'+index,'stairs','Tower stairs',foot,top,0,0,true,true)
for(const flight of FLIGHTS)
  link('glide:'+flight.id,'glider',flight.name,GLIDER,flight,0,2+Math.hypot(GLIDER.x-flight.x,GLIDER.z-flight.z)/22,false,true)
const glen=pilot.districts.find(d=>d?.district==='Widow Glen')
for(const district of [...data.districts,glen])for(const peak of district.survey.climbs){
  for(const [i,trail] of peak.trails.entries()){
    const path=playableTrail(peak,i)
    const points=path.map(point)
    link('trail:'+peak.name+':'+i,'trail',peak.name,points[0],points.at(-1),peak.agility,0,true,false,points)
  }
}
const gallery=ICE_CORRIDOR.map(point)
link('ice','gate','Ice Gate',gallery[0],gallery.at(-1),0,0,true,false,gallery)
link('fire','gate','Fire Gate',{x:.5,z:-1319.5},{x:.5,z:-1320.5},0,0,true,false)

export function linkAllowed(link,actor){
  const level=Number.isInteger(actor.agilityLevel)&&actor.agilityLevel<=99?actor.agilityLevel:1
  return level>=link.level && (!link.members||actor.iceMember===true) &&
    (!link.fire||actor.fireKey===true||actor.immortal===true)
}

// Inspect a single direction on demand. Do not expand every route on the render thread.
export function inspectDirection(link,actor,running=true){
  if(!linkAllowed(link,actor))return {id:link.id,status:'restricted'}
  if(link.kind==='stairs')return {id:link.id,status:'layer',crossing:link.seconds}
  const a=shortcutLanding(link.from.x,link.from.z),b=shortcutLanding(link.to.x,link.to.z)
  if(!a||!b)return {id:link.id,status:'landing'}
  const path=pathTo(a.x,a.z,b.x,b.z,false,false,Infinity,actor)
  if(!path.length)return {id:link.id,status:path.reason??'blocked'}
  const ordinary=travelTime([{steps:path.length}],running)
  if(!link.manual)return {id:link.id,status:'ordinary',ordinary}
  const crossing=travelTime([link],running)
  const saved=Number((ordinary-crossing).toFixed(1))
  return {id:link.id,status:saved<2?'review':'open',ordinary,crossing,saved}
}
