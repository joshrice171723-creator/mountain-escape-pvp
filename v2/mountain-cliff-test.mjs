import assert from 'node:assert/strict'
import {clearLine,pathTo,walkable,nearestGrid,gridSweep} from './navigation.js'
import {RIFTS} from './geography.js'
import {MINE_GATES} from './mines.js'
import {pilotLanes,pilotTravel} from './pilot-ground.js'

// Town exit must join both banks, including the outer ramp lips.
for(const z of [-14.5,-13.5])for(const [x,u] of [[-3.5,15.5],[15.5,-3.5]])assert(gridSweep(null,x,z,u,z))
// The former cliff is now part of the open approach.
assert.ok(clearLine(26,-49,27,-49))
assert.ok(pilotTravel(26,-49)<4&&pilotTravel(-69,-52)<5)
const portals=RIFTS.filter(([,z])=>z>-100)
const mines=MINE_GATES.filter(g=>g.x<425&&g.z>-170).map(g=>[g.x,g.z,g.name])
for(const [x,z,name] of [...portals,...mines]){
  let path
  for(let i=0;i<24;i++){
    path=pathTo(0,-4,x,z)
    if(path.reason!=='waiting')break
  }
  const end=path.at(-1)
  assert.ok(end&&Math.hypot(end.x-x,end.z-z)<=Math.SQRT1_2,name+' '+path.reason)
  assert.deepEqual(end,nearestGrid(null,x,z),name)
}
// At the relocated Tusk cliff both ends are valid ground positions.
assert.ok(Math.abs(pilotTravel(171,-51)-pilotTravel(172,-51))>14)
for(const step of [1,.1,.001]){
  assert.ok(walkable(171,-51)&&walkable(171+step,-51))
  assert.equal(clearLine(171,-51,171+step,-51),false)
  assert.equal(clearLine(171+step,-51,171,-51),false)
}
const trails=pilotLanes.filter(l=>l.climb&&/^(Tusk Crest|Briar Bluff)/.test(l.name))
assert.equal(trails.length,4)
for(const {name,points_XZY:points} of trails){
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i]
    assert.ok(clearLine(x,z,u,v),name+' segment '+i)
  }
}
