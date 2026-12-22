import {ordinaryLevel,eliteLevel} from './depth-levels.js'
import founders from './npc-founders.js'
import {RIFTS} from './geography.js'
import {clearLine} from './navigation.js'
import {pilotBlocked,pilotClear,pilotTravel,pilotWet,stableFooting} from './pilot-ground.js'
import {mountainRoutes} from './district-exits.js'
import {cloudCrossings} from './district-cloud.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const near=(a,b,r)=>Math.abs(a.x-b.x)<r&&Math.abs(a.z-b.z)<r

// Search the interval between two successive encounters, starting halfway
// along the actual polyline. Never place a guard inside the walking strip.
function stations(trail,start,end){
  const points=trail.waypoints_XZ_trailY_groundY,options=[]
  let walked=0
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i]
    const length=Math.hypot(u-x,v-z)
    if(!length)continue
    const dx=(u-x)/length,dz=(v-z)/length
    for(let t=.25;t<length;t+=.5){
      const d=walked+t
      if(d<start+1||d>end-1)continue
      options.push({x:x+t*dx,z:z+t*dz,dx,dz,d})
    }
    walked+=length
  }
  const middle=(start+end)/2
  return options.sort((a,b)=>Math.abs(a.d-middle)-Math.abs(b.d-middle))
}

export function buildReinforcements(districts,planned,lanes,landings,gap){
  const homes=districts.flatMap(d=>d.survey.spawns)
  const pads=[...landings,...mountainRoutes.flatMap(r=>[{x:r.from[0],z:r.from[1],r:13},{x:r.to[0],z:r.to[1],r:3}]),...cloudCrossings.flatMap(c=>[c.from,c.to].map(([x,z])=>({x,z,r:2})))]
  const chosen=[]
  function pocket(trail,start,end){
    const options=stations(trail,start,end)
    for(const a of options){
      if(pilotBlocked(a.x,a.z))continue
      const local=lanes.filter(s=>Math.abs(a.x-s.x)<Math.abs(s.dx)+s.r+8&&
        Math.abs(a.z-s.z)<Math.abs(s.dz)+s.r+8)
      for(const margin of [.8,1.25,1.8,2.4])for(const side of [-1,1]){
        const radius=trail.width/2+margin
        const x=a.x-a.dz*side*radius,z=a.z+a.dx*side*radius
        const p={x,z}
        if(Math.abs(x)>424.5||z< -1119.5||z>-.5||
          local.some(s=>gap(p,s)<.6)||pads.some(b=>near(p,b,b.r+1)&&distance(p,b)<b.r+1)||
          homes.some(h=>near(p,h,24)&&distance(p,h)<(h.type==='boss'?24:2))||
          planned.some(q=>near(p,q,12)&&distance(p,q)<Math.max(5,q.tier?10:radius+1))||
          chosen.some(q=>near(p,q,12)&&distance(p,q)<Math.max(6,q.shelfRadius+radius+.2))||
          pilotWet(x,z,.5)||pilotBlocked(x,z)||!pilotClear(a.x,a.z,x,z)||!pilotClear(x,z,a.x,a.z))continue
        if(!stableFooting(x,z)||founders.some(q=>near(p,q,1)&&distance(p,q)<.8))continue
        const y=pilotTravel(x,z)
        if(!Number.isFinite(y))continue
        return {x,z,y,anchor:Object.freeze({x:a.x,z:a.z}),station:a.d,shelfRadius:radius+.75}
      }
    }
  }
  for(const d of districts)for(const c of d.survey.climbs){
    const zone=d.routes[0].route_id.slice(0,2)
    for(const [side,trail] of c.trails.entries()){
      const stages=trail.stages
      const count=c.name==='Cloudstep'?3:2
      for(let i=0;i<count;i++){
        const start=stages[i].distance,end=stages[i+1]?.distance??trail.length
        const spot=pocket(trail,start,end)
        if(!spot)continue
        const stage='reinforcement-'+side+'-'+i
        chosen.push(Object.freeze({...spot,zone,peakName:c.name,stage,
          reinforcementId:zone+':'+c.name+':'+stage,
          family:['wolf','boar','giant'][i],level:ordinaryLevel(spot.z,3+3*i)}))
      }
    }
  }
  // Append guards after mountain assignments to preserve existing actor IDs.
  // Only Wilderness entrances are in RIFTS. The island return stays clear.
  for(const [x,z,site] of RIFTS.slice(0,8)){
    const anchor=Object.freeze({x,z})
    const source=planned.filter(p=>p.tier).sort((a,b)=>distance(a,anchor)-distance(b,anchor))[0]
    const zone=source.homeId.slice(0,2)
    let spot
    search: for(const radius of [4,4.5,5,5.5,6])for(let i=0;i<48;i++){
      const angle=i*2.399963229728653
      const p={x:x+radius*Math.cos(angle),z:z+radius*Math.sin(angle)}
      if(pilotBlocked(p.x,p.z)||pilotWet(p.x,p.z,.5)||
        pads.some(q=>distance(p,q)<q.r+1)||homes.some(q=>distance(p,q)<(q.type==='boss'?8:2))||
        lanes.some(l=>gap(p,l)<.6)||planned.some(q=>distance(p,q)<(q.tier?10:5))||
        chosen.some(q=>distance(p,q)<6)||!clearLine(x,z,p.x,p.z)||!clearLine(p.x,p.z,x,z))continue
      spot={...p,y:pilotTravel(p.x,p.z)}
      break search
    }
    if(!spot)throw Error('No guard position for '+site)
    const {family,tier,counter}=source
    const level=eliteLevel(spot.z,source.eliteSeed)
    chosen.push(Object.freeze({...spot,anchor,zone,peakName:site,stage:'portal',shelfRadius:6,
      reinforcementId:'rift:'+site,family,level,tier,counter,name:source.name+' Guard'}))
  }
  return Object.freeze(chosen)
}

// Only surplus creatures are eligible. Existing assignments survive a reload
// by reinforcement key, even if the order of the placement list changes.
export function staffReinforcements(actors,roster,place,refreshSummit){
  const pool=[],saved=new Map()
  for(const a of actors){
    if(a.districtRole==='reinforcement'){
      if(saved.has(a.reinforcementId))throw Error('Duplicate reinforcement '+a.reinforcementId)
      saved.set(a.reinforcementId,a)
    }else if(a.districtRole==='reserve'&&a.dormant&&a.species&&!a.homeId&&!a.pilotId&&
      !a.boss&&!a.dragonType&&!a.player&&a.hp>0&&!a.dead&&!a.foe)pool.push(a)
  }
  if(!pool.length&&!saved.size)return
  const vacancies=roster.filter(p=>!saved.has(p.reinforcementId))
  if(saved.size+vacancies.length!==roster.length||vacancies.length>pool.length)
    throw Error('Invalid mountain reinforcement roster')
  for(const p of roster){
    const a=saved.get(p.reinforcementId)
    if(a)refreshSummit?.(a,p)
  }
  pool.sort((a,b)=>Number(a.id.slice(1))-Number(b.id.slice(1)))
  for(const [i,p] of vacancies.entries()){
    const a=pool[i]
    place(a,p)
    Object.assign(a,{districtRole:'reinforcement',reinforcementId:p.reinforcementId,
      districtId:p.zone,dormant:false,rank:Math.ceil((p.shelfRadius-2)/.6),
      sleeping:false,aggro:{},pickup:null,think:0,cd:0,attack:0,hurt:0})
  }
}
