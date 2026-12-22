import assert from 'node:assert/strict'
import {pilotCover,pilotGround,pilotPonds} from './pilot-ground.js'

// P15, north bank, away from the Silkline deck. Use the same 3D cover
// query as navigation.clearShot, with controlled projectile heights.
const pond=pilotPonds.find(p=>p.name==='P15')
assert(pond,'P15 missing from pilot water')
const {x,z,depth_Z,water_Y}=pond
const rim=z-depth_Z/2, outside=rim-4, inside=rim+1.5
const low=water_Y+.12, high=water_Y+.50
const bank=pilotGround(x,rim-.5)
assert(low<bank&&bank<high,`P15 north bank Y ${bank} at X ${x}, Z ${rim-.5}`)
for(const end of [outside,inside]){
  assert(pilotGround(x,end)<low,`P15 endpoint inside terrain at X ${x}, Z ${end}`)
}
for(const [from,to] of [[outside,inside],[inside,outside]]){
  const shot=y=>pilotCover(x,y,from,x,y,to)
  assert.equal(shot(low),true,`P15 bank missed low shot at Y ${low}, Z ${from} to ${to}`)
  assert.equal(shot(high),false,`P15 bank blocked high shot at Y ${high}, Z ${from} to ${to}`)
}
console.log('P15 north bank cover passed in both directions',{x,outside,inside,bank,low,high})
