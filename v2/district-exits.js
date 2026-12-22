// One-way outbound lines. The authoritative game checks each rider.
export const mountainRoutes=[
 {id:'cloudstep-south',kind:'tightrope',destination:'South shelf',level:70,from:[193,-876],to:[194,-849.5]},
 {id:'cloudstep-scar',kind:'zipline',destination:'High Scar',level:60,from:[206,-880],to:[274,-804]},
 {id:'cloudstep-barrow',kind:'zipline',destination:'Cold Barrow',level:65,from:[198,-896],to:[238,-949]}
]
export function gradeExits(ground){
 for(const r of mountainRoutes){
  const [x,z]=r.from,[u,v]=r.to,points=[]
  const count=Math.ceil(Math.hypot(u-x,v-z)*5)
  for(let i=0;i<=count;i++){
   const t=i/count,a=x+t*(u-x),b=z+t*(v-z)
   const p=[a,b,ground(a,b)+Math.min(.55,t*5,(1-t)*5)]
   while(points.length>1){
    const m=points.at(-2),n=points.at(-1)
    if((n[2]-m[2])*Math.abs(b-n[1])>(p[2]-n[2])*Math.abs(n[1]-m[1]))break
    points.pop()
   }
   points.push(p)
  }
  const stations=[0]
  for(let i=1;i<points.length;i++)stations.push(stations.at(-1)+Math.hypot(...points[i].map((v,k)=>v-points[i-1][k])))
  const len=stations.at(-1)
  Object.assign(r,{name:r.destination+' '+r.kind,direction:'Ascent',travel_XZY:points,stations,landing_diameter_u:4,
   shortcut_XZY:[points[0],points.at(-1)],animation_overhead_s:.45,action_s:+(.45+len/(r.kind==='zipline'?16:6.5)).toFixed(2),shortcut_u:+len.toFixed(1)})
 }
}
