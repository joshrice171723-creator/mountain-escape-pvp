import {northFootprints} from './north-sites.js'

export const OLD_NORTH=-1120,ICE_MID=-1220,ICE_END=-1320,FIRE_MID=-1420,NORTH_Z=-1520
export const northBiome=z=>z<ICE_END?'fire':'frost'

const smooth=t=>{
  t=Math.max(0,Math.min(1,t))
  return t*t*(3-2*t)
}

// Blend from the surveyed sill. Keep the roads and both portal pads level.
export function northHeight(x,z,edgeY=0){
  const depth=OLD_NORTH-z,volcanic=smooth((ICE_END-z+20)/40)
  const roadDistance=Math.min(Math.abs(x),Math.abs(Math.abs(x)-210),
    Math.abs(z-ICE_MID),Math.abs(z-ICE_END),Math.abs(z-FIRE_MID))
  const portal=z<ICE_END?Math.hypot(x,z+1490):Math.hypot(x-355,z+1270)
  // The extra three units keep every triangle crossing the 20-unit pad flat.
  const relief=smooth((roadDistance-5)/25)*smooth((portal-23)/23)
  const swell=2.3*Math.sin(.047*x+.021*z)+1.8*Math.cos(.053*z-.016*x)
  const folds=1.2*Math.sin(.081*x-.064*z)+.6*Math.cos(.11*x+.08*z)
  // Narrow basalt ridges between camps, clear of the crossing roads.
  let spur=0
  if(z<ICE_END){
    const dz=z+(z<FIRE_MID?1470:1370)
    const dx=Math.abs(x)-(Math.abs(x)>210?282:72)
    spur=Math.max(0,7.5-.56*Math.abs(dx+.18*dz)-.32*Math.abs(dz))
  }
  const grade=5+volcanic*2+relief*(1.6+swell+folds*(.6+.4*volcanic)+spur)
  return edgeY+(grade-edgeY)*smooth(depth/28)
}

const strips=new Map()
for(const site of northFootprints){
  const [,z,r]=site
  for(let k=Math.floor((z-r)/16);k<=Math.floor((z+r)/16);k++){
    if(!strips.has(k))strips.set(k,[])
    strips.get(k).push(site)
  }
}
export function northBlocked(x,z){
  const sites=strips.get(Math.floor(z/16))
  if(sites)for(const [u,v,r] of sites)if((x-u)**2+(z-v)**2<r*r)return true
  return false
}
