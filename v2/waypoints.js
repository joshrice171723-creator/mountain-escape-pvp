import {isInsideInn} from './shop-sites.js'
// Travel and binding use the same landing spots, outside doors and the ring.
export const WAYPOINTS={
  town:{x:-8.5,z:11.5,name:'Alderwatch Inn'},
  mine:{x:494.05,z:-21.4,name:'Emberpost Inn'},
  arena:{x:-2,z:79,name:'Dueling Grounds'}
}

export function nearWaypoint(actor){
  if(!Number.isFinite(actor?.x)||!Number.isFinite(actor?.z))return null
  if(isInsideInn(actor.x,actor.z))return "town"
  for(const id in WAYPOINTS){
    const {x,z}=WAYPOINTS[id]
    if((actor.x-x)**2+(actor.z-z)**2<=1.45**2)return id
  }
  return null
}
