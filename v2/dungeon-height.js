import data from './dungeon-data.js'

// The four training sites rise between level fighting pockets. A smooth
// apron leaves the return hall level and meets the outer walks at zero.
const levels=[[3,4,14,8,19],[0,-5,8,8,12],[0,-2,3,5,6],[2,-3,4,0,7]]
const terraces=levels.map((heights,i)=>data[i].filter(p=>p[1]==='Pack')
  .map((p,j)=>[5000+400*i+p[3],p[4]-380,heights[j]]))
const storeys={4:[0,14,28],5:[0,15,31,46],6:[0,16,-12],8:[0,18,36,55]}
export function undergroundHeight(x,z){
  const i=Math.floor((x-5000)/400)
  if(!terraces[i])return storeys[i]?.[Math.floor(-z/380)]??0
  for(const [u,v,h] of terraces[i]){
    const distance=Math.max(Math.abs(x-u),Math.abs(z-v))
    if(distance>=35)continue
    const t=Math.min(1,(35-distance)/22)
    return h*t*t*(3-2*t)
  }
  return 0
}
