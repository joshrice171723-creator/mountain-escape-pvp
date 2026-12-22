// Distance to the complement of the union of local walk rectangles.
// The local clipping square caps the reported distance at six world units.
export function clearance(a,tiles){
  const r=6,lines=new Set([-r,r]),rects=[]
  for(const t of tiles){
    const l=Math.max(-r,t.x-t.w/2-a.x),h=Math.min(r,t.x+t.w/2-a.x)
    const n=Math.max(-r,t.z-t.d/2-a.z),s=Math.min(r,t.z+t.d/2-a.z)
    if(l>=h||n>=s)continue
    lines.add(l);lines.add(h);rects.push({l,h,n,s})
  }
  const xs=[...lines].sort((a,b)=>a-b)
  let best=r
  for(let i=1;i<xs.length;i++){
    const x=(xs[i-1]+xs[i])/2,dx=Math.max(0,xs[i-1],-xs[i])
    const spans=rects.filter(t=>x>t.l&&x<t.h).sort((a,b)=>a.n-b.n)
    let end=-r
    for(const t of spans){
      if(t.n>end+1e-8)best=Math.min(best,Math.hypot(dx,Math.max(0,end,-t.n)))
      end=Math.max(end,t.s)
    }
    if(end<r)best=Math.min(best,Math.hypot(dx,Math.max(0,end)))
  }
  return best
}
