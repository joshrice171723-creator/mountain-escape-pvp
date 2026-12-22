import {gridSweep} from './navigation.js'
import {shotClear,meleeContact} from './combat-grid.js'
import {gridSize} from './creature-size.js'

// Only the outer corner can reach the diagonal target at this range.
export function reviewCombatLane(n){
  const a={x:-49+n%2*.5,z:2+n%2*.5,gridFootprint:n}
  const r=(n-1)/2,x=a.x+r,z=a.z+r
  const target={x:x+2,z:z+2}
  const wall=(u,v)=>{
    const blocked=(i,j)=>i===u&&j===v
    a.gridOverlay=target.gridOverlay={blocked,blocksSight:blocked}
  }
  const shots=()=>[shotClear(a,target,2),shotClear(target,a,2)]
  const boundary=shots()
  target.x++
  const beyond=shots()
  target.x--
  const diagonalMelee=meleeContact(a,{x:x+1,z:z+1})
  const corners=[[x+1,z],[x,z+1]].map(([u,v])=>{
    wall(u,v)
    return shots()
  })
  wall(x+1,z+1)
  const movement=[shots()]
  for(const dz of [-1,-1,1,1]){
    if(!gridSweep(target,target.x,target.z,target.x,target.z+dz))
      throw new Error('Blocked flank for size '+n+' at '+target.x+','+target.z)
    target.z+=dz
    movement.push(shots())
  }
  return {boundary,beyond,diagonalMelee,corners,movement}
}

// Translate the display squares onto an open court in the real collision grid.
export function reviewLane(actor,mode){
  const n=gridSize(actor),offset=n%2*.5
  const x=-49+offset,z=2+offset
  const propX=(n+1)/2,propZ=.5-offset
  const obstacle=mode>=3
  const blocks=(u,v)=>u===x+propX&&v===z+propZ
  const overlay={blocked:blocks,blocksSight:mode===4?blocks:()=>false}
  const a={x,z,gridFootprint:n,gridOverlay:obstacle?overlay:undefined}
  const b={x:x+propX+Number(obstacle),z:z+propZ}
  return {propX,propZ,dx:b.x-x,dz:b.z-z,melee:meleeContact(a,b),
    step:gridSweep(a,x,z,x+1,z),shot:shotClear(a,b)}
}
