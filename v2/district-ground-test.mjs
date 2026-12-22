import {inRift} from './rift-clearance.js'
import {pathTo,gridSweep} from './navigation.js'
import {ICE_GATES,ICE_GATE_HALF} from './ice-gates.js'
import data from './district-data.json' with {type:'json'}
import {pilotGround,pilotMesh,pilotTravel,pilotLanes,pilotWet,pilotBlocked,
  pilotClear,pilotTrees,pilotCover,trunkAt} from './pilot-ground.js'

const failures=new Map()
const counts={triangles:0,causeway:0,clearedTrees:0,roughShoulders:0,steepSamples:0,lanes:0,legs:0,trees:0,ponds:0,sites:0,seams:0}
const round=n=>Number.isFinite(n)?+n.toFixed(4):String(n)
function check(ok,id,...details){
  if(ok)return
  const group=failures.get(id)??{count:0,examples:[]}
  group.count++
  if(group.examples.length<2)group.examples.push(details.map(v=>typeof v==='number'?round(v):v).join(' '))
  failures.set(id,group)
}
function close(id,x,z,y,target,tolerance=.002){
  check(Number.isFinite(y)&&Math.abs(y-target)<=tolerance,id,x,z,'Y',y,'expected',target)
}
function passage(id,x,z,u,v){
  for(const [a,b,c,d] of [[x,z,u,v],[u,v,x,z]]){
    check(pilotClear(a,b,c,d),id,a,b,'to',c,d)
    counts.legs++
  }
}

const districts=data.districts.slice(0,5)
check(districts.length===5,'district count',districts.length)
const {positions,indices}=pilotMesh()
check(positions.length>0&&positions.length%3===0&&indices.length>0&&indices.length%3===0,
  'mesh buffers',positions.length,indices.length)
const sampled=new Set()
for(let i=0;i<indices.length;i+=3*211){
  const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2]
  const mean=j=>(positions[a+j]+positions[b+j]+positions[c+j])/3
  const x=mean(0),z=mean(2)
  // The separate ice-wall causeway crosses the riverbed on a raised deck.
  let expected=mean(1)
  if(Math.abs(x-ICE_GATES[0])<=ICE_GATE_HALF+.4&&z>=-914&&z<=-886){
    const weight=Math.min(1,(-886-z)/5,(z+914)/5)
    expected+=Math.max(0,4.8-expected)*weight
    close('causeway travel',x,z,pilotTravel(x,z),expected)
    counts.causeway++
  }
  close('mesh interpolation',x,z,pilotGround(x,z),expected)
  for(const d of districts){
    const [w,n,e,s]=d.bounds_XZ
    if(x>w&&x<e&&z>n&&z<s)sampled.add(d.district)
  }
  counts.triangles++
}

// M12A made survey Y historical. Check the ground the player actually
// traverses and measure steep samples separately from two-way access.
function climbLeg(id,x,z,u,v){
  const steps=Math.ceil(Math.hypot(u-x,v-z)),span=Math.hypot(u-x,v-z)/steps
  let last
  for(let j=0;j<=steps;j++){
    const a=x+(u-x)*j/steps,b=z+(v-z)*j/steps,h=pilotGround(a,b)
    close(id+' terrain contact',a,b,pilotTravel(a,b),h)
    if(j&&Math.abs(h-last)>span*Math.tan(32*Math.PI/180))counts.steepSamples++
    last=h
  }
}
function laneTest(id,lane){
  const {width,points_XZY:points}=lane
  counts.lanes++
  if(!(width>0&&points?.length>=2))return check(false,id,'invalid width or path')
  if(!lane.climb)for(const [x,z,y] of points){
    // A rift replaces the original tread with the portal pad.
    close(id+' height',x,z,pilotTravel(x,z),inRift(x,z)?pilotGround(x,z):y)
  }
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],length=Math.hypot(u-x,v-z)
    if(!(length>0)){check(false,id+' collapsed leg',i,x,z);continue}
    if(lane.climb)climbLeg(id,x,z,u,v)
    for(const side of [-1,0,1]){
      const k=side*width/(2*length),dx=k*(v-z),dz=k*(x-u)
      // Natural trail shoulders narrow at cliffs. Engineered roads and
      // every mountain centerline still require full two-way clearance.
      if(lane.climb&&side){
        if(!pilotClear(x+dx,z+dz,u+dx,v+dz)||!pilotClear(u+dx,v+dz,x+dx,z+dz))counts.roughShoulders++
      }else passage(id+' edge '+side,x+dx,z+dz,u+dx,v+dz)
    }
  }
}

function siteTest(zone,s){
  counts.sites++
  const id=zone+' '+s.name,[x,z]=s.opening_XZ
  const [w,n,e,b]=s.bounds_XZ
  if(s.kind==='solid'){
    const u=(w+e)/2,v=(n+b)/2
    passage(id+' apron',x-1.5,z+1,x+1.5,z+1)
    if(s.name==='Summit monolith'){
      // An isolated flat apron is insufficient. Walk from the terrace.
      for(const [a,b,c,d] of [[233.5,-69.5,x-1.5,z+1],[x-1.5,z+1,233.5,-69.5]]){
        const path=pathTo(a,b,c,d,false,false,5000)
        check(path.at(-1)?.x===c&&path.at(-1)?.z===d,id+' approach',a,b,c,d)
        let last={x:a,z:b}
        for(const p of path){
          check(gridSweep(null,last.x,last.z,p.x,p.z),id+' approach step',p.x,p.z)
          last=p
        }
      }
    }
    check(pilotBlocked(u,v),id+' hull',u,v)
    check(pilotCover(u,s.pad_Y+.4,b+.2,u,s.pad_Y+.4,v),id+' cover',u,v)
    return
  }
  for(const [mouth,dir,width] of [[s.opening_XZ,-1,s.face_cut_width],[s.exit_XZ,1,s.clear_width]]){
    if(!mouth)continue
    const [u,v]=mouth,label=id+(dir<0?' entrance':' exit')
    for(const side of [-1,0,1]){
      const a=u+side*(width/2-.01)
      passage(label,a,v-dir*.3,a,v+dir*(s.thickness+.1))
    }
    close(label+' pad',u,v,pilotTravel(u,v),s.pad_Y,.025)
    check(!pilotCover(u,s.pad_Y+1.5,v-dir*.3,u,s.pad_Y+1.5,v+dir*.7),label+' sightline',u,v)
  }
  if(s.exit_XZ){
    const [u,v]=s.exit_XZ
    passage(id+' aisle',x,z-1,u,v+1)
  }else if(s.kind==='deck')passage(id+' apron',x,z-1,x,n+1)
}

function pondTest(zone,p){
  counts.ponds++
  const {x,z,width_X:w,depth_Z:d,bed_Y,water_Y}=p,id=zone+' '+p.name
  close(id+' bed',x,z,pilotGround(x,z),bed_Y)
  check(pilotWet(x,z)&&pilotBlocked(x,z),id+' pool',x,z)
  if(p.name==='P4'){
    for(let i=0;i<360;i++){
      const angle=i*Math.PI/180,a=x+w*.5*Math.cos(angle),b=z+d*.5*Math.sin(angle)
      const y=pilotGround(a,b)
      check(y>=water_Y,id+' sealed rim',a,b,y)
      if(i%90===0)close(id+' lip',a,b,y,water_Y+.25)
    }
  }
  for(const [dx,dz] of [[w/2,0],[-w/2,0],[0,d/2],[0,-d/2]]){
    const a=x+dx,b=z+dz
    if(b<p.clip_min_Z)continue
    check(pilotWet(x+dx*.75,z+dz*.75),id+' inner bank',a,b)
    const y=pilotGround(a,b)
    check(Number.isFinite(y)&&y>=water_Y-.05,id+' low rim',a,b,y,'water',water_Y)
  }
}

const trees=new Map(pilotTrees.map(t=>[t.name,t]))
for(const [index,d] of districts.entries()){
  const zone=String(index+1).padStart(2,'0'),s=d.survey,c=s.construction
  check(sampled.has(d.district),zone+' missing mesh',d.district)
  check(s.planting.length===[375,278,346,333,327][index],zone+' trees',s.planting.length)
  check(s.spawns.length===[25,21,30,25,34][index],zone+' homes',s.spawns.length)
  check(c.structures.length===3,zone+' structures',c.structures.length)
  for(const m of s.climbs){
    const {x,z,Y}=m.peak
    close(m.name+' raised summit',x,z,pilotGround(x,z),Y*1.25)
  }
  for(const {name,x,z} of s.planting){
    counts.trees++
    const t=trees.get(name)
    check(t?.x===x&&t?.z===z,zone+' tree position',name,x,z,'found',t?.x,t?.z)
    // Surface portals remove trees from rendering and collision together.
    if(inRift(x,z,17)){
      counts.clearedTrees++
      check(!trunkAt(x,z),zone+' portal trunk',name,x,z)
      continue
    }
    check(trunkAt(x,z)?.name===name&&pilotBlocked(x,z),zone+' trunk',name,x,z)
    const y=pilotGround(x,z)+1
    check(pilotCover(x-.4,y,z,x+.4,y,z),zone+' trunk cover',name,x,z)
  }
  const lanes=pilotLanes.filter(l=>l.districtId===zone)
  for(const route of d.routes){
    const lane=lanes.find(l=>l.name===route.name)
    check(lane?.width===route.width,route.route_id+' route width',lane?.width,route.width)
    for(const [x,z] of route.points_XZ){
      check(lane?.points_XZY.some(([u,v])=>Math.hypot(x-u,z-v)<.001),route.route_id+' waypoint',x,z)
    }
  }
  for(const lane of lanes){
    const route=d.routes.find(r=>r.name===lane.name)
    laneTest((route?.route_id??zone)+' '+lane.name,lane)
  }
  for(const site of c.structures)siteTest(zone,site)
  for(const pond of c.water.ponds)pondTest(zone,pond)
  // Compare both one-sided limits at internal seams. The two districts
  // share one surface, so neither side should revert to the legacy grade.
  const [w,n,e,b]=d.bounds_XZ
  function seam(x,z,dx,dz){
    counts.seams++
    const y=pilotGround(x,z)
    // Engineered trails cross open bays above soil. Both surfaces must
    // remain independently continuous where district ownership changes.
    const travel=pilotTravel(x,z)
    check(Number.isFinite(travel)&&travel>=y-.002,zone+' unsurfaced join',x,z,travel,y)
    for(const sign of [-1,1]){
      const u=x+sign*dx,v=z+sign*dz
      if(u< -425||u>425||v>0||v< -336)continue
      close(zone+' seam',u,v,pilotGround(u,v),y,.01)
      close(zone+' tread seam',u,v,pilotTravel(u,v),travel,.01)
    }
  }
  for(let x=w;x<=e;x+=5)for(const z of [n,b])seam(x,z,0,.0001)
  for(let z=n;z<=b;z+=2)for(const x of [w,e])seam(x,z,.0001,0)
}
console.log('M03 ground samples',counts)
if(failures.size){
  for(const [id,{count,examples}] of failures)console.error(id+' ('+count+')',examples.join(' | '))
  process.exitCode=1
}
