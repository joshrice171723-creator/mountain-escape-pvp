import assert from 'node:assert/strict'
import {Ray,Vector3} from 'three'
import {passes,highPasses,elevation,legacyElevation,skyTrail} from './passes.js'
import {clearLine,walkable,nearestGrid,gridSweep} from './navigation.js'
import {Game} from './game.js'
import {STEP} from './gameplay-clock.js'
import {pilotGround} from './pilot-ground.js'
import {terrainCache} from './terrain-cache.mjs'
import {playableTrail} from './district-agility.js'
import {requiredLevel} from './district-high-gates.js'
import data from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}

// pass-art clips these old strips inside the survey. Their stored heights describe
// the fallback surface only. Check the current terrain and collision independently.
function legacyGrades(){
  for(const {x,z,h,name} of [...passes,...highPasses])assert.equal(legacyElevation(x,z),h,name)
  for(const {x,z,name} of passes)for(const side of [-1,1])assert.equal(legacyElevation(x,z+18*side),0,name)
  for(const p of skyTrail)assert(Math.abs(legacyElevation(p.x,p.z)-p.y)<.001)
  for(const x of [303,325,340,347])for(const z of [-123,-118,-105,-87])assert.equal(legacyElevation(x,z),52)
}
legacyGrades()

// Build the cell under each sample with the renderer's actual terrain triangulation.
// This avoids constructing the entire world buffer for a field check.
function checkSurface(x,z,name){
  const xs=[Math.floor(x),Math.floor(x)+1],north=Math.ceil(z*2)/2,zs=[north,north-.5]
  const {positions,indices}=terrainCache(xs,zs,(i,j)=>pilotGround(xs[i],zs[j])).get()
  const vertex=i=>new Vector3().fromArray(positions,indices[i]*3)
  const ray=new Ray(new Vector3(x,200,z),new Vector3(0,-1,0))
  const hit=i=>ray.intersectTriangle(vertex(i),vertex(i+1),vertex(i+2),false,new Vector3())
  const point=hit(0)??hit(3)
  assert(point&&Math.abs(point.y-pilotGround(x,z))<.001,name+' ground ray at '+[x,z])
}
const g=new Game({server:true,shared:true})
Object.assign(g,{iceMember:true,agilityLevel:99,agilityXP:20*98**2})
function cross(start,end,name){
  const h=g.hero
  Object.assign(h,start,{route:null})
  g.walk(end.x,end.z)
  assert(g.goal,name+' missing destination')
  let distance=0
  for(let i=0;i<100&&g.goal;i++){
    let from={x:h.x,z:h.z}
    g.worldTick=(g.worldTick??0)+1
    g.tick(STEP,false)
    if(h.tileTick!==g.worldTick)continue
    for(const p of h.tileTrail){
      assert(gridSweep(h,from.x,from.z,p.x,p.z),name+' illegal edge')
      assert(Number.isFinite(elevation(p.x,p.z)),name+' missing ground')
      distance++
      from=p
    }
  }
  assert(distance>0&&Math.hypot(h.x-end.x,h.z-end.z)<.05,name+' failed to reach '+[end.x,end.z]+' from '+[start.x,start.z])
}
for(const {x,z,name} of passes){
  const a=nearestGrid(null,x,z-18),b=nearestGrid(null,x,z+18)
  cross(a,b,name)
  cross(b,a,name)
  for(let v=-18;v<18;v+=.25)checkSurface(x+.25,z+v,name)
}

const districts=[...data.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
const peaks=districts.flatMap(d=>d.survey.climbs)
assert.equal(peaks.length,15)
for(const peak of peaks){
  const {x,z,Y}=peak.peak,name=peak.name,top=nearestGrid(null,x,z)
  assert(walkable(x,z),name)
  assert(Math.abs(elevation(x,z)-Y*1.25)<.001,name+' measured height')
  assert.equal(requiredLevel(x,z),peak.agility>1?peak.agility:0,name)
  for(const i of [0,1]){
    const points=playableTrail(peak,i),[u,v]=points[0]
    assert(!clearLine(u,v,x,z),name+' straight climb bypasses trail')
    if(name==='Skyhold'){
      const trail=points.map(([px,pz])=>nearestGrid(null,px,pz))
      for(const path of [trail,trail.slice().reverse()]){
        for(let j=1;j<path.length;j++)cross(path[j-1],path[j],name)
      }
      assert(Math.hypot(g.hero.x-trail[0].x,g.hero.z-trail[0].z)<.05)
    }
    const [a,b]=points.at(-3),approach=nearestGrid(null,a,b)
    cross(approach,top,name)
    cross(top,approach,name)
    for(const [px,pz] of points)checkSurface(px,pz,name)
  }
}
console.log('12 historical pass locations, 15 summit heights and 30 final approaches and both complete Skyhold trails in both directions passed')
