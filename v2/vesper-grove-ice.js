// Blue cores, aqua roots and narrow cut edges share vertices, with no overlays.
export function ice(tri,seed=0){
  const spin=seed*2.39996323
  const core=[0x3175de,0x439ffa,0x245ac2,0x519aff,0x346ddd]
  const cap=[0x95deff,0x619aff,0x79baff,0x477de4,0x89cfff]
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
  function shard(angle,base,lean,r,h){
    const point=(d,y,s)=>[d*Math.cos(angle)-s*Math.sin(angle),y,d*Math.sin(angle)+s*Math.cos(angle)]
    const tip=point(base+lean,h,r*.17)
    const ring=(high)=>Array.from({length:5},(_,i)=>{
      const a=i*Math.PI*.4+.27
      const width=r*(high?1:.64)
      return point(base+(high?lean*.66:0)+width*Math.cos(a),high?h*(.68+.065*Math.sin(a)):0,width*Math.sin(a))
    })
    const foot=ring(false),shoulder=ring(true)
    for(let i=0;i<5;i++){
      const j=(i+1)%5,a=foot[i],b=foot[j],c=shoulder[i],d=shoulder[j]
      const u=mix(a,b,.075),v=mix(c,d,.075),w=mix(v,tip,.052),k=mix(d,tip,.052)
      tri(0x91faff,a,u,v)
      tri(0xb4efff,a,v,c)
      tri(i%2?0x49daff:0x36b7ff,u,b,d)
      tri(core[i],u,d,v)
      tri(0xe2fcff,c,v,tip)
      tri(0xb6efff,v,d,k)
      tri(0xb6efff,v,k,w)
      tri(cap[i],w,k,tip)
    }
  }
  shard(spin,0,.32,.32,2.1)
  shard(spin+2.65,.27,.48,.215,1.24+.13*Math.sin(spin))
  shard(spin-1.54,.33,.34,.17,.82+.09*Math.cos(spin))
}
