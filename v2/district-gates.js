import data from './district-data.json' with {type:'json'}
import {pilotTravel} from './pilot-ground.js'

const ridge=data.districts.find(d=>d.district==='Flint Ridge')
const summit=ridge.survey.climbs.find(c=>c.name==='Red Divide')
const {peak}=summit
const distance=([x,z])=>Math.hypot(x-peak.x,z-peak.z)
const gates=summit.trails.map(t=>{
  const points=t.waypoints_XZ_trailY_groundY,i=t.gate_index
  const [x,z,y]=t.gate_XZY
  // Use the same bisector as the marker across the bend in district-trails.
  const unit=([u,v])=>{
    const length=Math.hypot(u-x,v-z)
    return [(u-x)/length,(v-z)/length]
  }
  const [ax,az]=unit(points[i-1]),[bx,bz]=unit(points[i+1])
  const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz)
  const radius=t.width/length
  const finish=points.slice(i)
  return {x,z,y,dx:dx/length,dz:dz/length,radius,
    reach:Math.max(...finish.map(distance))+t.width,
    apron:distance(finish.find(p=>p[2]===peak.Y))}
})
const extent=Math.max(...gates.map(g=>g.reach))
const cap=Math.min(...gates.map(g=>g.apron))
const threshold=Math.min(...gates.map(g=>g.y))
const epsilon=1e-7

function progress(x,z){
  const r=Math.hypot(x-peak.x,z-peak.z)
  if(r>extent)return 0
  for(const gate of gates){
    const u=x-gate.x,v=z-gate.z
    if(Math.abs(u*gate.dz-v*gate.dx)>gate.radius)continue
    const along=u*gate.dx+v*gate.dz
    // The nearest trail segment can change at the bend. The painted strip
    // remains the boundary across its entire width, including the outer edge.
    if(Math.abs(along)<=gate.radius && along<=epsilon)return 0
    if(along>epsilon&&along<=gate.radius)
      return Math.max(2*epsilon,pilotTravel(x,z)-gate.y)
  }
  if(r<=cap)return peak.Y-threshold
  return Math.max(0,pilotTravel(x,z)-threshold)
}

// The same elevation limit closes the hillside between the two switchbacks.
// A player already above the band may leave via either trail, even after a level reset.
export function summitAllowed(a,x,z,level){
  if(Number.isFinite(level)&&level>=summit.agility)return true
  if(Math.abs(x-peak.x)>extent||Math.abs(z-peak.z)>extent)return true
  const next=progress(x,z)
  if(next<=epsilon)return true
  return next<=progress(a.x,a.z)+epsilon
}
