// Dedicated practice fighters have fixed positions on the public concourse.
export const sparringPosts=new Map([
  ['bot5',{name:'Kara',x:-2.2,z:78,yaw:-Math.PI*.75,style:'melee'}],
  ['bot6',{name:'Orin',x:2.2,z:78,yaw:Math.PI*.75,style:'ranged'}]
])

// One common sand floor. Spectators stay on the walkways and in the plaza.
export const COURT_X=44,COURT_Z=36,COURT_HALF=40
export const COURTS=Object.freeze([Object.freeze({x:0,z:168})])
export const STARTS=Object.freeze([194,168,142].flatMap(z=>[-22,22].map(x=>Object.freeze({x,z}))))
// Full footprints. Low cover blocks feet and melee but allows shots overhead.
export const OBSTACLES=Object.freeze([
  [0,81,2.4,5],[0,55,2.4,5],
  [13,75,7,1.8],[-13,75,7,1.8],[13,61,7,1.8],[-13,61,7,1.8],
  [5,70,2.2,5.6],[-5,66,2.2,5.6],
  [17,68,2.1,2.1],[-17,68,2.1,2.1],
  [1,62,3,1.6],[-1,74,3,1.6]
].map(([x,z,w,d])=>Object.freeze({x:x*2,z:168+(z-68)*2,w:w*2,d:d*2})))
// Ground-level walls, posterns and the walk around the outer foundations.
export const CASTLE_SCALE=3,VENUE_X=230,VENUE_END=426,WALL_X=204,WALL_END=378
export const POSTERN_Z=207,POSTERN_HALF=22.5
export function inVenue(a){
  return !!a&&Number.isFinite(a.x)&&Number.isFinite(a.z)&&Math.abs(a.x)<=VENUE_X&&a.z>=72&&a.z<=VENUE_END
}
export function courtAt(a){
  return inVenue(a)&&Math.abs(a.x)<=COURT_X&&Math.abs(a.z-COURTS[0].z)<=COURT_Z?COURTS[0]:null
}
