import assert from 'node:assert/strict'
import {lowCover,lowCoverBlocked,lowCoverCuts} from './district-cover.js'
import {pilotBlocked,pilotClear,pilotGround,pilotLanes,shortcuts,ascents} from './pilot-ground.js'
import {walkable,clearShot,clearLine,nearestGrid,gridSweep,pathTo} from './navigation.js'
import {summitRoster,reinforcementRoster} from './district-elites.js'
import {cloudCrossings} from './district-cloud.js'
import {mountainRoutes} from './district-exits.js'
import batch from './district-data.json' with {type:'json'}

const homes=batch.districts.flatMap(d=>d.survey.spawns)
const actors=[...summitRoster(),...reinforcementRoster(),...homes]
const landings=[...shortcuts,...ascents,...cloudCrossings,...mountainRoutes].flatMap(r=>
  [r.travel_XZY[0],r.travel_XZY.at(-1)].map(([x,z])=>({x,z,r:(r.landing_diameter_u??4)/2})))
const gates=batch.districts.flatMap(d=>d.survey.climbs.flatMap(c=>c.trails.flatMap(t=>
  t.gate_XZY?[{x:t.gate_XZY[0],z:t.gate_XZY[1],r:3}]:[])))
assert(new Set(lowCover.map(b=>b.name)).size>=3)
assert(!lowCoverBlocked(0,0))
for(const b of lowCover){
  const {name,x,z,halfX,halfZ,height}=b,label=name+' '+x+','+z
  const east=halfX>halfZ,point=(d,w)=>[x+(east?d:w),z+(east?w:d)]
  const a=point(0,-.77),c=point(0,.77)
  assert(height<1&&height>.5,label)
  assert(lowCoverBlocked(x,z)&&pilotBlocked(x,z)&&!walkable(x,z),label+' center')
  assert(lowCoverCuts(x,z,x,z)&&lowCoverCuts(...a,...c)&&lowCoverCuts(...c,...a),label+' crossing')
  assert(!lowCoverCuts(...a,...a),label+' stationary')
  assert(lowCoverCuts(...point(-4,-.32),...point(4,-.32)),label+' tangent')
  assert(!lowCoverCuts(...point(-4,-.33),...point(4,-.33)),label+' parallel')
  assert(!lowCoverCuts(...point(-2,0),...point(0,4)),label+' near corner')
  assert(lowCoverCuts(...point(-2,0),...point(0,2)),label+' clipped corner')
  assert(walkable(...a)&&walkable(...c),label+' footing')
  assert(!pilotClear(...a,...c)&&!clearLine(...a,...c),label+' melee')
  assert(clearShot(...a,...c)&&clearShot(...c,...a),label+' projectile')
  // Check the playable tile centers as well as the surveyed clearances.
  const tile=(d,w)=>nearestGrid(null,...point(d,w))
  const start=tile(0,-.77),end=tile(0,.77)
  for(const [from,to] of [[start,end],[end,start]]){
    assert(!gridSweep(null,from.x,from.z,to.x,to.z),label+' grid obstruction')
    assert(clearShot(from.x,from.z,to.x,to.z),label+' grid sightline')
  }
  for(const side of [-1,1]){
    const flank=[start,tile(side*2.4,-.77),tile(side*2.4,.77),end]
    for(const line of [flank,flank.slice().reverse()])for(let i=1;i<line.length;i++){
      const from=line[i-1],to=line[i]
      const steps=pathTo(from.x,from.z,to.x,to.z,false,false,80)
      assert.deepEqual(steps.at(-1),to,label+' unreachable grid flank '+side)
      assert(steps.length<=Math.max(Math.abs(from.x-to.x),Math.abs(from.z-to.z))+1,label+' long detour')
    }
    const p=point(side*2.4,-.77),q=point(side*2.4,.77)
    assert(pilotClear(...a,...p)&&pilotClear(...p,...q)&&pilotClear(...q,...c),label+' flank '+side)
    const shot=point(0,side*3)
    assert(walkable(...shot)&&clearShot(...shot,...point(0,-side*.77)),label+' ranged '+side)
  }
  for(const {x:u,z:v,r} of [...actors,...landings,...gates]){
    const gap=Math.hypot(Math.max(0,Math.abs(u-x)-halfX),Math.max(0,Math.abs(v-z)-halfZ))
    assert(gap>(r??.35),label+' occupied '+u+','+v)
  }
  for(const {name:route,points_XZY:p} of pilotLanes)
    for(let i=1;i<p.length;i++)
      assert(!lowCoverCuts(p[i-1][0],p[i-1][1],p[i][0],p[i][1]),route+' centerline')
  for(let i=-1.8;i<=1.81;i+=.3)
    assert(Number.isFinite(pilotGround(...point(i,0))),label+' footing height')
}
console.log(lowCover.length+' grounded terrace walls, clear flanks, melee obstruction and ranged sightlines passed')
