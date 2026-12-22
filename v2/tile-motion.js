// One occupancy map per shared surface or dungeon run. Spatial keys include the
// floor. World geometry uses disjoint coordinate ranges for separate maps.
import {gridCenter,gridSize,gridSweep,nearestGrid,clearLine} from './navigation.js'
const frames=new WeakMap(),waiting=new WeakMap()
const key=(x,z,upper)=>x*8192+z+(upper?4096:0)
function cells(a,p,upper,visit){
  const n=gridSize(a),x=Math.floor(p.x-n/2+.5),z=Math.floor(p.z-n/2+.5)
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(visit(key(x+i,z+j,upper)))return true
  return false
}
function occupy(frame,a,p,upper){
  cells(a,p,upper,k=>{
    let occupants=frame.tiles.get(k)
    if(!occupants)frame.tiles.set(k,occupants=[])
    occupants.push(a)
  })
}
function board(game){
  const id=game.run??game.actors,stamp=game.worldTick??game.routeTime??game.pursuitTime??0
  let frame=frames.get(id)
  if(frame?.stamp===stamp)return frame
  const queue=frame?.queue??new Map()
  for(const [k,w] of queue)if(stamp-w.time>2||!w.actor.hp||w.actor.dormant)queue.delete(k)
  frames.set(id,frame={stamp,tiles:new Map(),queue})
  for(const list of [game.actors,game.travelers??[],game.adventurers??[]])for(const a of list){
    if(!a.hp||a.dormant||a.towerY!=null||a.shortcutY!=null||a.galleryY!=null)continue
    occupy(frame,a,a,a.upper)
    const m=a.gridMotion
    if(m&&m.fromX===a.x&&m.fromZ===a.z)occupy(frame,a,m,m.upper)
  }
  return frame
}
const overlaps=(a,p,b,q)=>Math.max(Math.abs(p.x-q.x),Math.abs(p.z-q.z))<(gridSize(a)+gridSize(b))/2-1e-7
export function claimTile(game,a,p,upper,spawn=false){
  // Players and adventurers can deliberately pass under a creature.
  if(!a.species){
    // Reserve the landing against monsters only. Players may still walk under.
    if(a.hp&&game.actors)occupy(board(game),a,p,upper)
    return true
  }
  const f=board(game),held=a.gridMotion
  const w=waiting.get(a)
  const since=w?.x===p.x&&w.z===p.z?w.since:f.stamp
  const candidate={actor:a,x:p.x,z:p.z,since,time:f.stamp}
  const occupied=cells(a,p,upper,k=>{
    const first=f.queue.get(k)
    const ahead=first&&first.actor!==a&&(first.since<since||first.since===since&&first.actor.id<a.id)
    if(!held&&!spawn&&ahead)return true
    for(const b of f.tiles.get(k)??[]){
      if(b===a||!b.hp||b.dormant||b.towerY!=null||b.shortcutY!=null)continue
      const m=b.gridMotion
      // A player can walk under a large monster. Allow it to step out.
      if(!spawn&&!b.species&&overlaps(a,a,b,b)&&
        Math.max(Math.abs(p.x-b.x),Math.abs(p.z-b.z))>Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z)))continue
      if(!!b.upper===!!upper&&overlaps(a,p,b,b)||m&&!!m.upper===!!upper&&overlaps(a,p,b,m)){
        return true
      }
    }
    return false
  })
  if(occupied){
    if(!spawn){
      waiting.set(a,candidate)
      cells(a,p,upper,k=>{
        const first=f.queue.get(k)
        if(!first||first.actor===a||first.since>since||first.since===since&&first.actor.id>a.id)f.queue.set(k,candidate)
      })
    }
    return false
  }
  cells(a,p,upper,k=>{if(f.queue.get(k)?.actor===a)f.queue.delete(k)})
  if(!held||spawn)occupy(f,a,p,upper)
  a.tileReserved={x:p.x,z:p.z,upper,tick:f.stamp}
  return true
}
export function settleTile(a){
  waiting.delete(a)
  delete a.gridMotion
}
export function stepPoint(a,dest,manual){
  const dx=dest.x-a.x,dz=dest.z-a.z
  if(!manual&&Math.max(Math.abs(dx),Math.abs(dz))<=1.00001)return dest
  const heading=Math.round(Math.atan2(dz,dx)*4/Math.PI)*Math.PI/4
  return gridCenter(a,a.x+Math.round(Math.cos(heading)),a.z+Math.round(Math.sin(heading)))
}
export function placeActor(game,a){
  if(!a.hp||a.towerY!=null||a.galleryY!=null||a.shortcutY!=null||a.dormant)return
  const center=gridCenter(a,a.x,a.z)
  for(let r=0;r<=4;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
    if(Math.max(Math.abs(i),Math.abs(j))!==r)continue
    const x=center.x+i,z=center.z+j
    if((x!==a.x||z!==a.z)&&gridSweep(a,a.x,a.z,a.x,a.z,!!a.upper)&&!clearLine(a.x,a.z,x,z,!!a.upper)||!gridSweep(a,x,z,x,z,!!a.upper)||!claimTile(game,a,{x,z},!!a.upper,true))continue
    if(a.home&&a.home.x===a.x&&a.home.z===a.z)a.home={...a.home,x,z}
    a.x=x;a.z=z
    settleTile(a)
    return true
  }
  return false
}

import {legacyLanding} from './grid-save.js'
const placed=new WeakSet()
export function prepareActor(game,a){
  if(placed.has(a)||a.towerY!=null||a.galleryY!=null||a.shortcutY!=null)return
  placed.add(a)
  if(!placeActor(game,a)&&a.species&&!nearestGrid(a,a.x,a.z,!!a.upper)){
    const camp=legacyLanding(a,a.x,a.z,!!a.upper)
    if(camp){
      Object.assign(a,camp)
      placeActor(game,a)
    }
  }
  if(a.home&&a.home.towerY==null){
    const p=nearestGrid(a,a.home.x,a.home.z,!!a.home.upper)??legacyLanding(a,a.home.x,a.home.z,!!a.home.upper)
    if(p)a.home={...a.home,...p}
  }
}

// A waiting actor may try one open shoulder. Keep the next route tile, so
// detouring cannot skip a transition or evade the pursuit length check.
export function divert(game,a){
  const f=board(game),w=waiting.get(a),steps=a.route?.steps
  if(!w||f.stamp-w.since<1||!steps?.[1]||a.towerY!=null)return
  const goal=steps[1],upper=!!a.upper
  if(goal.towerY!=null||goal.upper!=null&&goal.upper!==upper)return
  for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
    const x=a.x+dx,z=a.z+dz
    if(x===w.x&&z===w.z||Math.max(Math.abs(goal.x-x),Math.abs(goal.z-z))>1)continue
    if(cells(a,{x,z},upper,k=>f.tiles.get(k)?.some(b=>b!==a)))continue
    if(!gridSweep(a,a.x,a.z,x,z,upper)||!gridSweep(a,x,z,goal.x,goal.z,upper))continue
    steps[0]={x,z}
    waiting.delete(a)
    break
  }
}
