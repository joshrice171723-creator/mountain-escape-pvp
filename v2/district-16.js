// Ashen Vault. Angle zero faces south. The opening on the west apron follows
// the measured flank to [302,-786], which crosses the southwest rim.
const basalt=[0x49414b,0x332e39,0x5a4d52,0x494451,0x383441]
const violet=0x4a455e,glass=0x292b40,blue=0x61c2ed,ice=0xa2e7ff
const fire=0xe5501f,amber=0xff9c35,iron=0x272330
const sides=[-1,1], tau=2*Math.PI
const cx=320,cz=-800
const angle=i=>i*tau/112
const sin=Math.sin,cos=Math.cos
const point=(a,r,h)=>[cx+sin(a)*r,h,cz+cos(a)*r]

// Omit complete voussoirs where any part would overlap a walk. The 3 u
// diagonal is clipped using the perpendicular distance to its centerline.
function outlet(a,r){
  const u=sin(a)*r,v=cos(a)*r
  if(Math.abs(u)<(v>0?2.94:2)) return true
  return u<-7 && v>0 && Math.abs(14*(u+7)+11*v)<1.5*Math.hypot(11,14)
}
const rim=Array.from({length:112},(_,i)=>{
  for(const a of [angle(i),angle(i+.5),angle(i+1)])
    if(outlet(a,16.2)||outlet(a,17)) return 0
  return i%7===0?5:3.05+.23*((i*3)%7)
})
const ledgeRails=[[248,-823,248.6,-809],[269.4,-823,270,-809],
  [248.6,-823,257.5,-822.4],[260.5,-823,269.4,-822.4]]

export function siteTop(p,x,z){
  const [w,n,e,s]=p.bounds_XZ
  if(x<w||x>e||z<n||z>s) return -Infinity
  if(p.kind==='solid') return p.top_Y
  if(p.kind==='deck'){
    return ledgeRails.some(([a,b,c,f])=>x>=a&&x<=c&&z>=b&&z<=f) ? p.pad_Y+1.2 : -Infinity
  }
  const r=Math.hypot(x-cx,z-cz)
  if(r<16.2||r>17) return -Infinity
  const i=Math.floor((Math.atan2(x-cx,z-cz)+tau)*112/tau)%112
  return rim[i]?p.pad_Y+rim[i]:-Infinity
}

export function buildSites(d,kit){
  const [ring,pillar,ledge]=d.survey.construction.structures
  vault(ring,kit)
  shard(pillar,kit)
  shelf(ledge,kit)
}

function vault(p,{triangle,beam,rock}){
  const y=p.pad_Y
  function quad(a,b,c,d,color){triangle(a,b,c,color);triangle(a,c,d,color)}
  // A solid basal course, faceted volcanic glass and separate glowing collars.
  function sector(a,b,r,R,h,H,c){
    const A=point(a,r,h),B=point(b,r,h),C=point(b,R,h),D=point(a,R,h)
    const E=point(a,r,H),F=point(b,r,H),G=point(b,R,H),J=point(a,R,H)
    quad(A,B,F,E,c);quad(C,D,J,G,c);quad(A,E,J,D,c);quad(B,C,G,F,c)
    quad(E,F,G,J,c)
  }
  for(let i=0;i<112;i++){
    const h=rim[i]
    if(!h) continue
    const a=angle(i),b=angle(i+1),mid=(a+b)/2
    sector(a,b,16.2,17,y-.6,y+.55,basalt[i%5])
    sector(a,b,16.24,16.96,y+.55,y+.68,i%4===0?fire:iron)
    sector(a,b,16.23,16.97,y+.68,y+h-.29,basalt[(i*3)%5])
    sector(a,b,16.2,17,y+h-.29,y+h,basalt[(i+2)%5])
    if(h===5){
      for(const r of [16.215,16.982]){
        const glyph=(t,k)=>point(mid+t,r,y+k)
        for(const dir of sides){
          triangle(glyph(0,4.46),glyph(.014*dir,3.56),glyph(0,2.66),blue)
          triangle(glyph(0,4.1),glyph(.009*dir,3.56),glyph(0,3.01),glass)
        }
        beam(glyph(0,1.42),glyph(0,2.64),.014,ice)
      }
    }
  }
  // Flush bridges interrupt the two concentric lava lips. No collision or
  // overhead props cross the radial walks or the seven-unit west apron.
  for(let i=0;i<112;i++){
    const a=angle(i),b=angle(i+1),m=(a+b)/2
    for(const r of [10.45,13.4]){
      const u=r*sin(m),v=r*cos(m)
      const crossing=Math.abs(u)<2.6||Math.abs(v)<2.6||
        (u<0 && v>0 && Math.abs(14*(u+7)+11*v)<2.22*Math.hypot(11,14))
      const color=crossing?basalt[i%5]:i%4===0?amber:fire
      sector(a,b,r-.26,r+.26,y-.18,y+.031,color)
      if(!crossing){
        sector(a,b,r-.37,r-.26,y-.16,y+.068,iron)
        sector(a,b,r+.26,r+.37,y-.16,y+.068,iron)
      }
    }
    if(i%2) continue
    sector(a,angle(i+2),5.83,6.23,y-.13,y+.025,basalt[i%5])
    sector(a,b,5.94,6.08,y+.025,y+.043,i%4===0?blue:violet)
  }
  // The rift is a recessed mosaic with a bright core, not a solid obstacle.
  for(let i=0;i<32;i++){
    const a=i*tau/32,b=(i+1)*tau/32
    triangle([cx,y+.051,cz],point(a,2.65,y+.04),point(b,2.65,y+.04),i%2?glass:violet)
    triangle(point(a,.48,y+.059),point(b,.48,y+.059),point(b+.42,2.55,y+.055),i%2?blue:0x347cb0)
    sector(a,b,2.64,2.88,y-.12,y+.066,basalt[i%5])
  }
  rock(cx,y+.03,cz,.55,.061,.55,ice)
}

function shard(p,{box,beam,triangle}){
  const [w,n,e,s]=p.bounds_XZ,x=(w+e)/2,z=(n+s)/2,y=p.pad_Y
  box(x,y+.5,z,6,1.5,5,iron)
  for(const dir of sides){
    for(let j=0;j<5;j++){
      const h=1.47+.28*(j%2)
      box(w+.6+j*1.2,y+h/2,z+dir*2.17,1.16,h,.65,basalt[(j+2)%5])
      box(x+dir*2.65,y+.83,n+.5+j,.69,1.66,.93,basalt[j])
    }
    box(x,y+1.1,z+dir*2.48,5.83,.12,.038,fire)
  }
  function crystal(u,v,rx,rz,height,lean){
    const foot=(a,r,h)=>[u+rx*r*cos(a)+lean*h/height,y+h,v+rz*r*sin(a)]
    for(let i=0;i<7;i++){
      const a=i*tau/7,b=(i+1)*tau/7
      const shoulder=t=>foot(t,.67,height*(.77+.08*sin(2*t)))
      const A=foot(a,1,1),B=foot(b,1,1),C=shoulder(b),D=shoulder(a)
      triangle(A,B,C,[iron,glass,0x44435d,0x242537,0x404361,glass,0x232334][i])
      triangle(A,C,D,[0x302c42,0x41415b,0x5e6080,0x262439,0x505474,0x36344c,glass][i])
      triangle(D,C,foot(0,0,height),i%3?0x55546d:0x71688a)
      if(i%3===0) beam(A,D,.025,i===0?ice:0x887e9d)
    }
  }
  crystal(x,z,1.98,1.61,15,.48)
  crystal(x-1.83,z+.41,.88,.97,8.65,-.29)
  crystal(x+1.82,z-.58,.85,.88,6.58,.24)
  crystal(x+.47,z+1.43,1.06,.61,4.79,.52)
}

function shelf(p,{box,beam,triangle}){
  const [w,n,e,s]=p.bounds_XZ,y=p.pad_Y,x=(w+e)/2,z=(n+s)/2
  // The six-unit escarpment is entirely below the walkable cap.
  box(x,y-3.34,z,21.76,6.32,13.78,iron)
  for(let j=0;j<10;j++){
    const count=11+j%2, pitch=22/count
    for(let i=0;i<count;i++){
      const u=w+(i+.5)*pitch,v=n+.7+j*1.4
      box(u,y-.165,v,pitch-.017,.33,1.385,basalt[(i+3*j)%5])
      if((i+j)%4===0 && Math.abs(u-x)>2.85){
        triangle([u-.71,y+.008,v-.54],[u+.43,y+.008,v+.39],[u+.02,y+.008,v+.16],0x766267)
      }
    }
  }
  for(const dir of sides){
    for(let i=0;i<11;i++){
      const h=5.15+.16*(i%6)
      box(w+1+i*2,y-.21-h/2,z+dir*6.8,1.95,h,.4,basalt[i%5])
    }
    for(let i=0;i<7;i++) box(x+dir*10.8,y-3.1,n+1+i*2,.4,5.85,1.97,basalt[(i+3)%5])
  }
  for(const [a,b,c,d] of ledgeRails){
    const vertical=c-a<d-b, span=vertical?d-b:c-a, count=Math.ceil(span/2.8)
    const post=(i,h)=>[vertical?(a+c)/2:a+.3+(span-.6)*i/count,y+h,vertical?b+.3+(span-.6)*i/count:(b+d)/2]
    for(let i=0;i<=count;i++){
      box(...post(i,.54),.58,1.08,.58,basalt[i%5])
      box(...post(i,1.14),.6,.12,.6,0x80675e)
      if(!i) continue
      for(const h of [.49,.99]) beam(post(i-1,h),post(i,h),.082,iron)
    }
  }
}
