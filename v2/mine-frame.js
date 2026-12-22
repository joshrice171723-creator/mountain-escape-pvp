export function fitMineFrame(ring,i,used){
  // Keep both ends of the lintel on one straight wall facet.
  let best
  for(let offset=-6;offset<=6;offset++){
    const j=(i+offset+ring.length)%ring.length
    const [x,z]=ring[j],[u,v]=ring[(j+1)%ring.length]
    const length=Math.hypot(u-x,v-z)
    if(!length||used.has(j))continue
    const dx=(u-x)/length,dz=(v-z)/length
    const scale=Math.min(1,length/3.06)
    const along=Math.max(1.53*scale,Math.min(length-1.53*scale,
      (ring[i][0]-x)*dx+(ring[i][1]-z)*dz))
    const cx=x+along*dx,cz=z+along*dz
    const distance=Math.hypot(cx-ring[i][0],cz-ring[i][1])
    const score=scale-.042*distance
    if(distance<=6&&(!best||score>best.score))
      best={x:cx,z:cz,dx,dz,scale,score,j}
  }
  used.add(best.j)
  return best
}
