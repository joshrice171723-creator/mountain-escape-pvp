import assert from 'node:assert/strict'
import {fishingSpots} from './fishing-spots.js'
import {pilotPonds,pilotWet,pilotGround} from './pilot-ground.js'
import {walkable,clearLine,pathTo} from './navigation.js'
import {insideIce,iceAccess} from './ice-access.js'
import {ICE_CORRIDOR} from './ice-gates.js'
import {requiredLevel} from './district-high-gates.js'

assert(fishingSpots.length>=10)
assert.equal(new Set(fishingSpots.map(s=>s.id)).size,fishingSpots.length)
assert.equal(fishingSpots[0].level,1)
assert.equal(fishingSpots.at(-1).level,99)
assert(Math.hypot(fishingSpots[0].x,fishingSpots[0].z-3)<25)
let level=0,ice=0
for(const {id,name,x,z,waterX,waterZ,mobX,mobZ,level:rank} of fishingSpots){
  assert(name&&Number.isInteger(rank)&&rank>level,id)
  level=rank
  const pond=pilotPonds.find(p=>'fish-'+p.name===id)
  assert(pond&&Math.hypot((waterX-pond.x)*2/pond.width_X,(waterZ-pond.z)*2/pond.depth_Z)<1,id)
  assert(pilotWet(waterX,waterZ)&&!walkable(waterX,waterZ),id+' water')
  assert(Math.hypot(waterX-x,waterZ-z)<=4,id+' cast')
  assert(Math.hypot(mobX-x,mobZ-z)<=5&&clearLine(x,z,mobX,mobZ),id+' spawn')
  assert(Math.abs(pilotGround(x,z)-pilotGround(mobX,mobZ))<1.7,id+' slope')
  const member=insideIce(x,z)
  if(member)ice++
  assert.equal(insideIce(waterX,waterZ),member)
  for(const [u,v] of [[x,z],[mobX,mobZ]]){
    assert(walkable(u,v)&&!pilotWet(u,v,.75)&&requiredLevel(u,v)<=1,id+' bank')
    assert.equal(insideIce(u,v),member)
    const guest={hero:{x:0,z:3},iceMember:false,log(){}}
    assert.equal(iceAccess(guest,u,v),!member,id+' free access')
    if(member){
      assert(!iceAccess({...guest,iceMember:true},u,v),id+' skipped gate')
      assert(iceAccess({...guest,iceMember:true,hero:{x,z}},u,v),id+' local member')
    }
  }
  const [sx,sz]=member?ICE_CORRIDOR.at(-1):[0,3]
  // Long grid routes resume after each bounded search.
  let path=pathTo(sx,sz,x,z)
  for(let i=0;i<32&&path.reason==='waiting';i++)path=pathTo(sx,sz,x,z)
  assert.deepEqual(path.at(-1),{x,z},id+' approach')
  let a=sx,b=sz
  for(const p of path){
    assert(clearLine(a,b,p.x,p.z),id+' blocked approach')
    assert.equal(insideIce(p.x,p.z),member,id+' boundary')
    a=p.x;b=p.z
  }
}
assert(ice>0&&ice<fishingSpots.length)
console.log(fishingSpots.length,'fishing spots verified,',ice,'inside the ice region')
