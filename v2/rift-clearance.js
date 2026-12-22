import {RIFTS} from './geography.js'

// Dusk Court has its own raised island, protected pool and radial causeway.
// The north survey already grades both dungeon pads to a 20-unit radius.
const cuts=RIFTS.filter(([,z,name])=>z>=-1120&&name!=='Dusk Court')
const bands=new Map()
for(const site of cuts){
  for(let i=Math.floor((site[1]-22)/32);i<=Math.floor((site[1]+22)/32);i++){
    if(!bands.has(i))bands.set(i,[])
    bands.get(i).push(site)
  }
}
const empty=[]
export function inRift(x,z,r=14){
  for(const [u,v] of bands.get(Math.floor(z/32))??empty)
    if((x-u)**2+(z-v)**2<=r*r)return true
  return false
}
// One shared mesh for movement, sight lines, the mosaic and the visible cliff.
// Leave 14 units of clear floor, then roll the rim back into the mountain.
export function carveRift(x,z,y,original){
  for(const site of bands.get(Math.floor(z/32))??empty){
    const [u,v]=site,d2=(x-u)**2+(z-v)**2
    if(d2>=484)continue
    const sill=original(u,v),t=Math.max(0,(Math.sqrt(d2)-14)/8)
    return sill+(y-sill)*t*t*(3-2*t)
  }
  return y
}
