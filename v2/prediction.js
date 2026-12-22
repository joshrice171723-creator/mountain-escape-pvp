import {gridVersion,rulesVersion} from './grid-version.js'
import {gridSweep} from './navigation.js'

// One confirmed leg per half tick when running. Never join the endpoints
// of a turn, or reuse the previous floor's motion after a transfer.
export function galleryPose(a,leg,tick,elapsed){
  if(!leg||leg.tick!==tick||a.hp<=0||a.shortcutY!=null||leg.y!==a.galleryY||
    leg.toX!==a.x||leg.toZ!==a.z)return
  const t=Math.min(1,Math.max(0,elapsed/600)),dx=a.x-leg.x,dz=a.z-leg.z
  if(dx||dz)return {x:leg.x+t*dx,z:leg.z+t*dz,yaw:Math.atan2(dx,dz),running:leg.running}
}
export function tilePose(a,tick,elapsed){
  const path=a.tileTrail, origin=a.tileOrigin
  if(!origin||a.tileTick!==tick||!path?.length||a.glider||a.shortcutY!=null||
     a.hp<=0||path.length>2||path.at(-1).x!==a.x||path.at(-1).z!==a.z)return
  const running=path.length===2||!!a.running
  const phase=Math.max(0,elapsed)/(running?300:600)
  if(phase>=path.length)return
  const i=Math.floor(phase),p=i?path[i-1]:origin,q=path[i]
  const dx=q.x-p.x,dz=q.z-p.z
  if(Math.max(Math.abs(dx),Math.abs(dz))>1.001)return
  return {x:p.x+dx*(phase-i),z:p.z+dz*(phase-i),yaw:Math.atan2(dx,dz),running}
}

// Manual directions are absolute. Only the newest unacknowledged direction
// can survive coalescing. Preview its facing, never the occupied cell.
export function localPrediction(game){
  let pending,origin
  function reset(){
    pending=origin=undefined
    delete game.previewYaw
  }
  function sample(now){
    const h=game.hero
    if(game.gridVersion!==gridVersion||game.rulesVersion!==rulesVersion||h.hp<=0||
      h.root>0||h.glider||h.shortcutY!=null||h.galleryY!=null||h.towerY!=null||
      game.shortcut||game.ownerReview?.active||origin&&
      (!!origin.upper!==!!h.upper||origin.instance!==h.instance||Math.hypot(origin.x-h.x,origin.z-h.z)>3))return reset()
    origin=h
    if(pending?.seq<=game.acceptedSeq)pending=undefined
    render(now)
  }
  function input(x,z,now=performance.now(),seq=Infinity){
    pending=x||z?{x,z,seq,now}:undefined
    render(now)
  }
  function render(now){
    delete game.previewYaw
    if(!origin||!pending||now-pending.now>600)return
    const {x,z}=pending,a=origin
    const angle=Math.round(Math.atan2(x,z)*4/Math.PI)*Math.PI/4
    const dx=Math.round(Math.sin(angle)),dz=Math.round(Math.cos(angle))
    if(pending.origin!==origin){
      pending.origin=origin
      pending.legal=gridSweep(a,a.x,a.z,a.x+dx,a.z+dz,a.upper)
    }
    if(pending.legal)game.previewYaw=angle
  }
  return {reset,sample,input,render}
}
