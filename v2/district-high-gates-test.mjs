import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import data from './district-data.json' with {type:'json'}
import * as active from './district-high-gates.js'

const expected=new Map([['Red Divide',25],['Cloudstep',55],['Glacier Spine',75]])
const loaded=data.districts.flatMap(d=>d.survey.climbs).filter(c=>expected.has(c.name))
const optional=process.argv.includes('--survey')?JSON.parse(readFileSync(0,'utf8')):[]
assert(loaded.some(c=>c.name==='Red Divide'))
const extra=optional.filter(c=>!loaded.some(m=>m.name===c.name))
const survey=active.summitRules(extra)
for(const mountain of [...loaded,...extra]){
  const {summitAllowed,requiredLevel,summitName}=loaded.includes(mountain)?active:survey
  const {name,peak,agility,trails}=mountain
  assert.equal(agility,expected.get(name))
  assert.equal(trails.length,2)
  assert.equal(requiredLevel(peak.x,peak.z),agility)
  assert.equal(summitName(peak.x,peak.z),name)
  for(const t of trails){
    const points=t.waypoints_XZ_trailY_groundY,i=t.gate_index
    assert.deepEqual(points[i].slice(0,3),t.gate_XZY)
    const [x,z]=t.gate_XZY
    const path=[]
    for(let k=0;k<points.length-1;k++){
      const [u,v]=points[k],[p,q]=points[k+1]
      for(let j=0;j<20;j++)path.push({x:u+(p-u)*j/20,z:v+(q-v)*j/20})
    }
    path.push(peak)
    for(let j=1;j<path.length;j++){
      const a=path[j-1],b=path[j],label=t.name+' at '+[b.x,b.z]
      assert(summitAllowed(a,b.x,b.z,agility),label+' threshold')
      assert(summitAllowed(b,a.x,a.z,1),label+' downhill')
      if(j<=i*20)assert(summitAllowed(a,b.x,b.z,1),label+' approach')
      if(j===i*20+1)assert(!summitAllowed(a,b.x,b.z,agility-1),label+' uphill')
    }
    const [u,v]=points[i-1],[p,q]=points[i+1]
    const ax=(x-u)/Math.hypot(x-u,z-v),az=(z-v)/Math.hypot(x-u,z-v)
    const bx=(p-x)/Math.hypot(p-x,q-z),bz=(q-z)/Math.hypot(p-x,q-z)
    const length=Math.hypot(ax+bx,az+bz),dx=(ax+bx)/length,dz=(az+bz)/length
    for(const offset of [-.999,0,.999]){
      const X=x-dz*t.width*offset/length,Z=z+dx*t.width*offset/length
      const a={x:X-dx*.3,z:Z-dz*.3},b={x:X+dx*.3,z:Z+dz*.3}
      for(const level of [1,agility-1,undefined,NaN])
        assert(!summitAllowed(a,b.x,b.z,level),t.name+' gate edge '+offset)
      assert(!summitAllowed({x:X,z:Z},X+dx*.01,Z+dz*.01,agility-1))
      assert(summitAllowed(b,a.x,a.z,1))
      assert(summitAllowed(a,b.x,b.z,agility))
      assert.equal(requiredLevel(b.x,b.z),agility)
      assert.equal(summitName(b.x,b.z),name)
    }
  }
  for(let i=0;i<72;i++){
    const angle=i*Math.PI/36
    const point=r=>({x:peak.x+Math.cos(angle)*r,z:peak.z+Math.sin(angle)*r})
    let stopped=false
    for(let n=100;n>=1;n--){
      const a=point(n*.25),b=point((n-1)*.25)
      assert(summitAllowed(a,b.x,b.z,agility))
      if(!summitAllowed(a,b.x,b.z,agility-1)){
        assert.equal(summitName(b.x,b.z),name)
        assert.equal(requiredLevel(b.x,b.z),agility)
        stopped=true
        break
      }
    }
    assert(stopped,name+' unprotected hillside bearing '+i*5)
  }
  console.log(name,agility,loaded.includes(mountain)?'active':'survey','passed both routes and 72 hillside approaches')
}
assert(active.summitAllowed({x:1,z:2},1,1,1))
assert.equal(active.requiredLevel(1,1),0)
assert.equal(active.summitName(1,1),null)
