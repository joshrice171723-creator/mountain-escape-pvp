import {SUMMIT} from './summit-site.js'

export const GLIDER={...SUMMIT.glider,kind:'glider',name:'Summit Glider',height:3.1}
export const FLIGHTS=[
  {id:'briar',name:'Briar Camp',x:-129.5,z:-138.5},
  {id:'court',name:'Sunken Court',x:90.5,z:-518.5},
  {id:'frost',name:'Frostwall Approach',x:-69.5,z:-854.5}
]

export function startGlide(h,flight,ground){
  const start={x:h.x,z:h.z},end={x:flight.x,z:flight.z}
  const distance=Math.hypot(end.x-start.x,end.z-start.z)
  const y=ground(start.x,start.z),landing=ground(end.x,end.z)
  h.shortcutY=y
  h.glider=flight.id
  return {id:'glide-'+flight.id,start,end,elapsed:0,hp:h.hp,
    route:{glider:true,action_s:distance/22+2,y,landing}}
}

export function advanceGlide(h,trip){
  const {start,end,route,elapsed}=trip
  const dx=end.x-start.x,dz=end.z-start.z
  const t=Math.min(1,elapsed/route.action_s)
  const ease=x=>x*x*(3-2*x)
  const remaining=route.action_s-elapsed
  // Lift above the crest before accelerating, then flare over the landing.
  const ramp=s=>s<2?s*s/4:s-1
  const p=(ramp(elapsed)-Math.max(0,2-remaining)**2/4)/(route.action_s-2)
  h.x=start.x+p*dx
  h.z=start.z+p*dz
  h.yaw=Math.atan2(dx,dz)
  h.shortcutY=route.y+(route.landing-route.y)*ease(t)
    +42*ease(Math.min(1,elapsed/3,remaining/4))
  h.moving=false
}

