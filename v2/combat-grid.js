import {ticks} from './gameplay-clock.js'
import {gridSize,clearShot,clearLine} from './navigation.js'
import {pilotClip,pilotCover} from './pilot-ground.js'
import {elevation} from './passes.js'
import {instanceAt} from './instances.js'
import {dungeonAt,dungeonFloor} from './dungeons.js'
import {towerTransit} from './district-stairs.js'

export const extent=a=>((a.gridFootprint??gridSize(a))-1)/2
export function combatDistance(a,b){
  return Math.max(0,Math.abs(a.x-b.x)-extent(a)-extent(b),Math.abs(a.z-b.z)-extent(a)-extent(b))
}
const cell=(a,x,z)=>({x,z,upper:a.upper,towerY:a.towerY,galleryY:a.galleryY,shortcutY:a.shortcutY})
export function nearestCell(a,b){
  const r=extent(a)
  if(!r)return a
  const offset=n=>Math.max(0,Math.min(2*r,Math.round(n+r)))-r
  return cell(a,a.x+offset(b.x-a.x),a.z+offset(b.z-a.z))
}
const height=p=>p.shortcutY??p.galleryY??p.towerY??elevation(p.x,p.z,!!p.upper)
export function combatLayer(a){
  const d=dungeonAt(a.x)
  return d?'d'+d.index+'/'+dungeonFloor(a.x,a.z):instanceAt(a.x)
}
function cells(a){
  const r=extent(a),list=[]
  for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)
    if(Math.abs(i)===r||Math.abs(j)===r)list.push(cell(a,a.x+i,a.z+j))
  return list
}
// The nearest pair is normally clear. Enumerate alternate exposed edges only on a miss.
function exposed(a,b,reach,test){
  if(combatDistance(a,b)>reach||combatLayer(a)!==combatLayer(b))return false
  if((a.z>=0)!==(b.z>=0)||instanceAt(a.x)==='mine'&&(a.z>=-26)!==(b.z>=-26))return false
  const p=nearestCell(a,b),q=nearestCell(b,p)
  if(test(p,q))return true
  if(!extent(a)&&!extent(b))return false
  const pairs=[],targets=cells(b)
  for(const from of cells(a))for(const to of targets){
    const dx=Math.abs(from.x-to.x),dz=Math.abs(from.z-to.z)
    if(Math.max(dx,dz)<=reach)pairs.push({from,to,d:dx*dx+dz*dz})
  }
  pairs.sort((u,v)=>u.d-v.d)
  return pairs.some(({from,to})=>test(from,to))
}
export function meleeContact(a,b){
  if(combatDistance(a,b)!==1||!!a.upper!==!!b.upper)return false
  return exposed(a,b,1,(p,q)=>Math.abs(p.x-q.x)+Math.abs(p.z-q.z)===1&&
    Math.abs(height(p)-height(q))<=2.15&&
    ![a.gridOverlay,b.gridOverlay].some(o=>o?.edge&&!o.edge(p.x,p.z,q.x,q.z))&&
    (p.towerY!=null||q.towerY!=null?p.towerY===q.towerY&&towerTransit(p,q.x,q.z)!==false:clearLine(p.x,p.z,q.x,q.z,!!p.upper,(a.gridOverlay??b.gridOverlay)?.removed)))
}
function ray(p,q,overlay){
  if(pilotClip(p.x,p.z,q.x,q.z))
    return !pilotCover(p.x,height(p)+1.46,p.z,q.x,height(q)+1.12,q.z)
  return clearShot(p.x,p.z,q.x,q.z,!!p.upper,!!q.upper,overlay?.removed)
}
// At a grid vertex the ray touches both neighbouring cells. A full wall in either blocks it.
function sight(p,q,overlay,trace){
  const dx=q.x-p.x,dz=q.z-p.z,nx=Math.abs(dx),nz=Math.abs(dz),sx=Math.sign(dx),sz=Math.sign(dz)
  const fail=(x,z,u,v,reason)=>{
    if(trace)Object.assign(trace,{x,z,u,v,reason})
    return false
  }
  if(!ray(p,q,overlay))return fail(p.x,p.z,q.x,q.z,'cover')
  if(!Number.isInteger(nx)||!Number.isInteger(nz)||(!overlay&&(!nx||!nz)))return true
  let x=p.x,z=p.z
  for(let i=0,j=0;i<nx||j<nz;){
    const decision=(1+2*i)*nz-(1+2*j)*nx
    const u=x+(decision<=0?sx:0),v=z+(decision>=0?sz:0)
    const blocked=(fromX,fromZ,toX,toZ)=>overlay?.blocksSight?.(toX,toZ,!!p.upper)||
      overlay?.sightEdge?.(fromX,fromZ,toX,toZ)===false
    if(blocked(x,z,u,v))return fail(x,z,u,v,'closed edge')
    if(decision===0){
      for(const [cx,cz] of [[u,z],[x,v]]){
        if(blocked(x,z,cx,cz)||blocked(cx,cz,u,v)||
          !ray(cell(p,x,z),cell(q,cx,cz),overlay))return fail(x,z,cx,cz,'corner')
      }
    }
    if(decision<=0)i++
    if(decision>=0)j++
    x=u;z=v
  }
  return true
}
export function shotClear(a,b,reach=Infinity,trace){
  const ok=exposed(a,b,reach,(p,q)=>{
    if(!sight(p,q,a.gridOverlay??b.gridOverlay,trace))return false
    if(trace)Object.assign(trace,{x:p.x,z:p.z,u:q.x,v:q.z})
    return true
  })
  if(trace)trace.reason=ok?'clear':trace.reason??'layer or range'
  return ok
}

// Actors count down before moving. Include the impact boundary so T1 through TN are blocked.
export function applyRoot(actor,seconds,immunity=8){
  if(!(seconds>0)||actor.immunity>0&&!(actor.root>0))return false
  const duration=(ticks(seconds)+1)*.6
  if(duration<=(actor.root||0))return false
  actor.root=duration
  actor.immunity=duration+ticks(immunity)*.6
  return true
}

export function anyHitCell(t,test){
  const r=extent(t)
  for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(test(t.x+i,t.z+j))return true
  return false
}
