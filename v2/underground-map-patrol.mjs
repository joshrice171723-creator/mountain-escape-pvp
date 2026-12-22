// Tick zero is the first frame of a fresh, undisturbed run. The recorded
// first turn includes the initial formation offset and any departure delay.
export function dungeonPoint(r,tick){
  const n=r.path.length-1
  const t=Math.max(0,tick-r.far+n)%r.period
  return r.path[Math.max(0,Math.min(n,t,2*n+r.farDwell-t))]
}
export function minePoint(g,tick){
  const [home,end]=g.route
  const n=(g.period-8)/2
  let step=0
  if(g.wanderer){
    const t=tick%g.period
    step=Math.min(n,t,Math.max(0,2*n+4-t))
  }else{
    // Mine leaders spawn at home. World offsets change their target first,
    // then the actor walks one cell each tick, including a partial first leg.
    for(let i=1;i<=tick;i++){
      const outbound=(i+g.offset)%g.period<n+4
      step=outbound?Math.min(n,step+1):Math.max(0,step-1)
    }
  }
  return home.map((v,j)=>v+Math.sign(end[j]-v)*step)
}
