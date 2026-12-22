import {clearLine,nearestGrid} from './navigation.js'
import {cloudProgress} from './district-cloud.js'
import data from './district-data.json' with {type:'json'}
import {pilotTravel,surveyHeight} from './pilot-ground.js'

// Restore a stale character to the nearer surveyed final turn.
export function safeSummitReturn(x,z,level){
  const source=summitName(x,z)
  // A legacy point just outside a gate can round uphill onto a restricted tile.
  if(!source&&!summitNear(x,z))return null
  const tile=nearestGrid(null,x,z)
  const name=source??(tile&&summitName(tile.x,tile.z))
  if(!name||Math.max(requiredLevel(x,z),tile?requiredLevel(tile.x,tile.z):0)<=level)return null
  const peak=data.districts.flatMap(d=>d.survey.climbs).find(m=>m.name===name)
  const gates=peak.trails.map(t=>t.gate_XZY).sort((a,b)=>
    Math.hypot(a[0]-x,a[1]-z)-Math.hypot(b[0]-x,b[1]-z))
  for(const [u,v] of gates){
    let best=null,distance=1.5
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const a=Math.floor(u)+.5+i,b=Math.floor(v)+.5+j,d=Math.hypot(a-u,b-v)
      if(d>=distance||requiredLevel(a,b)>level||!clearLine(u,v,a,b))continue
      const q=nearestGrid(null,a,b)
      if(q?.x===a&&q.z===b){best={x:a,z:b,upper:false,route:null};distance=d}
    }
    if(best)return best
  }
  throw Error('No accessible summit return for '+name)
}
const epsilon=1e-7
const names=new Set(['Red Divide','Cloudstep','Glacier Spine'])

function mount({name,peak,agility,trails}){
  if(name==="Cloudstep")return {name,agility,peak,extent:42,progress:cloudProgress}
  const distance=([x,z])=>Math.hypot(x-peak.x,z-peak.z)
  const routes=trails.map(t=>{
    const points=t.waypoints_XZ_trailY_groundY,i=t.gate_index
    const [x,z,y]=t.gate_XZY
    const unit=([u,v])=>{
      const length=Math.hypot(u-x,v-z)
      return [(u-x)/length,(v-z)/length]
    }
    // The marker mesh uses the bisector of the incoming and outgoing trail.
    const [ax,az]=unit(points[i-1]),[bx,bz]=unit(points[i+1])
    const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz)
    const finish=points.slice(i)
    return {x,z,y,dx:dx/length,dz:dz/length,radius:t.width/length,
      points,width:t.width,reach:Math.max(...finish.map(distance))+t.width,
      apron:distance(finish.find(p=>p[2]===peak.Y))}
  })
  const extent=Math.max(...routes.map(g=>g.reach))
  const cap=Math.min(...routes.map(g=>g.apron))
  const threshold=Math.min(...routes.map(g=>g.y))
  const strips=[]
  for(const route of routes){
    const {points,width}=route
    for(let i=1;i<points.length;i++){
      const [x,z,y]=points[i-1],[u,v,h]=points[i]
      const dx=u-x,dz=v-z,len2=dx*dx+dz*dz
      if(distance(points[i])>extent+Math.sqrt(len2)+width/2)continue
      strips.push({x,z,y,dx,dz,dy:h-y,len2,r2:width*width/4,gateY:route.y})
    }
  }

  function progress(x,z){
    const r=Math.hypot(x-peak.x,z-peak.z)
    if(r>extent)return 0
    if(r<=cap)return 1
    // Glacier Spine's two gates have different travel heights. Use each
    // route's own grade up to the shared apron, including the lower approach.
    let nearest=Infinity,height,base=threshold
    for(const s of strips){
      const u=x-s.x,v=z-s.z,t=Math.min(1,Math.max(0,(u*s.dx+v*s.dz)/s.len2))
      const d2=(u-t*s.dx)**2+(v-t*s.dz)**2
      if(d2>nearest||d2>s.r2+epsilon)continue
      nearest=d2
      height=s.y+s.dy*t
      base=s.gateY
    }
    // Outside the trails, close any ascent through the adjacent terrain.
    // The survey grid covers future districts before their meshes are active.
    height??=pilotTravel(x,z)??surveyHeight(x,z)
    const fraction=Math.min(1,Math.max(0,(height-base)/(peak.Y-base)))
    for(const g of routes){
      const u=x-g.x,v=z-g.z,along=u*g.dx+v*g.dz
      if(Math.abs(along)<=g.radius&&Math.abs(u*g.dz-v*g.dx)<=g.radius)
        return along<=epsilon?0:Math.max(2*epsilon,fraction)
    }
    return fraction
  }
  return {name,agility,peak,extent,progress}
}

// Accept just the climb records so an offline survey check needs no game mutation.
export function summitRules(climbs){
  const mountains=climbs.filter(c=>names.has(c.name)).map(mount)
  function at(x,z){
    return mountains.find(m=>Math.abs(x-m.peak.x)<=m.extent&&Math.abs(z-m.peak.z)<=m.extent)
  }
  function summitAllowed(a,x,z,level){
    const m=at(x,z)
    if(!m||Number.isFinite(level)&&level>=m.agility)return true
    const next=m.progress(x,z)
    return next<=epsilon||next<=m.progress(a.x,a.z)+epsilon
  }
  function guarded(x,z){
    const m=at(x,z)
    return m&&m.progress(x,z)>epsilon?m:null
  }
  return {summitAllowed,summitNear:(x,z)=>mountains.some(m=>Math.abs(x-m.peak.x)<=m.extent+1&&Math.abs(z-m.peak.z)<=m.extent+1),requiredLevel:(x,z)=>guarded(x,z)?.agility??0,
    summitName:(x,z)=>guarded(x,z)?.name??null}
}

export const {summitAllowed,requiredLevel,summitName,summitNear}=
  summitRules(data.districts.flatMap(d=>d.survey.climbs))
