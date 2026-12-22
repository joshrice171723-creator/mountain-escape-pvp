import batch from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {pilotBounds,pilotLanes,pilotGround,pilotTravel,pilotBlocked,pilotClear} from './pilot-ground.js'

// M07 integrated geometry only. The pilot data also holds a neighboring
// landing study. Flint Ridge itself belongs to the full district batch.
const districts=[...batch.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
const stats={routes:0,crossings:0,links:0,borders:0,borderSamples:0,laneSamples:0,directedLegs:0}
const issues=new Map(),routes=new Set(),crossings=new Set(),links=new Set()
const same=([x,z],[u,v])=>Math.hypot(x-u,z-v)<.001
const location=(x,z)=>[x,z].map(n=>Number(n.toFixed(4))).join(',')
function check(ok,id,detail){
  if(ok)return
  const entry=issues.get(id)??{count:0,first:detail}
  entry.count++
  issues.set(id,entry)
}
function sweep(id,points,width,upper=false){
  if(!(width>0&&points?.length>=2))return check(false,id,'invalid path or width')
  const strips=Math.ceil(width*4)
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],dx=u-x,dz=v-z,length=Math.hypot(dx,dz)
    if(!(length>0)){check(false,id,'zero length leg '+i);continue}
    const steps=Math.ceil(length*4)
    for(let j=0;j<=strips;j++){
      const offset=width*(j/strips-.5),a=x+dz*offset/length,b=z-dx*offset/length
      const c=u+dz*offset/length,d=v-dx*offset/length
      for(let k=0;k<=steps;k++){
        const t=k/steps,q=a+t*dx,r=b+t*dz
        stats.laneSamples++
        if(pilotBlocked(q,r,upper)||!Number.isFinite(pilotTravel(q,r,upper))){
          check(false,id,'blocked or missing surface '+location(q,r)+' leg '+i+' offset '+offset)
        }
      }
      for(const [p,q,r,s] of [[a,b,c,d],[c,d,a,b]]){
        stats.directedLegs++
        if(!pilotClear(p,q,r,s,upper))check(false,id,'leg '+i+' '+location(p,q)+' to '+location(r,s))
      }
    }
  }
}

function registered(id,lane,width,points){
  if(!lane)return check(false,id,'missing runtime lane')
  check(lane.width===width,id,'expected width '+width+' got '+lane.width)
  for(const [x,z] of points){
    if(!lane.points_XZY.some(p=>same(p,[x,z])))check(false,id,'missing waypoint '+location(x,z))
  }
}

function scheduled(id,path){
  const lane=pilotLanes.find(l=>l.name===path.name)
  registered(id,lane,path.width,path.points_XZY)
  for(const [x,z,y] of path.points_XZY){
    const actual=pilotTravel(x,z)
    if(!Number.isFinite(actual)||Math.abs(actual-y)>.002)
      check(false,id,location(x,z)+' expected Y '+y+' got '+actual)
  }
  sweep(id,path.points_XZY,path.width)
}

check(districts.length===20,'districts',districts.length)
check(pilotBounds.join(',')==='-425,-1120,425,0','bounds',pilotBounds.join(','))
for(const d of districts){
  const zone=d.routes[0].route_id.slice(0,2),sheet=d.survey.construction
  for(const r of d.routes){
    const id=r.route_id,upper=r.name==='Crownspan'
    check(!routes.has(id),id,'duplicate base route')
    routes.add(id)
    const lane=pilotLanes.find(l=>l.id===id||
      l.name===r.name&&(upper||(l.districtId??'06')===zone))
    registered(id,lane,r.width,r.points_XZ)
    sweep(id,r.points_XZ,r.width,upper)
  }
  for(const p of sheet.water.crossings){
    const id='crossing '+p.trial_id+' '+p.name
    check(!crossings.has(p.trial_id),id,'duplicate trial number')
    crossings.add(p.trial_id)
    scheduled(id,p)
  }
  const link=sheet.defense_link
  if(link){
    const id=zone+' '+link.name,flank=d.routes.find(r=>r.name==='Flank')
    check(flank?.points_XZ.some(p=>same(p,link.points_XZY[0])),id,'detached flank branch')
    check(sheet.defense?.banner_XZ&&same(sheet.defense.banner_XZ,link.points_XZY.at(-1)),id,'misses banner')
    links.add(zone)
    scheduled(id,link)
  }
}
stats.routes=routes.size
stats.crossings=crossings.size
stats.links=links.size
for(let i=1;i<=20;i++){
  const zone=String(i).padStart(2,'0')
  for(const suffix of ['06','08','11'].includes(zone)?[1,2,3]:[1,2]){
    const id=zone+'-'+suffix
    check(routes.has(id),id,'missing base route')
  }
  if(i<=16)check(crossings.has(i),'crossing '+i,'missing trial')
}
check(routes.size===43&&crossings.size===16,'schedule counts',[routes.size,crossings.size])
check([...links].sort().join(',')==='04,07,10,14,17','flank link districts',[...links].join(','))

// At a shared border, obstacles and river water are legitimate. Check the
// terrain on both sides everywhere and sweep open strips in both directions.
function border(id,x,z,u,v){
  stats.borders++
  const steps=Math.round(4*Math.hypot(u-x,v-z)),dx=x===u?.125:0,dz=z===v?.125:0
  let open=0
  for(let i=0;i<=steps;i++){
    const a=x+(u-x)*i/steps,b=z+(v-z)*i/steps
    stats.borderSamples++
    const y=pilotGround(a,b)
    for(const sign of [-1,1]){
      const h=pilotGround(a+sign*dx*.0008,b+sign*dz*.0008)
      if(!Number.isFinite(y)||!Number.isFinite(h)||Math.abs(y-h)>.01)
        check(false,id,'ground discontinuity '+location(a,b)+' Y '+y+' vs '+h)
    }
    const f=pilotClear(a-dx,b-dz,a+dx,b+dz),r=pilotClear(a+dx,b+dz,a-dx,b-dz)
    if(f!==r)check(false,id,'one-way seam '+location(a,b))
    if(f&&r)open++
  }
  check(open>0,id,'no traversable border samples')
}
for(const [i,d] of districts.entries()){
  const [w,n,e,b]=d.bounds_XZ
  for(const other of districts.slice(i+1)){
    const [l,t,r,s]=other.bounds_XZ,id=d.district+' / '+other.district
    const x=Math.max(w,l),z=Math.max(n,t),u=Math.min(e,r),v=Math.min(b,s)
    if((x===u&&z<v)||(z===v&&x<u))border(id,x,z,u,v)
  }
}
check(stats.borders===28,'shared borders',stats.borders)
console.log('M07 integrated route and border sweep',stats)
if(issues.size){
  for(const [id,{count,first}] of issues)console.error(id+' ('+count+')',first)
  process.exitCode=1
}
