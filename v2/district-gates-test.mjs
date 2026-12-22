import assert from 'node:assert/strict'
import data from './district-data.json' with {type:'json'}
import {summitAllowed} from './district-high-gates.js'

const mountain=data.districts.find(d=>d.district==='Flint Ridge').survey.climbs.find(c=>c.name==='Red Divide')
const {peak}=mountain
assert.equal(mountain.agility,25)
assert.equal(mountain.trails.length,2)
for(const t of mountain.trails){
  const points=t.waypoints_XZ_trailY_groundY, i=t.gate_index
  assert.deepEqual(points[i].slice(0,3),t.gate_XZY)
  const [x,z,y]=t.gate_XZY
  assert.equal(y,58.9)
  const path=[]
  for(let k=0;k<points.length-1;k++){
    const [u,v]=points[k],[p,q]=points[k+1]
    for(let j=0;j<20;j++)path.push({x:u+(p-u)*j/20,z:v+(q-v)*j/20})
  }
  path.push(peak)
  for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j],label=t.name+' at '+[b.x,b.z]
    assert(summitAllowed(a,b.x,b.z,25),label+' level 25')
    assert(summitAllowed(b,a.x,a.z,1),label+' downhill')
    if(j<=i*20)assert(summitAllowed(a,b.x,b.z,1),label+' approach')
    if(j===i*20+1)assert(!summitAllowed(a,b.x,b.z,24),label+' uphill')
  }
  const [u,v]=points[i-1],[p,q]=points[i+1]
  const angle=Math.atan2(q-v,p-u),dx=Math.cos(angle),dz=Math.sin(angle)
  for(const offset of [-.49,0,.49]){
    const X=x-dz*t.width*offset,Z=z+dx*t.width*offset
    const a={x:X-dx*.3,z:Z-dz*.3},b={x:X+dx*.3,z:Z+dz*.3}
    for(const level of [1,24,undefined,NaN])assert(!summitAllowed(a,b.x,b.z,level),t.name+' gate edge '+offset)
    const seam={x:X,z:Z}
    assert(!summitAllowed(seam,X+dx*.01,Z+dz*.01,24),t.name+' narrow step at '+offset)
    assert(summitAllowed(b,a.x,a.z,1))
    assert(summitAllowed(a,b.x,b.z,25))
  }
}
for(let i=0;i<72;i++){
  const angle=i*Math.PI/36
  const point=r=>({x:peak.x+Math.cos(angle)*r,z:peak.z+Math.sin(angle)*r})
  let stopped=false
  for(let n=80;n>=1;n--){
    const a=point(n*.25),b=point((n-1)*.25)
    assert(summitAllowed(a,b.x,b.z,25))
    if(!summitAllowed(a,b.x,b.z,24)){stopped=true;break}
  }
  assert(stopped,'Unprotected hillside bearing '+i*5)
}
assert(summitAllowed({x:1,z:2},1,1,1))
console.log('Red Divide: both approaches, gate edges, downhill routes and 72 direct climbs passed.')
