import batch from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {pilotBlocked,pilotClear,pilotTravel} from './pilot-ground.js'
import {clearLine,clearShot} from './navigation.js'
import {requiredLevel,summitAllowed} from './district-high-gates.js'
import {pilotPatrolGoal,pilotPursuitLimit} from './pilot-patrol.js'

const districts=[...batch.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
const routes=new Map(), progress=new WeakMap()
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const point=([x,z])=>Object.freeze({x,z})
const pads=districts.flatMap(d=>d.survey.ground_shortcuts.flatMap(g=>
  g.shortcut_XZY.map(([x,z])=>({x,z,r:g.landing_diameter_u/2}))))
const atPad=p=>pads.some(q=>dist(p,q)<=q.r)

// Use each member's final survey, never the camp's example turnaround.
// A short patrol is not necessarily named in the shortcut construction table.
for(const d of districts){
  const s=d.survey, zone=d.routes[0].route_id.slice(0,2)
  const limits=new Map(s.construction.patrols.map(p=>[p.id,p.pursuit_limit_u]))
  for(const actor of s.spawns){
    if(actor.type!=='regular')continue
    const id=zone+':'+actor.id
    if(routes.has(id))throw Error('Duplicate patrol home '+id)
    const home=point([actor.x,actor.z])
    const path=actor.patrol_XZ?.map(point)
    if(path&&(path.length!==3||dist(path[0],home)!==0||dist(path[2],home)!==0||
      !Number.isFinite(dist(home,path[1]))||dist(home,path[1])===0))throw Error('Invalid patrol '+id)
    routes.set(id,{home,end:path?.[1],limit:limits.get(actor.camp)??13})
  }
}

function bothWays(a,b){
  if(!pilotClear(a.x,a.z,b.x,b.z)||!pilotClear(b.x,b.z,a.x,a.z))return false
  const n=Math.ceil(dist(a,b)*8)
  for(let i=0;i<=n;i++){
    const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n
    if(pilotBlocked(x,z)||!Number.isFinite(pilotTravel(x,z)))return false
  }
  return true
}
function turnaround(route){
  if(route.turn)return route.turn
  const {home,end}=route
  if(!end)return home
  // A newly graded bank or obstacle can intersect the original transect.
  // Stay on the surveyed line. Never wander around a protected endpoint.
  const steps=Math.ceil(dist(home,end)*4)
  for(let k=steps;k>0;k--){
    const p=k===steps?end:point([home.x+(end.x-home.x)*k/steps,home.z+(end.z-home.z)*k/steps])
    if(!atPad(p)&&bothWays(home,p))return route.turn=p
  }
  // The two High Scar homes stand high above the eastern destination.
  // The only walkable bearing follows the shelf. Retain the measured Z
  // interval and home X instead of routing through the cliff or off the peak.
  const shelf=point([home.x,end.z])
  if(dist(shelf,home)>0&&!atPad(shelf)&&bothWays(home,shelf))return route.turn=shelf
  return route.turn=home
}
const summit=a=>a.eliteActive||a.summitName||a.summitStage
export const districtPatrolSpeed=()=>1.8
export function districtPursuitLimit(a){
  if(a.density)return a.density.kind==='training'?14:19
  if(a.districtRole==='reinforcement')return 20
  if(summit(a))return Number.isFinite(a.shelfRadius)?Math.min(8,a.shelfRadius):6
  return routes.get(a.homeId)?.limit??pilotPursuitLimit(a)
}
export function districtReturnLimit(a){
  if(a.density||summit(a)||a.districtRole==='reinforcement')return districtPursuitLimit(a)
  const route=routes.get(a.homeId)
  return route?.end?(route.returnLimit??=Math.max(13,dist(route.home,turnaround(route))+.1)):13
}
const grounded=a=>!a.upper&&a.towerY==null&&a.shortcutY==null
function reinforcementCanReach(a,target){
  if(!(a.hp>0&&target.hp>0)||a.dead||target.dead||!grounded(a)||!grounded(target))return false
  const home=a.home,level=requiredLevel(home.x,home.z)
  if(requiredLevel(target.x,target.z)>level||!summitAllowed(a,target.x,target.z,level))return false
  // Keep the terrain and access checks above. The shooter can be across low cover.
  if(a.style==='melee'&&!a.eliteTier&&a.foe===target.id&&a.rangedPressure?.id===target.id&&
    clearLine(a.x,a.z,home.x,home.z)&&clearShot(a.x,a.z,target.x,target.z))return true
  return clearLine(a.x,a.z,target.x,target.z)&&clearLine(a.x,a.z,home.x,home.z)&&
    clearLine(target.x,target.z,home.x,home.z)
}
// Only membership is stable during a round. Read health and targets live.
const memberships=new WeakMap()
export function patrolMembers(actors,round,name){
  if(!round)return actors
  let groups=memberships.get(actors)
  if(groups?.round!==round){
    groups={round,camps:[],peaks:new Map()}
    for(const peer of actors){
      if(peer.density)groups.camps.push(peer)
      if(peer.summitName){
        let peak=groups.peaks.get(peer.summitName)
        if(!peak)groups.peaks.set(peer.summitName,peak=[])
        peak.push(peer)
      }
    }
    memberships.set(actors,groups)
  }
  return name?groups.peaks.get(name)??[]:groups.camps
}
export function districtCanPursue(a,target,actors=[],round){
  if(!target||a.dormant||target.dormant)return false
  const limit=districtPursuitLimit(a)
  if(!a.home||dist(a,a.home)>limit)return false
  if(a.districtRole==='reinforcement'&&(dist(target,a.home)>limit||!reinforcementCanReach(a,target)))return false
  if(a.density)return dist(target,a.home)<=limit&&reinforcementCanReach(a,target)
  if(!summit(a))return limit===13||dist(target,a.home)<=limit
  if(dist(target,a.home)>limit)return false
  // A pursuer cannot drag one stage into a second fight on the same peak.
  const peers=a.summitName?patrolMembers(actors,round,a.summitName):actors
  return !peers.some(b=>b!==a&&!b.dormant&&b.hp>0&&b.summitName===a.summitName&&
    b.summitStage!==a.summitStage&&b.foe===target.id)
}

// Unscheduled creatures take short out-and-back walks. Stagger searches and
// keep the chosen leg until arrival, so no route search is needed per tick.
function roamGoal(a,route,dt){
  const {home,limit}=route
  let leg=progress.get(a)
  if(leg?.route!==route){
    leg={route,goal:home,pause:Math.random()*3}
    progress.set(a,leg)
  }
  const away=dist(a,home), remaining=dist(a,leg.goal)
  if(remaining>1e-6){
    // Rejoin at home after combat displaces a walker from its checked leg.
    if(leg.goal!==home&&away+remaining>dist(home,leg.goal)+.02)leg.goal=home
    return leg.goal
  }
  if((leg.pause-=dt)>0)return leg.goal
  leg.pause=.6+Math.random()*1.8
  if(leg.goal!==home)return leg.goal=home
  const angle=Math.random()*Math.PI*2
  for(let i=0;i<4;i++){
    const bearing=angle+i*Math.PI/2
    const radius=(.25+.25*Math.random())*limit*(i<2?1:i===2?.5:.2)
    const p={x:home.x+radius*Math.cos(bearing),z:home.z+radius*Math.sin(bearing)}
    if(!atPad(p)&&clearLine(home.x,home.z,p.x,p.z)&&clearLine(p.x,p.z,home.x,home.z)&&bothWays(home,p))
      return leg.goal=p
  }
  return home
}

export function districtPatrolGoal(a,dt){
  if(a.dormant||summit(a)||a.dead>0||a.hp<=0){
    progress.delete(a)
    return null
  }
  if(a.foe||a.retreat>0||a.returning)return null
  const route=routes.get(a.homeId)
  if(!route)return a.pilotId?pilotPatrolGoal(a,dt):null
  if(!a.home||dist(a.home,route.home)>.001)return null
  if(!route.end&&grounded(a)&&!a.boss&&!a.dragonType)return roamGoal(a,route,dt)
  const end=turnaround(route)
  if(end===route.home)return route.home
  let leg=progress.get(a)
  if(!leg||leg.route!==route){
    leg={route,goal:end,pause:0}
    progress.set(a,leg)
  }
  const remaining=dist(a,leg.goal)
  if(remaining>1e-6){
    leg.pause=0
    // After a chase, rejoin the original path at home if the return leg
    // would otherwise cut across a structure or the side of a bank.
    if(leg.goal===end&&dist(a,route.home)+remaining>(route.legLength??=dist(route.home,end))+.02)
      leg.goal=route.home
  }else if(leg.pause>=2-1e-9){
    leg.goal=leg.goal===end?route.home:end
    leg.pause=0
  }else leg.pause+=dt
  return leg.goal
}

