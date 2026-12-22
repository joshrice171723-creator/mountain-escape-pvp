// Keep the survey as the baseline. Expand playable shoulders and relief together.
const clamp=t=>Math.max(0,Math.min(1,t))
const key=(x,z)=>(x>>4)+128*(z>>4)
export function mountainField(climbs){
 const bins=new Map()
 for(const m of climbs){
  if(m.name==='Cloudstep')continue
  for(const trail of m.trails){
   const ps=trail.waypoints_XZ_trailY_groundY
   for(let i=1;i<ps.length;i++){
    const [x,z,y]=ps[i-1],[u,v,h]=ps[i],dx=u-x,dz=v-z
    const s={x,z,y,dx,dz,dy:h-y,inv:1/(dx*dx+dz*dz||1),peak:m.peak,base:ps[0][2]}
    for(let a=Math.floor((Math.min(x,u)-34)/16);a<=Math.floor((Math.max(x,u)+34)/16);a++)
     for(let b=Math.floor((Math.min(z,v)-34)/16);b<=Math.floor((Math.max(z,v)+34)/16);b++){
      const k=a+128*b
      if(!bins.has(k))bins.set(k,[])
      bins.get(k).push(s)
     }
   }
  }
 }
 function field(x,z,old){
  const nearby=bins.get(key(Math.floor(x),Math.floor(z)))
  if(!nearby)return old
  let sum=0,w=0,edge=Infinity,nearest=Infinity,peak
  for(const s of nearby){
   const a=x-s.x,b=z-s.z,t=clamp((a*s.dx+b*s.dz)*s.inv)
   const d2=(a-t*s.dx)**2+(b-t*s.dz)**2
   if(d2>1156)continue
   if(old===undefined){if(d2<12.25)return true;continue}
   if(d2<nearest){nearest=d2;peak=s.peak}
   const h=s.y+t*s.dy,f=clamp((h-s.base)/(s.peak.Y-s.base))
   const shoulder=Math.cos(f*4*Math.PI)
   const radius=1.25*(8+Math.max(0,-shoulder)*10+6*f**6)
   const d=Math.sqrt(d2)
   edge=Math.min(edge,d-radius)
   const weight=clamp(1-d/34)**2/(.8+d2)**1.55
   sum+=weight*(h+.25*s.peak.Y*f);w+=weight
  }
  if(!w)return old
  const blend=clamp(1-(edge+Math.sin(x*.27+z*.21)+.6*Math.sin(z*.54))/10)
  // Flat fighting benches at the lower and upper turns, plus a broad summit.
  const summit=peak.Y*1.25,raw=sum/w
  const half=Math.min(2.5,summit*.043)
  let y=raw
  for(const level of [.36,.71]){
   const delta=raw-summit*level,dist=Math.abs(delta)
   if(dist<half*3.5)y-=Math.sign(delta)*Math.min(dist,half)*clamp((half*3.5-dist)/(half*2.5))
  }
  const r=Math.hypot(x-peak.x,z-peak.z)
  const cap=clamp((22-r)/7)*clamp((raw/summit-.68)/.2)
  y+=(summit-y)*cap
  return old+(y-old)*blend*blend*(3-2*blend)
 }
 return field
}
