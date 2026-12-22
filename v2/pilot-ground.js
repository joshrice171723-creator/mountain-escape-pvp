import {terrainCache} from './terrain-cache.mjs'
import {inRift,carveRift} from './rift-clearance.js'
import {NORTH_Z,OLD_NORTH,northHeight,northBlocked} from './north-land.js'
import {inPrison} from './prison-site.js'
import {rampartBlocked} from './ice-volley.js'
import {willows} from './willow-sites.js'
import {courtWater,courtX,courtFloor,courtCover,inCourt,courtNodes} from './court-floor.js'
import {lowCoverBlocked,lowCoverCuts} from './district-cover.js'
import {mountainField} from './district-mountains.js'
import {mountainRoutes,gradeExits} from './district-exits.js'
export {mountainRoutes}
import {cloudHeight,inCloud,cloudCrossings,gradeCrossings} from './district-cloud.js'
import {castleBed,castleFloor,moatWet} from './district-12.js'
import {overheadCover} from './district-17.js'
import {archCover} from './district-11.js'
import {towers} from './district-towers-04.js'
const shafts=towers.map(t=>t.s)
import data from './pilot-data.json' with {type:'json'}
import batch from './district-data.json' with {type:'json'}
import {surfaceTop,wallNodes} from './district-walls.js'
import {shortcutBlocked} from './district-shortcuts.js'
import {riverX,riverHalf} from './geography.js'
import {legacyElevation} from './passes.js'

// All survey tuples are X,Z,Y. Only the rendering buffer uses X,Y,Z.
const district=data.districts.find(d=>d?.district==='Widow Glen')
const north=data.districts.find(d=>d?.district==='Flint Ridge')
const survey=district.survey, sheet=survey.construction
const districts=batch.districts
const records=districts.map(d=>d.survey)
const mountain=mountainField([survey,...records].flatMap(s=>s.climbs))
const pads=records.flatMap(s=>s.construction.structures)
const structures=[...sheet.structures,...pads]
const crossings=[...sheet.water.crossings,...records.flatMap(s=>s.construction.water.crossings)]
export const pilotBounds=[-425,NORTH_Z,425,0]
const [west,northZ,east,southZ]=pilotBounds
export const inPilot=(x,z)=>x>=west&&x<=east&&z>=northZ&&z<=southZ
export const pilotPonds=[...sheet.water.ponds,...records.flatMap(s=>s.construction.water.ponds)]
export const pilotRiver=z=>({x:riverX(z),radius:riverHalf(z),y:.65-.00025*z})
export const pilotTrees=[...survey.planting,...records.flatMap(s=>s.planting),...willows].map(t=>({...t,trunkRadius:Math.max(.22,t.height_target*.045),walkRadius:Math.max(.22,t.height_target*.045)+.42}))
const extraShortcuts=records.flatMap(s=>s.ground_shortcuts)
export const shortcuts=[...survey.ground_shortcuts,...extraShortcuts]
const [deck,...exits]=sheet.crownspan.routes
const clamp=t=>Math.max(0,Math.min(1,t))
const mix=(a,b,t)=>a+(b-a)*t
const length=([x,z],[u,v])=>Math.hypot(u-x,v-z)
const grade=data.grade
export function surveyHeight(x,z){
  if(z<OLD_NORTH)return northHeight(x,z)
  const a=(x+425)/2,b=-z/2,i=Math.min(424,Math.floor(a)),j=Math.min(559,Math.floor(b))
  const u=a-i,v=b-j,k=j*426+i
  const original=(u+v<=1?grade[k]*(1-u-v)+grade[k+1]*u+grade[k+426]*v:
    grade[k+427]*(u+v-1)+grade[k+1]*(1-v)+grade[k+426]*(1-u))/10
  // The old height grid still contains the two relocated starter summits.
  // Ease into the outer survey before grading water, paths and portal pads.
  if(z<=-120||x<=-165||x>=205)return original
  const t=clamp(Math.max(-95-z,-140-x,x-180)/25)
  const apron=.91+Math.max(0,-z-14)*.045+Math.min(1,Math.abs(x)/100)*1.5
  return mix(Math.min(original,apron),original,t*t*(3-2*t))
}
function approach(r){
  const points_XZY=[],profile=r.vertical.profile
  let station=0,index=0
  for(const [i,[x,z]] of r.points_XZ.entries()){
    if(i)station+=length(r.points_XZ[i-1],[x,z])
    while(index+1<profile.length&&profile[index+1][0]<=station+.01)index++
    points_XZY.push([x,z,profile[index][1]])
  }
  // Match the construction sill, after cutting the surveyed approach.
  if(r.route_id==='06-1')points_XZY.at(-1)[2]=sheet.structures[0].pad_Y
  return {name:r.name,width:r.width,points_XZY}
}
const landings=[survey.landing_study,north.survey.landing_study].map(t=>({
  name:t.name,width:t.width,points_XZY:t.points_XZ.map(([x,z])=>{
    const p=t.samples_XZ_designY_groundY.find(([a,b])=>Math.abs(x-a)<.001&&Math.abs(z-b)<.001)
    return [x,z,p[2]]
  })
}))
const trails=survey.climbs.flatMap(m=>m.trails.map(t=>({
  climb:true,name:t.name,width:t.width,points_XZY:t.waypoints_XZ_trailY_groundY.map(a=>a.slice(0,3))
})))
const detours=survey.ground_shortcuts.map(t=>({name:t.id+' ordinary',width:t.ordinary_width_u,points_XZY:t.ordinary_XZY}))
export const pilotLanes=[...district.routes.slice(0,2).map(approach),...detours,
  ...trails,...landings,...exits,deck,...sheet.water.crossings]
// Carve a six-unit exit around the north ridge. The bend opens onto the
// existing eastern flank instead of sending the player into the rock face.
const room=sheet.structures.find(p=>p.name==='Spider grotto')
const flank=pilotLanes.find(l=>l.name==='Flank').points_XZY
const [, ,nearY]=flank[3],farY=flank[4][2]
pilotLanes.push({name:'Grotto exit',width:room.clear_width,points_XZY:[
  [...room.exit_XZ,room.pad_Y],[140,-279,room.pad_Y],[163,-279,mix(nearY,farY,21/28)]
]})

for(const [index,d] of districts.entries()){
  const s=d.survey,districtId=d.routes[0].route_id.slice(0,2)
  const add=l=>pilotLanes.push({...l,districtId})
  for(const [i,r] of d.routes.entries()){
    if(r.name==='Crownspan'){deck.districtId=districtId;continue}
    const line=approach(r)
    const last=line.points_XZY.at(-1),pad=s.construction.structures[0]
    if(!i&&r.route_id!=='11-1')last[2]=pad.pad_Y
    if(districtId==='12')for(const p of line.points_XZY)p[2]=castleFloor(p[0],p[1])??p[2]
    if(r.route_id==='11-3')for(const p of line.points_XZY){
      const [w,n,e,s]=pad.bounds_XZ
      if(p[0]>=w&&p[0]<=e&&p[1]>=n&&p[1]<=s)p[2]=pad.pad_Y
    }
    add({...line,base:true,id:r.route_id})
  }
  for(const p of s.construction.paths??[])if(p.points_XZY)add(p)
  for(const t of s.ground_shortcuts)add({name:t.id+' ordinary',width:t.ordinary_width_u,points_XZY:t.ordinary_XZY})
  for(const m of s.climbs)for(const t of m.trails)
    add({name:t.name,width:t.width,climb:true,glacier:m.name==='Glacier Spine',points_XZY:t.waypoints_XZ_trailY_groundY.map(a=>a.slice(0,3))})
  for(const c of s.construction.water.crossings)add(c)
  const branch=s.construction.defense_link
  if(branch)add({...branch,base:true,fortLink:true})
}
// Where Copper Crown crosses the retained steps, grade both shoulders down
// to the stair edge. Preserve the surveyed flight itself and taper the cut
// outside the four-unit trail so the rest of the ridge remains steep.
const [ridgeStart,ridgeBend]=pilotLanes.find(l=>l.name==='Flint Ridge second exit').points_XZY
function copperApproach(x,z,y){
  if(x<258||x>288||z< -346||z> -314)return y
  const offset=Math.abs(x-273-(z+327)*.268)
  if(offset>=7)return y
  const [a,b,h]=ridgeStart,dx=ridgeBend[0]-a,dz=ridgeBend[1]-b
  const t=((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)
  if(t<0||t>1)return y
  const edge=Math.hypot(x-a-t*dx,z-b-t*dz)-2
  if(edge<=0)return y
  const ramp=mix(h,ridgeBend[2],t)+edge*1.1
  return mix(y,Math.min(y,ramp),clamp((7-offset)/4))
}
// Spatial bins keep movement and server-side checks independent of the full route count.
const bin=(x,z)=>Math.floor(x/8)+256*Math.floor(z/8)
function indexBox(map,x,z,u,v,pad,item){
  for(let j=Math.floor((Math.min(z,v)-pad)/8);j<=Math.floor((Math.max(z,v)+pad)/8);j++)
    for(let i=Math.floor((Math.min(x,u)-pad)/8);i<=Math.floor((Math.max(x,u)+pad)/8);i++){
      const k=i+j*256
      if(!map.has(k))map.set(k,[])
      map.get(k).push(item)
    }
}
const laneBins=new Map(),treeBins=new Map(),padBins=new Map(),pondBins=new Map(),shortcutBins=new Map()
const empty=[]
for(const p of structures)indexBox(padBins,...p.bounds_XZ,3,p)
for(const p of pilotPonds)indexBox(pondBins,p.x,p.z,p.x,p.z,Math.max(p.width_X,p.depth_Z)/2+4,p)
for(const r of shortcuts){
  const [[x,z],[u,v]]=r.shortcut_XZY
  indexBox(shortcutBins,x,z,u,v,20,r)
}
for(const t of pilotTrees)if(!inPrison(t.x,t.z)&&!inRift(t.x,t.z,17))indexBox(treeBins,t.x,t.z,t.x,t.z,t.walkRadius+.17,t)
for(const lane of pilotLanes){
  if(lane===deck)continue
  const points=lane.points_XZY
  for(let i=1;i<points.length;i++){
    const [x,z,y]=points[i-1],[u,v,h]=points[i],dx=u-x,dz=v-z
    const seg={x,z,y,dx,dz,dy:h-y,inv:1/(dx*dx+dz*dz),lane,r:lane.width/2}
    indexBox(laneBins,x,z,u,v,seg.r+2,seg)
  }
}
export function laneAt(x,z,margin=0){
  let best=null,d2=Infinity
  const segments=laneBins.get(bin(x,z))
  if(!segments)return null
  for(const s of segments){
    if(s.lane.climb)continue
    const dx=x-s.x,dz=z-s.z,t=clamp((dx*s.dx+dz*s.dz)*s.inv)
    const dist=(dx-t*s.dx)**2+(dz-t*s.dz)**2
    if(dist>d2||dist>(s.r+margin)**2+1e-6)continue
    d2=dist
    best={lane:s.lane,y:s.y+s.dy*t,edge:Math.sqrt(dist)-s.r}
  }
  // The 3-unit through road and the Ember Hill branch share a level
  // junction. Taper back to their separate grades beyond the overlap.
  if(best&&best.lane.districtId==='04'&&(best.lane.id==='04-2'||best.lane.fortLink)){
    const [u,v,h]=emberJunction,d=Math.hypot(x-u,z-v)
    if(d<7)best.y=mix(h,best.y,clamp((d-3.25)/3.75))
  }
  return best
}
const emberJunction=pilotLanes.find(l=>l.name==='Ember Hill flank link').points_XZY[0]
const pondDistance=(p,x,z)=>Math.hypot((x-p.x)*2/p.width_X,(z-p.z)*2/p.depth_Z)
export function pilotWet(x,z,margin=0){
  if(z<OLD_NORTH||!inPilot(x,z))return false
  if(courtWater(x,z))return true
  if(moatWet(x,z)||Math.abs(x-riverX(z))<riverHalf(z)+margin)return true
  return (pondBins.get(bin(x,z))??empty).some(p=>z>=(p.clip_min_Z??-Infinity)-margin&&z<=(p.clip_max_Z??Infinity)+margin&&
    pondDistance(p,x,z)<1+2*margin/Math.min(p.width_X,p.depth_Z))
}
const reeds=pilotPonds.find(p=>p.name==='P4')
const yard=sheet.structures.find(p=>p.name==='Web field')
// Cut both approaches into the hillside. Extend the flat cross section to
// whole mesh columns so both edges of the 3 u passage share the same grade.
function yardApproach(x,z,y){
  const [center,front]=yard.opening_XZ,back=yard.exit_XZ[1]
  const distance=Math.max(z-front,back-z)
  if(distance<=0)return y
  const run=z>front?4:6
  const shoulder=Math.abs(x-center)-Math.ceil(yard.clear_width/2)
  const blend=clamp(1-Math.max(shoulder,distance-run)/3)
  if(!blend)return y
  const rise=yard.approach_ground_Y-yard.pad_Y
  return mix(y,yard.pad_Y+rise*Math.max(0,2*distance-1),blend)
}
// Tusk Crest's Escape trail climbs straight behind the monolith. Keep the
// surveyed ridge intact. Ease its toe into the low meadow to the southeast.
const monolith=pads.find(p=>p.name==='Summit monolith')
function monolithApproach(x,z,y){
  const [west,north,east,south]=monolith.bounds_XZ
  if(x<west-8||x>east+18||z<north-.5||z>south+29)return y
  const meadow=clamp((z-south-8)/10)
  const flank=Math.max(0,west-.5-x)/(3+4*meadow)
  const turn=clamp((x-east-9.5)/5)
  const back=Math.max(0,north+2.5+2.5*turn-z)/(3-1.8*turn)
  const toe=clamp((z-south-17)/12)
  const edge=clamp(Math.hypot(flank,back,toe*toe*(3-2*toe)))
  if(edge===1)return y
  // Keep the south apron level. Pick up the east ramp beyond the first
  // full mesh column, so its triangle does not tilt the pad's outer edge.
  const eastRun=Math.max(0,x-east-.5)
  const rise=Math.hypot(.32*eastRun+.16*clamp(eastRun/5),.13*Math.max(0,z-south-2.5))
  const floor=Math.min(y,monolith.pad_Y+rise)
  // On the west, use the original ridge to avoid cutting its already
  // recessed foundation twice. Never raise a surveyed vertex.
  const hill=flank>0?ridge(x,z):y
  return Math.min(y,mix(floor,hill,edge))
}
// Grade a small home shelf on steep outer faces without flattening the approach.
const shelves=[survey,...records].flatMap(s=>s.spawns).filter(p=>
 ['E175','E176','E179','E201','E203','E205','E207','E332','E356','E388','E116','A82','A81','A84'].includes(p.id))
function ridge(x,z){
 const old=surveyHeight(x,z)
 let hill=mountain(x,z,old)
 // Keep the eastern shoulder off the boar camps and the Juniper approach.
 if(x>115&&x<235&&z>-120){
   const t=clamp(Math.min((x-142)/23,(z+92)/12))
   hill=mix(old,hill,t*t*(3-2*t))
 }
 // Preserve the valley entrances at the cart, trail shelter and southern ford.
 const turnout=Math.min(Math.hypot(x+90,z+57.5)-9,Math.hypot(x-290,z+87)-12,Math.hypot(x-6,z+48)-15)
 return cloudHeight(x,z,mix(old,hill,clamp(turnout/8)))
}
// Flat north forecourt. Preserve the channel, timber crossing and two recessed pools.
function forecourt(x,z){
  return clamp(Math.max(-z-16,-82-x,x-143)/17)
}
// Stormback skirts the southwest stands. Keep the Court floor and its apron
// intact, then restore the ridge before the nearest trail turn at radius 62.9.
function stormbackWeight(x,z){
  if(x>=-335||z<=-575)return 0
  return clamp((-335-x)/15)*clamp((z+575)/15)*clamp((Math.hypot(courtX(x)+320,z+600)-61)/1.25)
}
function earthwork(x,z){
  if(z<OLD_NORTH)return northHeight(x,z)
  let y=ridge(x,z)
  for(const p of shelves){
    if(Math.abs(x-p.x)>8||Math.abs(z-p.z)>8)continue
    const d=Math.hypot(x-p.x,z-p.z)
    if(d<8){
      const level=p.id==='E203'?ridge(-148,-524):p.id==='E207'?ridge(-324,-524):p.id==='A84'?6:p.id==='E179'?p.Y:ridge(p.x,p.z)
      y=mix(y,level,clamp((8-d)/3))
    }
  }
  // Keep the town threshold level. Rise gently to the bank before grading
  // the watercourse, lanes and pads on the shared terrain mesh.
  if(z>-34&&Math.abs(x)<35){
    const t=clamp(Math.hypot(Math.max(0,Math.abs(x)-15),Math.max(0,-z-14))/20)
    const approach=clamp((-z-5)/11)
    y=mix(.91*approach*approach*(3-2*approach),y,t*t*(3-2*t))
  }
  const channel=Math.abs(x-riverX(z))-riverHalf(z)
  if(channel<2){
    const water=.65-.00025*z
    let bed=water-.85
    for(const c of crossings)bed=mix(bed,c.bed_Y,clamp(1-Math.abs(c.z-z)/3))
    y=channel<=0?bed:mix(water+.25,Math.max(y,water+.25),channel/2)
  }
  for(const p of pondBins.get(bin(x,z))??empty){
    if(Math.abs(x-p.x)>p.width_X/2+3||Math.abs(z-p.z)>p.depth_Z/2+3)continue
    const r=pondDistance(p,x,z),clip=p.clip_min_Z??-Infinity,far=p.clip_max_Z??Infinity
    const edge=Math.max((r-1)*Math.min(p.width_X,p.depth_Z)/2,clip-z,z-far)
    if(edge<=0)y=mix(p.bed_Y,p.water_Y,Math.max(clamp(2*r-1),clamp(1-(z-clip)/2),clamp(1-(far-z)/2)))
    else if(edge<2)y=mix(p.water_Y+.25,y,edge/2)
  }
  const lane=laneAt(x,z,2)
  if(lane){
    const {lane:l,edge}=lane
    // The merchant deck crosses an open channel. Cut terrain under suspended flights.
    if(l.crossing_type&&!['Ford','Escape'].includes(l.crossing_type)&&channel<0)y=Math.min(y,lane.y-.4)
    else{
      const level=l.climb||l.crossing_type==='Fortified'||exits.includes(l)&&l!==exits[1]?
        Math.min(y,lane.y):lane.y
      y=mix(y,level,clamp(1-edge/2))
    }
  }
  y=copperApproach(x,z,y)
  for(const t of shortcutBins.get(bin(x,z))??empty)for(const [a,b,h] of t.shortcut_XZY)
    y=mix(y,h,clamp(1+t.landing_diameter_u/2-Math.hypot(x-a,z-b)))
  for(const pad of padBins.get(bin(x,z))??empty){
    const [a,b,c,d]=pad.bounds_XZ
    const weight=pad.name==='Sunken amphitheater'?1-stormbackWeight(x,z):1
    y=mix(y,pad.pad_Y,weight*clamp(1-Math.max(a-x,b-z,x-c,z-d)/2))
  }
  y=castleBed(x,z)??yardApproach(x,z,y)
  if(Math.abs(courtX(x)+320)<68&&Math.abs(z+600)<68)y=mix(y,6,(1-stormbackWeight(x,z))*clamp((67-Math.hypot(courtX(x)+320,z+600))/6))
  y=monolithApproach(x,z,y)
  const grade=forecourt(x,z)
  if(grade<1){
    const riverBank=clamp((3-channel)/2)
    const bed=Math.min(y,0)
    y=mix(mix(bed,Math.min(y,.91),riverBank),y,grade*grade*(3-2*grade))
  }
  // The raised reeds pond crosses the town grade. Seal both sides
  // of its waterline before the mesh interpolates the curved rim.
  if(x>66&&x<80&&z> -44&&z< -26){
    const edge=(pondDistance(reeds,x,z)-1)*5
    const weight=clamp(Math.min((edge+2.5)/1.8,(1-edge)/.1))
    y=mix(y,reeds.water_Y+.25,weight)
  }
  const fade=clamp(Math.min(x-west,z-OLD_NORTH,southZ-z)/3)
  return fade===1?y:mix(legacyElevation(x,z),y,fade)
}

// Grade8 uses the NW–SE diagonal. Keep that diagonal on each subdivision.
// Reuse the same vertices for CPU sampling, rendering and cover.
const xAxis=[west],zAxis=[southZ]
for(let x=Math.floor(west)+1;x<=east;x++)xAxis.push(x)
for(let z=southZ-.5;z>=OLD_NORTH;z-=.5)zAxis.push(z)
const edgeRow=zAxis.length-1
for(let z=OLD_NORTH-2;z>=northZ;z-=2)zAxis.push(z)
const meshRow=z=>z<OLD_NORTH?edgeRow+Math.floor((OLD_NORTH-z)/2):Math.floor((southZ-z)*2)
const cols=xAxis.length,rows=zAxis.length
const heights=new Float32Array(cols*rows).fill(NaN)
function vertex(i,j){
  const k=i+j*cols
  if(Number.isNaN(heights[k]))heights[k]=carveRift(xAxis[i],zAxis[j],earthwork(xAxis[i],zAxis[j]),earthwork)
  return heights[k]
}
export function pilotGround(x,z){
  if(!inPilot(x,z))return null
  const i=Math.min(cols-2,Math.max(0,Math.floor(x)-xAxis[1]+1)),j=Math.min(rows-2,meshRow(z))
  const u=(x-xAxis[i])/(xAxis[i+1]-xAxis[i]),v=(zAxis[j]-z)/(zAxis[j]-zAxis[j+1])
  const b=vertex(i+1,j),c=vertex(i,j+1)
  const base=u+v<=1?vertex(i,j)*(1-u-v)+b*u+c*v:vertex(i+1,j+1)*(u+v-1)+b*(1-v)+c*(1-u)
  if(Math.abs(x+13)>6.4||z> -886||z< -914)return base
  return base+Math.max(0,4.8-base)*Math.min(1,(-886-z)/5,(z+914)/5)
}
// Grade each small fighting shelf once, before building the render buffers.
// Keep permanent lanes, banks and foundations intact. An unsafe cut is discarded.
export function stableFooting(x,z){
  const h=pilotTravel(x,z)
  return Math.abs(pilotTravel(x+.5,z)-h)<=.6&&Math.abs(pilotTravel(x-.5,z)-h)<=.6&&
    Math.abs(pilotTravel(x,z+.5)-h)<=.6&&Math.abs(pilotTravel(x,z-.5)-h)<=.6
}
export function gradeShelf(p){
  terrain.invalidate()
  const original=[]
  const i0=Math.floor(p.x-west),j0=meshRow(p.z)
  for(let i=Math.max(0,i0-2);i<=Math.min(cols-1,i0+3);i++)
    for(let j=Math.max(0,j0-4);j<=Math.min(rows-1,j0+5);j++){
      const x=xAxis[i],z=zAxis[j],r=Math.hypot(x-p.x,z-p.z)
      if(r>2.1||inRift(x,z)||laneAt(x,z)||pilotWet(x,z,.25)||padBins.has(bin(x,z)))continue
      const k=i+j*cols,h=vertex(i,j)
      original.push([k,h])
      heights[k]=mix(h,p.y,clamp((2.1-r)/.95))
    }
  const {x,z,anchor:a}=p
  if(!pilotClear(a.x,a.z,x,z)||!pilotClear(x,z,a.x,a.z))
    for(const [k,h] of original)heights[k]=h
  p.y=pilotTravel(x,z)
}
// Renderers share read-only arrays. Shelf changes preserve topology.
const terrain=terrainCache(xAxis,zAxis,vertex)
export function prepareTerrain(){return terrain.prepare(
  typeof __TERRAIN_WORKER__==='string'?{code:__TERRAIN_WORKER__,surveys:{pilot:data,district:batch},heights}:null
)}
export function pilotMesh(){return terrain.get()}

// The deck and valley share a plan. Layer changes are legal only at a landing.
const [sx,sz]=deck.points_XZY[0],[nx,nz]=deck.points_XZY.at(-1)
const span=Math.hypot(nx-sx,nz-sz),ux=(nx-sx)/span,uz=(nz-sz)/span
const station=(x,z)=>(x-sx)*ux+(z-sz)*uz
// Five-decimal waypoints rotate the offset at the short final plank by 0.00003 u.
const deckEpsilon=.0001
const overDeck=(x,z)=>Math.abs((x-sx)*uz-(z-sz)*ux)<=deck.width/2+deckEpsilon
export function pilotDeck(x,z){
  const s=station(x,z)
  if(s< -deckEpsilon||s>span+deckEpsilon||!overDeck(x,z))return null
  const t=clamp(s/span)
  return 32-24*t*(1-t)
}
const fork=(x,z)=>overDeck(x,z)&&Math.min(Math.abs(station(x,z)),Math.abs(span-station(x,z)))<=1.1
export function pilotUpper(x,z,prevX,prevZ,wasUpper=false){
  if(pilotDeck(x,z)===null)return false
  const s=station(x,z)
  const prev=station(prevX,prevZ),heading=prev<span/2?s-prev:prev-s
  const lateral=Math.abs((x-prevX)*uz-(z-prevZ)*ux)
  return s>.00001&&s<span-.00001&&(wasUpper||fork(prevX,prevZ)&&heading>lateral)
}
export function pilotTravel(x,z,upper=false){
  if(!inPilot(x,z))return null
  if(z<OLD_NORTH||!upper&&inRift(x,z))return pilotGround(x,z)
  if(upper){
    const h=pilotDeck(x,z)
    if(h!==null)return h
  }
  if(!upper&&Math.abs(x+13)<=6.4&&z<=-886&&z>=-914)return pilotGround(x,z)
  const floor=courtFloor(x,z)
  if(floor!==null)return floor
  const castle=castleFloor(x,z)
  if(castle!==null)return castle
  for(const pad of padBins.get(bin(x,z))??empty){
    const [a,b,c,d]=pad.bounds_XZ
    if(pad.name==='Sunken amphitheater'&&stormbackWeight(x,z)>0)return pilotGround(x,z)
    if(x>=a&&x<=c&&z>=b&&z<=d)return pad.pad_Y
  }
  if(pilotDeck(x,z)!==null&&(station(x,z)<.00001||station(x,z)>span-.00001))return 32
  const lane=laneAt(x,z)
  if(forecourt(x,z)<1&&!lane?.lane.crossing_type)return pilotGround(x,z)
  return lane?.y??pilotGround(x,z)
}
export function pilotStepLength(x,z,u,v,upper=false){
  const plan=Math.hypot(x-u,z-v)
  if(!inPilot(x,z)||!inPilot(u,v))return plan
  const high=upper||pilotUpper(u,v,x,z)
  return Math.hypot(plan,pilotTravel(u,v,high)-pilotTravel(x,z,high))
}
export function pilotShortcut(id,permanentLevel){
  const route=shortcuts.find(t=>t.id===id)??ascents.find(t=>t.id===id)??mountainRoutes.find(t=>t.id===id)??cloudCrossings.find(t=>t.id===id)
  const reason=!route?'Unknown shortcut':
    !Number.isFinite(permanentLevel)||permanentLevel<route.level?'Requires Agility '+route.level:null
  return {ok:!reason,reason,route}
}

const towersAtCrossing=crossings.filter(c=>c.crossing_type==='Fortified').flatMap(c=>
  [-1,1].map(sign=>({x:c.x+sign*(c.channel_X/2+1.5),z:c.z+sign*(c.width/2+2.03),top:c.points_XZY[1][2]+5.075})))
function wallTop(x,z){
  const stone=courtCover(x,z)
  if(stone!==-Infinity)return stone
  for(const t of towersAtCrossing)if(Math.abs(x-t.x)<1.115&&Math.abs(z-t.z)<1.115)return t.top
  for(const pad of padBins.get(bin(x,z))??empty){
    const [a,b,c,d]=pad.bounds_XZ
    const extra=pad.kind==='pass'?1.01:pad.kind==='arch'?1.81:pad.name==='Sunken amphitheater'?1:0
    if(x<=a-extra||x>=c+extra||z<=b||z>=d)continue
    if(!sheet.structures.includes(pad)){
      const top=surfaceTop(pad,x,z)
      if(Number.isFinite(top))return top
      continue
    }
    if(pad.kind==='solid'||Math.min(x-a,c-x)<pad.thickness)return pad.top_Y
    if(pad.kind==='room'&&Math.min(z-b,d-z)<pad.thickness&&
      Math.abs(x-pad.opening_XZ[0])>(z>(b+d)/2?pad.face_cut_width:pad.clear_width)/2+1e-8)return pad.top_Y
  }
  return -Infinity
}
export function trunkAt(x,z,physical=false){
  return treeBins.get(bin(x,z))?.find(t=>(x-t.x)**2+(z-t.z)**2<(physical?t.trunkRadius:t.walkRadius)**2)
}
function cloudWall(x,z){
  // Use the actual triangle plane. Cliff faces remain closed even across trail borders.
  const a=Math.floor(x),b=Math.ceil(z*2)/2
  const flip=x-a+2*(b-z)>1
  const h=pilotGround(flip?a+1:a,flip?b-.5:b)
  const dx=pilotGround(a+1,b)-h,dz=2*(pilotGround(a,b-.5)-h)
  return flip?dz*dz/4+4*dx*dx>.87**2:dx*dx+dz*dz>.87**2
}
export function pilotBlocked(x,z,upper=false){
  if(!inPilot(x,z))return false
  if(z<OLD_NORTH)return upper||northBlocked(x,z)
  if(upper)return pilotDeck(x,z)===null
  if(rampartBlocked(x,z)||lowCoverBlocked(x,z))return true
  if(inCloud(x,z)&&x>=136&&!(x>=236&&z<=-902)&&!mountain(x,z)&&cloudWall(x,z))return true
  if(shafts.some(s=>x>=s.xMin&&x<=s.xMax&&z>=s.zNorth&&z<s.zSouth-1.500001))return true
  if(wallTop(x,z)>-Infinity||trunkAt(x,z))return true
  for(const t of shortcutBins.get(bin(x,z))??empty)
    if(shortcutBlocked(t,x,z))return true
  if(pilotWet(x,z)&&!(Math.abs(x+13)<=6&&z<=-891&&z>=-909)&&!laneAt(x,z)?.lane.crossing_type)return true
  return false
}
export function pilotCover(x,y,z,u,h,v){
  const steps=Math.max(1,Math.ceil(Math.hypot(u-x,v-z,h-y)*8))
  for(let i=0;i<=steps;i++){
    const t=i/steps,a=mix(x,u,t),b=mix(z,v,t),height=mix(y,h,t)
    if(!inPilot(a,b))continue
    const ground=pilotGround(a,b),high=pilotDeck(a,b)
    if(height<=(courtFloor(a,b)??ground)||height<=wallTop(a,b)||archCover(a,height,b))return true
    if(b< -953&&b>=-985)for(const p of padBins.get(bin(a,b))??empty)
      if((p.name==='Gatehouse'||p.name==='Guard room')&&overheadCover(p,a,height,b))return true
    if(high!==null&&height>=high-1&&height<=high)return true
    for(const t of shortcutBins.get(bin(a,b))??empty)
      if(height<=ground+t.obstacle_height_u&&shortcutBlocked(t,a,b,true))return true
    const tree=trunkAt(a,b,true)
    if(tree&&height<=ground+tree.height_target*1.38)return true
    const room=sheet.structures[0],[l,n,r,s]=room.bounds_XZ
    if(a>l&&a<r&&b>n&&b<s&&height>=room.top_Y-.4&&height<=room.top_Y)return true
  }
  return false
}

// Clip a movement leg once. The unchanged outer world checks the two tails.
export function pilotClip(x,z,u,v){
  if(Math.max(x,u)<west||Math.min(x,u)>east||Math.max(z,v)<northZ||Math.min(z,v)>southZ)return null
  let lo=0,hi=1
  if(x!==u){
    const a=(west-x)/(u-x),b=(east-x)/(u-x)
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
  }
  if(z!==v){
    const a=(northZ-z)/(v-z),b=(southZ-z)/(v-z)
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
  }
  return hi<lo?null:[lo,hi]
}
// Steep steps must follow a marked trail. A nearby switchback does not
// authorize walking across its cliff, even in very small movement ticks.
function followsTrail(x,z,dx,dz,grade){
  for(const s of laneBins.get(bin(x,z))??empty){
    if(!s.lane.climb)continue
    const a=x-s.x,b=z-s.z,t=clamp((a*s.dx+b*s.dz)*s.inv)
    if((a-t*s.dx)**2+(b-t*s.dz)**2>s.r*s.r)continue
    // Grid turns and diagonal side sweeps can cross the surveyed heading.
    // Glacier Spine has a steeper surveyed turn. Retain the usual cap off its centerline.
    if(Math.max(Math.abs(dx),Math.abs(dz))<=1.000001 &&
       (a-t*s.dx)**2+(b-t*s.dz)**2<=1.5**2 &&
       (grade<=2.400001 || s.lane.glacier&&grade<=3.2))return true
    if(grade>2.400001)continue
    if((dx*s.dx+dz*s.dz)**2*s.inv>=.75*(dx*dx+dz*dz))return true
  }
  return false
}
export function pilotClear(x,z,u,v,upper=false){
  if(upper){
    if(pilotDeck(x,z)===null)return false
    if(pilotDeck(u,v)!==null)return true
    if(!fork(x,z))return false
  }
  if(lowCoverCuts(x,z,u,v))return false
  // A lower path cannot jump from the abutment to the covered valley.
  const startFork=fork(x,z),endFork=fork(u,v)
  if(startFork&&endFork)return true
  if((startFork&&pilotUpper(u,v,x,z)||endFork&&pilotUpper(x,z,u,v))&&
     Math.abs(station(x,z)-station(u,v))>1.2)return false
  const d=Math.hypot(u-x,v-z),n=Math.max(1,Math.ceil(d*6))
  let last=pilotTravel(x,z),lastBin
  // Check the complete segment against each trunk, including grazing contacts.
  const dx=u-x,dz=v-z
  for(let i=0;i<=n;i++){
    const a=mix(x,u,i/n),b=mix(z,v,i/n)
    if(pilotBlocked(a,b))return false
    const cell=bin(a,b)
    if(cell!==lastBin&&d>0){
      lastBin=cell
      for(const tree of treeBins.get(cell)??empty){
        const t=clamp(((tree.x-x)*dx+(tree.z-z)*dz)/(d*d))
        if((x+t*dx-tree.x)**2+(z+t*dz-tree.z)**2<tree.walkRadius**2)return false
      }
    }
    const h=pilotTravel(a,b)
    if(i&&(inCourt(a,b)||inCourt(mix(x,u,(i-1)/n),mix(z,v,(i-1)/n)))){
      if(Math.abs(h-last)>.338)return false
      last=h
      continue
    }
    // Reject climbing steep exposed rock and jumping off elevated flights.
    if(i&&Math.abs(h-last)>d/n*.62487+1e-8){
      const p=mix(x,u,(i-1)/n),q=mix(z,v,(i-1)/n)
      const lane=laneAt(a,b)?.lane
      // Permit a short transition at the lip of a built path, never a cliff.
      const mx=(a+p)/2,mz=(b+q)/2
      const lip=Math.abs(h-last)<=d/n*1.2&&
        (laneAt(mx,mz,.5)||(!inCloud(mx,mz)&&mountain(mx,mz,0)===0&&mz>=OLD_NORTH))
      if(!lip&&(!lane||lane!==laneAt(p,q)?.lane)&&
         !followsTrail((a+p)/2,(b+q)/2,u-x,v-z,Math.abs(h-last)*n/d))return false
    }
    last=h
  }
  return true
}
export const pilotForks=[{x:sx,z:sz},{x:nx,z:nz}]
// Treat a click under the span as a trip down the measured side stairs.
// Smoothing this leg in plan view could incorrectly put a walker on the deck.
export function pilotStairs(start,end){
  const index=pilotForks.findIndex(f=>Math.hypot(f.x-start.x,f.z-start.z)<.001)
  if(index<0||laneAt(end.x,end.z)?.lane!==exits[1])return null
  const route=index===0?exits[0].points_XZY:exits[2].points_XZY.slice().reverse()
  const steps=route.slice(1).map(([x,z])=>({x,z}))
  if(Math.hypot(steps.at(-1).x-end.x,steps.at(-1).z-end.z)>.001)steps.push(end)
  return steps
}
export const pilotNodes=pads.flatMap(wallNodes).concat(courtNodes())
for(const z of [-782.434,-964.272])for(let x=226;x<=262;x+=6)pilotNodes.push([x,z])
for(const s of shafts)pilotNodes.push([s.xMin+.75,s.zSouth-.75],[s.xMax+.3,s.zSouth+.3])
for(const lane of pilotLanes){
  if(lane===deck)continue
  const points=lane.points_XZY
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[i+1]??a
    const count=Math.max(1,Math.ceil(length(a,b)/12))
    for(let j=0;j<count;j++)pilotNodes.push([mix(a[0],b[0],j/count),mix(a[1],b[1],j/count)])
  }
}
for(const t of survey.planting.map(t=>({...t,trunkRadius:Math.max(.22,t.height_target*.045)})))for(const side of [-1,1])for(const end of [-1,1])
  pilotNodes.push([t.x+side*(t.trunkRadius+.58),t.z+end*(t.trunkRadius+.58)])
for(const p of sheet.structures){
  const [a,b,c,d]=p.bounds_XZ
  for(const x of [a-.2,c+.2])for(const z of [b-.2,d+.2])pilotNodes.push([x,z])
  pilotNodes.push(p.opening_XZ)
  if(p.exit_XZ)pilotNodes.push(p.exit_XZ)
}


// A taut climbing line touches the upper hull of the finished mesh. Include
// every grid edge and triangle diagonal so the cable never cuts a convex lip.
function ascent(peak){
  const s=peak.shortcut,[x,z]=s.from_XZY,[u,v]=s.to_XZY
  const cuts=new Set([0,1])
  for(const [a,b] of [[x,u],[2*z,2*v],[x-2*z,u-2*v]]){
    for(let i=Math.floor(Math.min(a,b))+1;i<Math.max(a,b);i++)cuts.add((i-a)/(b-a))
  }
  const hull=[]
  for(const t of [...cuts].sort((a,b)=>a-b)){
    const a=mix(x,u,t),b=mix(z,v,t)
    const y=pilotGround(a,b)+Math.min(.12,t*5,(1-t)*5)
    while(hull.length>1){
      const p=hull.at(-2),q=hull.at(-1)
      if((q[2]-p[2])*(t-q[3])>(y-q[2])*(q[3]-p[3])+1e-10)break
      hull.pop()
    }
    hull.push([a,b,y,t])
  }
  const points=hull.map(p=>p.slice(0,3)),stations=[0]
  for(let i=1;i<points.length;i++)
    stations.push(stations.at(-1)+Math.hypot(...points[i].map((a,j)=>a-points[i-1][j])))
  // The pulley sets travel time. Keep the surveyed duration even over a longer convex face.
  const len=stations.at(-1),time=s.duration
  return {id:'UP-'+peak.name.replaceAll(' ',''),name:peak.name+' rope',level:s.level,
    direction:'Ascent',landing_diameter_u:4,shortcut_XZY:[points[0],points.at(-1)],
    travel_XZY:points,stations,ordinary_u:s.standard_length,shortcut_u:+len.toFixed(2),
    animation_overhead_s:.45,action_s:time,saved_run_s:s.saved_seconds}
}
export const ascents=[survey,...records].flatMap(s=>s.climbs.filter(p=>p.shortcut).map(ascent))

gradeCrossings(pilotGround)
gradeExits(pilotGround)
