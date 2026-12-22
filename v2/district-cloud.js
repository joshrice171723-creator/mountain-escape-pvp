// M12A. Broad overlapping earth shelves, in X,Z,Y,half-width. No second floor.
export const cloudBands=[
 [[226.277,-782.434,10.8,8],[228,-807,21,13],[210,-812,23,12],[162,-814,48,11],[148,-827,49,13],[151,-846,55,12],[174,-849,57,14],[219,-850,80,12],[235,-858,82,12],[235,-886,96,10],[229,-886,99.024,10],[210,-886,108.6,10],[193,-886,108.6,16]],
 [[217.437,-964.272,10.3,7],[176,-961,30,9],[149,-955,42,10],[146,-940,46,9],[165,-940,55,10],[184,-941,64,9],[184,-924,72,9],[178,-914,77,8],[154,-914,88.5,9],[151,-905,92,9],[151,-886,96,10],[157,-886,99.024,10],[176,-886,108.6,10],[193,-886,108.6,16]]
]
export const cloudPaths=cloudBands.map(rows=>rows.map(([x,z])=>[x,z]))
const clamp=t=>Math.max(0,Math.min(1,t))
const cuts=cloudBands.flatMap(rows=>rows.slice(1).map(([u,v,h,w],i)=>{
 const [x,z,y,r]=rows[i],dx=u-x,dz=v-z
 return {x,z,y,r,dx,dz,dy:h-y,dr:w-r,inv:1/(dx*dx+dz*dz)}
}))
export const inCloud=(x,z)=>x>=126&&x<=255&&z>=-980&&z<=-770
export function cloudHeight(x,z,old){
 if(!inCloud(x,z))return old
 const rim=clamp(Math.min(x-126,255-x,z+980,-770-z)/9)
 const wave=Math.sin(x*.19+z*.09)+.7*Math.sin(z*.31-x*.12)+.32*Math.cos(z*.57+x*.41)
 let top=7.1+wave,sum=0,weight=0,closest=Infinity
 for(const s of cuts){
  const a=x-s.x,b=z-s.z,t=clamp((a*s.dx+b*s.dz)*s.inv)
  const d=Math.hypot(a-t*s.dx,b-t*s.dz),edge=d-1.25*(s.r+t*s.dr)
  const height=s.y+t*s.dy
  const excess=Math.max(0,edge-wave*clamp((edge+5)/5))
  const w=Math.max(0,1-d/12)**3/(.5+d*d)
  weight+=w;sum+=w*height;closest=Math.min(closest,d)
  top=Math.max(top,height-excess*(1.45+.17*excess))
 }
 if(weight)top+=(sum/weight-top)*clamp((10-closest)/4)
 const summit=Math.hypot(x-193,z+886)
 const noise=clamp((summit-11)/10)*(.23*wave+.18*Math.sin(.32*x+.23*z))
 // Keep the Cold Barrow ice pillar at its original valley datum.
 const notch=Math.min(clamp(Math.max(197-x,z+921,-949-z)/8),
   clamp(Math.max(237-x,z+903)/9))
 if(x>190&&z<=-920&&z>=-950){
   const cut=clamp(Math.min((x-190)/8,(-z-920)/5,(z+950)/5))
   top+=(6.3-top)*cut
   if(cut===1)return 6.3
 }
 let result=old+(top+noise-old)*rim*notch
 // The two open fans join the existing valley along the eastern edge.
 for(const path of cloudBands){
  const [u,v,h]=path[0]
  const fan=clamp((x-u)/11)*clamp((10-Math.abs(z-v))/6)
  const base=h+(6-h)*clamp((x-u)/(255-u))
  result+=(base-result)*fan
 }
 const cap=clamp((10-Math.abs(z+886))/5)*clamp((42-Math.abs(x-193))/5)*clamp((48-Math.abs(x-193))/5)
 const apron=96+12.6*clamp((42-Math.abs(x-193))/25)
 const turn=Math.max(0,Math.abs(z+886)-5)*clamp((Math.abs(x-193)-32)/9)
 result+=(apron-(x>193?.5:.2)*turn-result)*cap
 return result+27.15*clamp((result-11)/97.6)*rim
}
// Both doors lead to the same continuous cap. Progress only increases inward.
export function cloudProgress(x,z){
 if(Math.abs(z+886)>18)return 0
 return clamp((36-Math.max(Math.abs(x-193),Math.abs(z+886)*2))/19)
}
export const cloudCrossings=[
 {id:'CS32',name:'West cleft',level:32,from:[195,-812.75],to:[195,-849.47],via:cloudPaths[0].slice(3,7)},
 {id:'CS44',name:'North ravine',level:44,from:[160,-940],to:[160,-914],via:cloudPaths[1].slice(4,8)}
]
export function gradeCrossings(ground){
 for(const r of cloudCrossings){
  const [x,z]=r.from,[u,v]=r.to
  const point=([x,z])=>[x,z,ground(x,z)]
  const path=[r.from,...r.via,r.to]
  let ordinary=0
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[c,d]=path[i]
   let last=point(path[i-1])
   for(let j=1;j<=100;j++){
    const p=point([a+(c-a)*j/100,b+(d-b)*j/100])
    ordinary+=Math.hypot(...p.map((n,k)=>n-last[k]))
    last=p
   }
  }
  const points=[point(r.from)]
  // Raised anchors clear the convex edges of the stone shelves.
  for(let i=1;i<=80;i++){
   const t=i/80,p=point([x+(u-x)*t,z+(v-z)*t])
   if(i<80)p[2]+=.6
   while(points.length>1){
    const a=points.at(-2),b=points.at(-1)
    if((b[2]-a[2])*Math.abs(p[1]-b[1])>(p[2]-b[2])*Math.abs(b[1]-a[1]))break
    points.pop()
   }
   points.push(p)
  }
  const stations=[0]
  for(let i=1;i<points.length;i++)stations.push(stations.at(-1)+Math.hypot(...points[i].map((a,k)=>a-points[i-1][k])))
  const len=stations.at(-1),time=+(len/6.5+.45).toFixed(2)
  Object.assign(r,{direction:'Ascent',travel_XZY:points,stations,landing_diameter_u:4,
   shortcut_XZY:[points[0],points.at(-1)],animation_overhead_s:.45,action_s:time,
   ordinary_u:+ordinary.toFixed(1),shortcut_u:+len.toFixed(1),saved_run_s:+(ordinary/6.5-time).toFixed(1)})
 }
}
