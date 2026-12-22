// Shared by the server, client and painted boundary in Alderwatch.
export const DUEL_GROUND=Object.freeze({x:-0.65,z:11.95,radius:3.55})

export function inRing(a){
  if(!a||!Number.isFinite(a.x)||!Number.isFinite(a.z))return false
  const {x,z,radius}=DUEL_GROUND
  return (a.x-x)**2+(a.z-z)**2<=radius*radius+1e-9
}
