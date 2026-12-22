import assert from 'node:assert/strict'
import {nearestGrid,pathTo,gridSweep,clearLine} from './navigation.js'
import {combatDistance} from './combat-grid.js'

// A click must lead to usable ground. Cover the last few steps in routine
// fixtures and retain the cross-region route check for the long suite.
export function assertApproach(target,fromCastle=false){
  const {x,z}=target,label=target.id??target.name
  const stand=nearestGrid(null,x,z)
  assert(stand&&combatDistance(stand,target)<=3.2&&clearLine(stand.x,stand.z,x,z),label+' out of reach')
  const origins=fromCastle?[[0,3]]:[[4,0],[-4,0],[0,4],[0,-4]].map(([dx,dz])=>[stand.x+dx,stand.z+dz])
  for(const origin of origins){
    let a=nearestGrid(null,...origin)
    if(!a||combatDistance(a,stand)<2)continue
    let path
    for(let i=0;i<(fromCastle?64:1);i++){
      path=pathTo(a.x,a.z,x,z,false,false,fromCastle?Infinity:192)
      if(path.reason!=='waiting')break
    }
    if(!path.length)continue
    for(const b of path){
      assert(gridSweep(null,a.x,a.z,b.x,b.z),label+' blocked step')
      a=b
    }
    assert(combatDistance(a,target)<=3.2&&clearLine(a.x,a.z,x,z),label+' invalid approach')
    return
  }
  assert.fail(label+' unreachable')
}
