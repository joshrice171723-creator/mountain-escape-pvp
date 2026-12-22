// Attach silhouettes to the actual spine of each solid escarpment. All faces
// share its vertex buffer, material and distance limit.
export function crown(tri,zone,index,x,y,z){
  const wall=0xcab58d,timber=0x503628,slate=0x374555,amber=0xffcc62
  function tier(cx,cz,bottom,top,r,s,shade,depth=1,n=4){
    const point=(i,h,a)=>{
      const angle=(i+.5)*2*Math.PI/n
      return [cx+a*Math.cos(angle),h,cz+a*depth*Math.sin(angle)]
    }
    for(let i=0;i<n;i++){
      const a=point(i,bottom,r),b=point(i+1,bottom,r)
      const c=point(i+1,top,s),d=point(i,top,s)
      tri(a,d,b,shade)
      if(s){tri(d,c,b,shade);tri(d,[cx,top,cz],c,shade)}
    }
  }
  const stack=(...args)=>tier(x,z,...args)
  if(zone==='frost'||zone==='moor'){
    const ice=zone==='frost'
    const dark=ice?0x507da0:0x483d62,light=ice?0xbdeffe:0xc67bef
    stack(y-5,y+.15,2.55,1.95,dark,.8,7)
    for(let k=-1;k<=1;k++){
      const a=x+k*1.25,b=z+k*.41,h=y+(k===0?4+index%3:k===1?2.5:1.3)
      tier(a,b,y-4,h,.91,.54,dark,1,6)
      tier(a,b,h,h+.24,.61,.61,light,1,6)
      tier(a,b,h+.24,h+(ice?2.6:1.2),.59,0,ice?0xf4ffff:0x85529e,1,6)
    }
    return
  }
  if(zone==='clay'){
    stack(y-5,y+2,2.35,1.42,0xad5331,1,8)
    stack(y+2,y+2.45,1.64,1.69,0xf3bd72,1,8)
    stack(y+2.45,y+4,1.39,1.18,0xc47743,1,8)
    stack(y+4,y+4.42,1.75,1.92,0x804330,1,8)
    stack(y+4.42,y+4.67,1.92,1.77,0xf2ad62,1,8)
    return
  }
  const tall=index%3===0,h=y+(tall?3.6:1.45)
  stack(y-5,y+.2,2.45,1.98,0x665950)
  stack(y+.2,h,1.86,1.86,tall?timber:wall)
  stack(h,h+.19,2.11,2.11,timber)
  stack(h+.19,h+.95,1.83,1.83,wall)
  for(const k of [-1,1]){
    tier(x+k*1.3,z,h+.29,h+.84,.44,.44,amber)
    tier(x,z+k*1.3,h+.29,h+.84,.44,.44,amber)
    for(const j of [-1,1])tier(x+k*1.25,z+j*1.25,y+.19,h+1,.18,.18,timber)
  }
  stack(h+.95,h+1.16,2.48,2.48,timber)
  stack(h+1.16,h+(tall?4.7:3.2),2.5,0,zone==='pine'?0xa34129:slate)
  if(tall){
    stack(h+4.5,h+6.2,.09,.09,timber)
    tri([x,h+6.2,z],[x+1.65,h+5.89,z],[x,h+5.42,z],amber)
  }else{
    tier(x+.89,z-.38,h+1.2,h+3,.36,.36,0x735043)
    tier(x+.89,z-.38,h+3,h+3.22,.46,.46,timber)
  }
}
