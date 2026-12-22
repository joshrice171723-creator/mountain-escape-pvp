import {riverX,riverHalf,BRIDGES} from './geography.js'
import {PENTAGON,PRISON_CENTER} from './prison-site.js'

// Keep each whole outcrop in the non-walkable shelf. Channel-relative offsets
// follow the bend without cutting a diagonal across the bank.
export function creek(tri){
  const safe=([x,y,z])=>{
    const r=Math.hypot(x-PRISON_CENTER.x,z-PRISON_CENTER.z)
    return z>=-889&&r>24.5&&r<35.95&&Math.abs(x-riverX(z))<riverHalf(z)-.12&&
      PENTAGON.every(p=>Math.hypot(x-p.x,z-p.z)>4)&&BRIDGES.every(b=>Math.abs(b-z)>4)
  }
  const point=(z,d,y)=>[riverX(z)+d,y,z]
  const slate=[0x415768,0x596f7d,0x738793,0x496071,0x374e60]
  function stone(z,d,w,h,phase){
    const ring=[],cap=[]
    for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5+phase,u=w*Math.cos(a),v=.76*w*Math.sin(a)
      ring.push(point(z+v,d+u,-.025))
      cap.push(point(z+.57*v,d+.63*u,.047+h*(.8+.14*Math.cos(a))))
    }
    if(![...ring,...cap].every(safe))return
    for(let i=0;i<5;i++){
      const j=(i+1)%5
      tri(slate[i],ring[i],ring[j],cap[i])
      tri(slate[(i+1)%5],cap[i],cap[j],ring[j])
    }
    for(let i=1;i<4;i++)tri(h>.22?0xd1e1df:0x91a7af,cap[0],cap[i],cap[i+1])
  }
  for(const side of [-1,1])for(let i=0;i<25;i++){
    const z=-888.45+i*.97+.19*Math.sin(i*4+side)
    const w=.32+.17*Math.cos(i*2.4+side)
    stone(z,side*(3.32-w),w,.73*w,i*.88)
    if(i%3!==1)stone(z+.34,side*(2.95-1.6*w),.17,.11,i)
    // Broken, tapered eddies just above the existing .039 water crest.
    for(let k=0;k<2;k++){
      const v=z+.14*k,d=side*(2.75-w*2-.1*k)
      const a=point(v,d,.054),b=point(v+.24,d-side*.11,.055)
      const c=point(v+.19,d-side*.18,.056),e=point(v+.44,d-side*.16,.054)
      if([a,b,c,e].every(safe)){
        tri(k===0?0xdaf4ee:0x88c7d0,a,b,c)
        tri(0xa3dce0,b,c,e)
      }
    }
  }
}