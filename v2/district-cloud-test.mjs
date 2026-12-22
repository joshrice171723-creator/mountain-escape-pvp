import assert from 'node:assert/strict'
import data from './district-data.json' with {type:'json'}
import {cloudPaths} from './district-cloud.js'
import {Game} from './game.js'
import {walkable,clearLine,pathTo} from './navigation.js'
import {pilotTravel} from './pilot-ground.js'
import {summitAllowed,requiredLevel,summitName} from './district-high-gates.js'

const climb=data.districts.flatMap(d=>d.survey.climbs).find(c=>c.name==='Cloudstep')
assert.equal(climb.agility,55)
assert.equal(cloudPaths.length,2)
const point=([x,z])=>({x,z})
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const dt=.05
let samples=0,ticks=0
function floor(x,z,label){
  assert(walkable(x,z)&&Number.isFinite(pilotTravel(x,z)),label+' missing floor at '+[x,z])
  samples++
}
function walker(start,level){
  const g=new Game({server:true,shared:true})
  Object.assign(g.hero,start,{player:true,upper:false,route:null})
  g.agilityXP=20*(level-1)**2
  g.agilityLevel=level
  g.actors=[g.hero]
  g.rivals=[]
  g.running=true
  return g
}
function travel(g,points,label){
  const h=g.hero
  for(const p of points){
    const context=label+' to '+[p.x,p.z]
    const path=pathTo(h.x,h.z,p.x,p.z)
    assert(path.length&&distance(path.at(-1),p)<1e-5,context+' navigation')
    g.walk(p.x,p.z,false)
    assert(g.goal&&distance(g.goal,p)<1e-5,context+' click snapped')
    let idle=0
    for(let step=0;distance(h,p)>1e-5;step++){
      assert(g.goal&&step<2000&&idle<5,context+' blocked at '+[h.x,h.z])
      const old={x:h.x,z:h.z}
      g.energy=100
      g.step(h,g.goal,0,dt)
      ticks++
      const moved=distance(old,h)
      idle=moved<1e-7?idle+1:0
      assert(moved<=6.5*dt+1e-6&&!h.upper&&h.towerY==null,context+' invalid step')
      assert(clearLine(old.x,old.z,h.x,h.z),context+' crossed blocked terrain')
      floor(h.x,h.z,context)
    }
  }
}

// Verify the central 10 u disk independently of the two trail bearings.
for(let r=0;r<=10;r+=.5){
  const count=Math.max(1,Math.ceil(2*Math.PI*r/.5))
  for(let i=0;i<count;i++){
    const angle=2*Math.PI*i/count
    floor(climb.peak.x+r*Math.cos(angle),climb.peak.z+r*Math.sin(angle),'Cloudstep summit disk')
  }
}
for(const [i,route] of cloudPaths.entries()){
  const label='Cloudstep '+(i+1),points=route.map(point),k=points.length-3
  assert(k>=1,label+' missing approach')
  const gate=points[k],peak=points.at(-1)
  assert.equal(distance(peak,climb.peak),0,label+' summit')
  assert.equal(requiredLevel(peak.x,peak.z),55)
  assert.equal(summitName(peak.x,peak.z),'Cloudstep')
  const width=8
  for(let j=1;j<points.length;j++){
    const a=points[j-1],b=points[j],len=distance(a,b)
    assert(len>0,label+' repeated point '+j)
    const dx=(b.x-a.x)/len,dz=(b.z-a.z)/len
    const count=Math.ceil(len*4)
    let prev=a
    for(let t=0;t<=count;t++){
      const x=a.x+(b.x-a.x)*t/count,z=a.z+(b.z-a.z)*t/count
      floor(x,z,label)
      assert(summitAllowed(prev,x,z,55),label+' threshold at '+[x,z])
      assert(summitAllowed({x,z},prev.x,prev.z,1),label+' descent at '+[x,z])
      if(j<=k)assert(summitAllowed(prev,x,z,54),label+' early gate at '+[x,z])
      if(j===k+1&&t===1)assert(!summitAllowed(prev,x,z,54),label+' gate bypass')
      if(j>k){
        const strips=Math.ceil(width*4)
        for(let s=0;s<=strips;s++){
          const offset=width*(s/strips-.5)
          floor(x-dz*offset,z+dx*offset,label+' summit width '+width)
        }
      }
      prev={x,z}
    }
  }
  const locked=walker(points[0],54)
  travel(locked,points.slice(1,k+1),label+' 54 approach')
  locked.walk(points[k+1].x,points[k+1].z)
  assert(locked.goal,label+' missing post-gate destination')
  locked.step(locked.hero,locked.goal,0,dt)
  assert(distance(locked.hero,gate)<1e-5&&!locked.goal,label+' level 54 passed gate')
  assert(locked.events.some(e=>e.text?.includes('Cloudstep summit requires Agility 55')),label+' missing gate message')
  const allowed=walker(points[0],55)
  travel(allowed,points.slice(1),label+' 55 ascent')
  travel(allowed,points.slice(0,-1).reverse(),label+' 55 return')
  travel(walker(peak,54),points.slice(0,-1).reverse(),label+' 54 descent')
}
console.log('Cloudstep approaches, gates, summit widths and returns passed',{samples,ticks})
