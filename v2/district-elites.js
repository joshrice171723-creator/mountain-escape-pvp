import {ordinaryLevel,eliteLevel} from './depth-levels.js'
import batch from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {gradeShelf,pilotBlocked,pilotClear,pilotLanes,pilotTravel,pilotWet,stableFooting} from './pilot-ground.js'
import {region} from './navigation.js'
import {configureCreature,reapplyHome} from './district-activate.js'
import {buildReinforcements,staffReinforcements} from './district-reinforcements.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const tiers=['scout','defender','veteran']
const districts=[...batch.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
const bosses=districts.flatMap(d=>d.survey.spawns.filter(s=>s.type==='boss'))
const climbs=districts.flatMap(d=>d.survey.climbs)
const landings=districts.flatMap(d=>d.survey.ground_shortcuts.flatMap(t=>
  t.shortcut_XZY.map(([x,z])=>({x,z,r:t.landing_diameter_u/2}))))
for(const c of climbs)if(c.shortcut){
  for(const [x,z] of [c.shortcut.from_XZY,c.shortcut.to_XZY])landings.push({x,z,r:2})
}

function gap(p,{x,z,dx,dz,inv,r}){
  const u=p.x-x,v=p.z-z,f=Math.max(0,Math.min(1,(u*dx+v*dz)*inv))
  return Math.hypot(u-f*dx,v-f*dz)-r
}

// Stage markers are on the travel line. Find a reachable side pocket without
// narrowing a path, consuming a landing or displacing any permanent home.
function pocket(anchor,lanes,chosen,skyhold,radii){
  const nearby=lanes.filter(s=>Math.abs(anchor.x-s.x)<Math.abs(s.dx)+s.r+12&&
    Math.abs(anchor.z-s.z)<Math.abs(s.dz)+s.r+12)
  const buffers=landings.filter(p=>distance(p,anchor)<15)
  const exclusion=bosses.filter(b=>distance(b,anchor)<38&&!(skyhold&&b.name==='Skyhold Warden'))
  const local=chosen.filter(p=>distance(p,anchor)<16)
  for(const radius of radii){
    for(let i=0;i<48;i++){
      const angle=i*2.399963229728653
      const x=anchor.x+radius*Math.cos(angle),z=anchor.z+radius*Math.sin(angle),p={x,z}
      if(Math.abs(x)>424.5||z< -1119.5||z>-.5||buffers.some(b=>distance(p,b)<b.r+.5)||
         exclusion.some(b=>distance(b,p)<24)||local.some(b=>distance(b,p)<5)||
         nearby.some(s=>gap(p,s)<.45)||pilotWet(x,z,.35)||pilotBlocked(x,z))continue
      if(stableFooting(x,z)&&pilotClear(anchor.x,anchor.z,x,z))return {x,z,y:pilotTravel(x,z)}
    }
  }
  return null
}

let roster,reinforcements,routeSegments
export function summitRoster(){
  if(roster)return roster
  const chosen=[],lanes=[]
  for(const l of pilotLanes)for(let i=1;i<l.points_XZY.length;i++){
    const [x,z]=l.points_XZY[i-1],[u,v]=l.points_XZY[i],dx=u-x,dz=v-z
    if(dx||dz)lanes.push({x,z,dx,dz,r:l.width/2,inv:1/(dx*dx+dz*dz)})
  }
  for(const d of districts)for(const c of d.survey.climbs){
    const zone=d.routes[0].route_id.slice(0,2)
    const group=[]
    function add(marker,slot,family,stage,paths){
      // On steep cuts, use the nearest reachable longitudinal station on the
      // same trail. A pocket must have a continuous walk back to its station.
      let spot,anchor=marker
      const offsets=[{x:marker.x,z:marker.z,d:0}]
      for(const path of paths){
        const points=path.waypoints_XZ_trailY_groundY
        for(let i=1;i<points.length;i++){
          const [x,z]=points[i-1],[u,v]=points[i]
          const length=Math.hypot(u-x,v-z)
          if(Math.hypot(x-marker.x,z-marker.z)>length+12)continue
          for(let j=0;j<10;j++){
            const a=x+(u-x)*j/10,b=z+(v-z)*j/10
            const d=Math.hypot(a-marker.x,b-marker.z)
            if(d>.1&&d<=12)offsets.push({x:a,z:b,d})
          }
        }
      }
      offsets.sort((a,b)=>a.d-b.d)
      search: for(const radii of [[2.05,2.55,3,3.5],[4,5,6],[7,8,9,10]]){
        for(const q of offsets){
          if(q.d&&pilotBlocked(q.x,q.z))continue
          spot=pocket(q,lanes,chosen,c.name==='Skyhold',radii)
          if(spot){anchor=q;break search}
        }
      }
      if(!spot)return
      const eliteSeed=({wolf:1,spider:2,skeleton:3,boar:4,golem:5,giant:6})[family]??0
      const level=stage==='elite'?eliteLevel(spot.z,eliteSeed):ordinaryLevel(spot.z,1+3*tiers.indexOf(stage))
      const item={eliteSeed,homeId:zone+':'+slot,peakName:c.name,stage,family,level,...spot,
        anchor:Object.freeze({x:anchor.x,z:anchor.z}),tier:stage==='elite'?c.tier:null,
        name:stage==='elite'?c.elite:null,counter:stage==='elite'?c.counter:null}
      group.push(item)
      chosen.push(item)
    }
    add(c.peak,c.elite_slot,c.family,'elite',c.trails)
    for(const trail of c.trails)for(const [i,s] of trail.stages.entries())add(s,s.slot,s.name,tiers[i],[trail])
    for(const p of group){
      const nearest=Math.min(...group.filter(q=>q!==p).map(q=>distance(p,q)))
      p.shelfRadius=Math.min(8,.45*nearest)
      gradeShelf(p)
      Object.freeze(p)
    }
  }
  routeSegments=lanes
  roster=Object.freeze(chosen)
  return roster
}

export function reinforcementRoster(){
  return reinforcements??=buildReinforcements(districts,summitRoster(),routeSegments,landings,gap)
}

const worlds=new WeakMap()
function prepare(actors){
  const byId=new Map(),bosses=[]
  for(const a of actors){
    if(a.districtRole==='boss')bosses.push(a)
    if(a.districtRole==='regular'&&a.homeId){
      if(byId.has(a.homeId))throw Error('Duplicate summit home '+a.homeId)
      byId.set(a.homeId,a)
    }
  }
  const entries=[]
  for(const p of summitRoster()){
    const a=byId.get(p.homeId)
    if(!a||a.dormant||a.boss||a.dragonType||p.tier&&a.eliteSlot?.name!==p.name)continue
    refreshSummit(a,p)
    entries.push({a,p})
  }
  if(actors.some(a=>a.districtRole==='reserve'||a.districtRole==='reinforcement'))
    staffReinforcements(actors,reinforcementRoster(),place,refreshSummit)
  const state={bosses,entries,warden:bosses.find(a=>a.name==='Skyhold Warden')}
  worlds.set(actors,state)
  return state
}

function refreshSummit(a,p){
  if(a.summitName!==p.peakName)return
  // Restore saved mountain homes after slope corrections without resetting health.
  if(a.home&&(a.home.x!==p.x||a.home.z!==p.z)){
    const {x,z}=p
    if(!a.foe&&(distance(a,a.home)<.1||!stableFooting(a.x,a.z)))
      Object.assign(a,{x,z,route:null,dest:null,moving:false})
    Object.assign(a,{home:{x,z},shelfRadius:p.shelfRadius})
  }
  if(a.level===p.level)return
  const updated={...a,hp:1,maxHp:1}
  place(updated,p)
  const {level,maxHp,defence,resistances,beastSkill}=updated
  const hp=a.hp>0?Math.max(1,Math.round(maxHp*a.hp/a.maxHp)):0
  Object.assign(a,{level,maxHp,defence,resistances,beastSkill,hp})
}

function place(a,p){
  const {x,z}=p
  configureCreature(a,p.family,p.level,region(x,z),p.name??undefined)
  if(p.tier){
    const ratio=a.hp/a.maxHp
    a.maxHp=Math.round(a.maxHp*(p.tier==='Gold'?3:1.8))
    a.hp=Math.round(a.maxHp*ratio)
  }
  Object.assign(a,{x,z,home:{x,z},summitName:p.peakName,summitStage:p.stage,shelfRadius:p.shelfRadius,
    eliteTier:p.tier,eliteCounter:p.counter,eliteWarning:null,eliteCycle:0,elitePrize:null,
    route:null,dest:null,foe:null,upper:false,towerY:undefined,moving:false,retreat:0,returning:false})
}

function release(a){
  for(const k of ['summitName','summitStage','shelfRadius','eliteTier','eliteCounter','eliteWarning',
    'eliteCycle','elitePrize','eliteTarget','eliteStale','eliteSecond'])delete a[k]
  reapplyHome(a)
}

// Remove the alternate before publishing the respawn, even between sync ticks.
export function clearWardenShelf(a,actors){
  if(a.name!=='Skyhold Warden')return
  const wolf=actors.find(b=>b.summitName==='Skyhold'&&b.eliteTier)
  if(wolf)release(wolf)
}

// Reuse references until the world replaces its roster. Only pending slots need
// a player-proximity check. Never move a fighter out from under an active fight.
export function syncElites(actors,players=[]){
  const world=worlds.get(actors)??prepare(actors)
  const awake=world.warden?.hp>0
  const heroes=Array.isArray(players)?players:Array.from(players)
  for(const {a,p} of world.entries){
    if(p.peakName==='Skyhold'&&p.tier&&(!world.warden||awake)){
      if(a.summitName)release(a)
      continue
    }
    if(a.summitName===p.peakName||a.dead>0||a.hp<a.maxHp||a.foe||a.dormant)continue
    if(heroes.some(h=>h.hp>0&&(distance(h,a)<12||distance(h,p)<3)))continue
    if(world.bosses.some(b=>b.hp>0&&distance(b,p)<24))continue
    place(a,p)
  }
}

function cancel(a){
  a.eliteWarning=null
  a.eliteTarget=null
  a.eliteStale=0
}

export function tickSummit(a,dt,actors){
  if(!a.summitName)return false
  if(a.hp>0){
    if(a.eliteWarning&&((a.eliteStale+=dt)>.6||a.foe!==a.eliteTarget))cancel(a)
    return false
  }
  if((a.wait-=dt)>0)return true
  if(actors.some(b=>b!==a&&b.hp>0&&distance(b,a.home)<.8)){
    a.wait=1
    return true
  }
  Object.assign(a,{...a.home,hp:a.maxHp,wait:0,dead:0,attack:0,hurt:0,healCd:0,cd:0,
    elitePrize:null,eliteCycle:0,eliteSecond:false,aggro:{},root:0,slow:0,poison:0,weaken:0,
    immunity:0,fragile:0,foe:null,route:null,dest:null,retreat:0,moving:false,upper:false,towerY:undefined})
  cancel(a)
  return true
}

export function eliteEligible(a,b){
  const elite=a.eliteTier?a:b.eliteTier?b:null
  if(!elite)return true
  const other=elite===a?b:a
  return (!elite.foe||elite.foe===other.id)&&(!elite.eliteTarget||elite.eliteTarget===other.id)
}

function inWarning(w,b){
  if(w.kind==='slam')return distance(w,b)<=w.radius
  const dx=w.x-w.fromX,dz=w.z-w.fromZ
  return gap(b,{x:w.fromX,z:w.fromZ,dx,dz,inv:1/(dx*dx+dz*dz||1),r:w.radius})<=0
}

// Called only after the ordinary fight checks for legal target, range and sight.
// Never apply direct damage here. A successful tell still goes through normal hit rules.
export function eliteAttack(a,b,dt,game){
  if(!a.eliteTier)return false
  if(!eliteEligible(a,b)||a.hp<=0||b.hp<=0||a.dead>0||b.dead>0||b.immortal){
    cancel(a)
    return true
  }
  if(a.cd>0)return true
  const second=a.eliteTier==='Gold'&&a.hp<a.maxHp*.5
  if(!a.eliteWarning){
    if(a.eliteCycle>0&&!(second&&!a.eliteSecond)){
      a.eliteCycle--
      return false
    }
    const slam=second&&(!a.eliteSecond||a.eliteLast!=='slam')
    const duration=1.8
    a.foe=a.eliteTarget=b.id
    a.eliteWarning={kind:slam?'slam':'line',x:b.x,z:b.z,fromX:a.x,fromZ:a.z,
      radius:slam?1.65:.78,duration,remaining:duration}
    a.eliteStale=0
    return true
  }
  const w=a.eliteWarning
  a.eliteStale=0
  w.remaining=Math.max(0,w.remaining-dt)
  if(w.remaining>1e-8)return true
  a.eliteCycle=2
  game?.emit('areaImpact',a,{technique:w.kind==='slam'?'Earthshatter':'Piercing strike',
    circles:[{x:w.x,z:w.z,r:w.radius}],fromX:w.fromX,fromZ:w.fromZ})
  a.eliteLast=w.kind
  if(w.kind==='slam')a.eliteSecond=true
  cancel(a)
  if(!inWarning(w,b)){
    a.cd=1.2
    return true
  }
  return false
}

export function eliteDamage(a,amount){
  if(!a.eliteTier)return amount
  return Math.round(amount*(a.eliteTier==='Gold'?1.2:1.1))
}

export function eliteDefeat(a,random=Math.random,drops=[]){
  if(!a.eliteTier||a.hp>0||a.elitePrize)return null
  cancel(a)
  const gold=a.eliteTier==='Gold'
  a.wait=Math.round((gold?600:960)+random()*(gold?240:480))
  if(!gold)drops.push('food')
  const cosmetic=gold&&random()<.1?a.name+' crest':null
  a.elitePrize={tokens:gold?2:1,cosmetic,claimed:false}
  return a.elitePrize
}

export function awardElite(g,a){
  const prize=a.elitePrize
  if(!a.eliteTier||a.hp>0||!prize||prize.claimed||!g.hero)return null
  prize.claimed=true
  g.eliteTokens=(Number.isSafeInteger(g.eliteTokens)&&g.eliteTokens>=0?g.eliteTokens:0)+prize.tokens
  if(!Array.isArray(g.eliteCosmetics))g.eliteCosmetics=[]
  if(prize.cosmetic&&!g.eliteCosmetics.includes(prize.cosmetic))g.eliteCosmetics.push(prize.cosmetic)
  return {tokens:prize.tokens,cosmetic:prize.cosmetic}
}

