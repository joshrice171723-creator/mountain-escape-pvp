import {gridVersion} from './grid-version.js'
import {nearestGrid,clearLine,walkable,gridSize} from './navigation.js'
import {towerLevelAt,towerTransit} from './district-stairs.js'
import {pilotUpper} from './pilot-ground.js'

// Some old camp anchors were embedded in collision margins. A monster can
// reappear on its own side of the obstacle along a connected strip of walkable ground.
// Do not use this fallback for characters, instances, bridges or towers.
export function legacyLanding(a,x,z,upper=false){
  if(!a.species||upper||z>=0||Math.abs(x)>425)return null
  // The old Frost Giant anchor lies in an isolated pocket smaller than a tile.
  // Its nearest legal 3×3 camp is 3.056 units away in the same district.
  if(a.id==='r620'&&a.form==='giant'&&Math.hypot(x-156.53723669323628,z+977.59915150437)<.001)
    return nearestGrid(a,157.5,-980.5,false)
  const offset=gridSize(a)%2*.5
  let best,distance=Infinity
  const pending=[[0,0]],seen=new Set([0])
  for(let k=0;k<pending.length;k++){
    const [i,j]=pending[k],u=x+i/8,v=z+j/8
    if(Math.hypot(u-x,v-z)>distance+1)continue
    const X=Math.round(u-offset)+offset,Z=Math.round(v-offset)+offset
    const d=Math.hypot(X-x,Z-z)
    if(d<distance&&Math.hypot(X-u,Z-v)<.1){
      const q=nearestGrid(a,X,Z,false)
      if(q&&q.x===X&&q.z===Z){best=q;distance=d}
    }
    for(const [m,n] of [[i-1,j],[i+1,j],[i,j-1],[i,j+1]]){
      const id=m*128+n
      if(Math.max(Math.abs(m),Math.abs(n))>48||seen.has(id))continue
      seen.add(id)
      if(walkable(x+m/8,z+n/8))pending.push([m,n])
    }
  }
  return best
}
function landing(a,p){
  const {x,z,upper=false}=p
  const tower=towerLevelAt(x,z,p.towerY)
  const reachable=q=>q&&pilotUpper(q.x,q.z,x,z,upper)===upper&&clearLine(x,z,q.x,q.z,upper)
  if(!tower){
    const q=nearestGrid(a,x,z,upper)
    if(q&&(!walkable(x,z,upper)||reachable(q)))return q
    return legacyLanding(a,x,z,upper)
  }
  const offset=gridSize(a)%2*.5
  let best,distance=Infinity
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
    const u=Math.round(x-offset)+offset+i,v=Math.round(z-offset)+offset+j
    const d=(u-x)**2+(v-z)**2
    if(d>=distance)continue
    // Sample the original staircase, never the ground below it.
    const floor=towerTransit(p,u,v)
    if(!floor)continue
    best={x:u,z:v,towerY:floor.y}
    distance=d
  }
  return best
}
export function restoreGrid(a){
  // A route or reservation belongs to its original simulation only.
  delete a.gridMotion
  delete a.gridPose
  a.route=null
  a.moving=false
  const point=landing(a,a)
  if(point)Object.assign(a,point)
  if(a.home&&Number.isFinite(a.home.x+a.home.z)){
    const home=landing(a,a.home)
    if(home)a.home={...a.home,...home}
  }
  a.gridVersion=gridVersion
}
