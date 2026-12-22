// Cold Barrow. Local +Z faces the surveyed south approach.
const sides=[-1,1],spruce=0x67402f,cord=0xd3ad78,iron=0x43434e
const snow=[0xd3e6f7,0xe8f2fa,0xc2d9ef,0xf5f9fc]
const leather=[0x286479,0x367d8a,0x316d7e,0x94593b]
const ice=[0x3072ae,0x4b9bca,0x76d4ef,0x216096,0x49b5df,0x96e2f5]
const ribs=[-3.64,0,3.64]
const outline=[[-.65,-1],[.58,-1],[1,-.62],[1,.53],[.55,1],[-.62,1],[-1,.58],[-1,-.54]]
const levels=[[-.25,1],[.62,1],[2.4,.84],[8.85,.69],[10.1,.52],[12,0]]
const screenHeight=i=>2.63+.21*((i*5)%4)

function iceHeight(u,v){
  // Each plane of the octagonal foot scales inward at the same stations
  // as the rendered shaft. The crown has a single sealed apex.
  let radius=0
  for(let i=0;i<outline.length;i++){
    const [a,b]=outline[i],[c,d]=outline[(i+1)%outline.length]
    radius=Math.max(radius,((d-b)*u/3.5+(a-c)*v/3)/(a*d-b*c))
  }
  if(radius>1+1e-9)return -Infinity
  for(let i=2;i<levels.length;i++){
    const [low,r]=levels[i-1],[high,s]=levels[i]
    if(radius>=s)return low+(high-low)*(r-radius)/(r-s)
  }
  return -Infinity
}

export function siteTop(p,x,z){
  const [w,n,e,b]=p.bounds_XZ
  if(x<w||x>e||z<n||z>b)return -Infinity
  const u=x-(w+e)/2,v=z-(n+b)/2,a=Math.abs(u),h=p.pad_Y
  if(p.kind==='solid')return h+iceHeight(u,v)
  if(p.kind==='shed'){
    if(Math.abs(a-4.64)<=.32&&ribs.some(k=>Math.abs(v-k)<=.32))return h+3.43
    if(Math.abs(a-4.64)<=.24&&Math.abs(Math.abs(v)-2.92)<=.42)return h+2.18
    return -Infinity
  }
  if(Math.abs(v)>=10.5){
    const gap=(v>0?p.face_cut_width:p.clear_width)/2
    if(a<=gap)return -Infinity
    if(a<=gap+.44)return p.top_Y
    return h+1.64
  }
  if(a<15.5)return -Infinity
  const station=v+10.5,i=Math.min(6,Math.floor(station/3))
  const t=station-3*i
  if(t<=.28||t>=2.72)return h+3.85
  return h+screenHeight(i)
}

export function buildSites(d,kit){
  for(const p of d.survey.construction.structures){
    const [w,n,e,b]=p.bounds_XZ,x=(w+e)/2,z=(n+b)/2
    const at=([u,h,v])=>[x+u,p.pad_Y+h,z+v]
    const box=(u,h,v,...a)=>kit.box(...at([u,h,v]),...a)
    const beam=(a,b,...args)=>kit.beam(at(a),at(b),...args)
    const rock=(u,h,v,...a)=>kit.rock(...at([u,h,v]),...a)
    const tri=(a,b,c,color)=>kit.triangle(at(a),at(b),at(c),color)
    if(p.kind==='yard')windbreak(p,box,beam,tri)
    if(p.kind==='solid')pillar(tri)
    if(p.kind==='shed')shelter(box,beam,rock,tri)
  }
}

function windbreak(p,box,beam,tri){
  for(const s of sides){
    // Alternate the inner and outer attachment lines inside the 0.5 u strip.
    for(let i=0;i<7;i++){
      const z=-10.5+i*3,h=screenHeight(i),x=s*(i%2?15.62:15.88)
      const a=[x,h,z+.14],b=[x,h,z+2.86],middle=[x-s*.085,.2,z+1.5]
      for(const v of [z+.14,z+2.86]){
        box(s*15.75,1.6,v,.28,4.2,.28,spruce)
        box(s*15.75,3.775,v,.34,.15,.28,snow[i%4])
        for(const y of [.49,h-.1])box(s*15.75,y,v,.32,.14,.28,cord)
      }
      beam(a,b,.082,spruce)
      tri(a,b,middle,leather[i%4])
      tri(a,middle,[x,.2,z+.14],leather[(i+1)%4])
      tri(b,[x,.2,z+2.86],middle,leather[(i+1)%4])
      for(const k of sides){
        const start=[x,h-.52,z+1.5+k*.78],end=[x,h-1.4,z+1.5]
        beam(start,end,.04,cord)
        beam([x,h-1.06,z+1.5+k*.54],[x,h-1.7,z+1.5],.035,cord)
      }
      box(s*15.75,.08,z+1.5,.48,.44,2.72,iron)
    }
    for(const end of sides){
      const gap=(end>0?p.face_cut_width:p.clear_width)/2,z=end*10.75
      const x=s*(gap+.22),span=16-gap-.44
      box(x,2.16,z,.44,5.32,.44,spruce)
      box(x,4.91,z,.44,.18,.46,snow[1])
      for(const y of [.46,2.61,4.54])box(x,y,z,.44,.19,.48,iron)
      // Amber light behind iron bands makes both gates legible against snow.
      box(x,3.32,z,.44,.68,.47,0xffb451)
      for(const y of [3,3.64])box(x,y,z,.44,.1,.5,iron)
      const count=Math.ceil(span/1.28)
      for(let j=0;j<3;j++){
        const cols=count+j%2,step=span/cols
        for(let i=0;i<cols;i++){
          const u=s*(gap+.44+(i+.5)*step)
          box(u,.25+j*.5,z,step,.5,.5,[0x606379,0x787c8a,0x52596b][(i+j)%3])
          if(j===2)box(u,1.57,z,step-.012,.14,.5,snow[i%4])
        }
      }
      box(s*(16-span/2),-.25,z,span,.5,.5,iron)
    }
  }
}

function pillar(tri){
  const point=(j,i)=>{
    const [x,z]=outline[i%outline.length],[y,r]=levels[j]
    return [x*3.5*r,y,z*3*r]
  }
  for(let i=0;i<outline.length;i++){
    tri([0,-.25,0],point(0,i),point(0,i+1),ice[0])
    for(let j=1;j<levels.length;j++){
      const a=point(j-1,i),b=point(j-1,i+1),c=point(j,i+1),d=point(j,i)
      const tint=j===5?snow[i%4]:ice[(i+j)%6]
      tri(a,b,c,tint)
      if(j<5)tri(a,c,d,ice[(i+2*j+1)%6])
      if(j===3){
        // Narrow mineral seams split the long facets into splinters.
        const line=(t,q)=>a.map((v,k)=>{
          const f=v+(b[k]-v)*q,g=d[k]+(c[k]-d[k])*q
          return (f+(g-f)*t)*(k===1?1:1.002)
        })
        tri(line(.08,.18),line(.89,.66),line(.48,.48),0x99ebfc)
        tri(line(.52,.43),line(.74,.27),line(.48,.48),0xb9f1ff)
      }
    }
  }
}

function shelter(box,beam,rock,tri){
  function quad(a,b,c,d,color){
    tri(a,b,c,color)
    tri(a,c,d,color)
  }
  for(const s of sides){
    const x=s*4.64
    box(x,3.2,0,.3,.32,8,spruce)
    for(const v of ribs){
      box(x,.06,v,.64,.92,.64,0x565768)
      box(x,1.9,v,.3,3.06,.3,spruce)
      for(const y of [.63,2.93])box(x,y,v,.36,.14,.36,iron)
      beam([x,2.27,v],[s*3.42,3.72,v],.12,spruce)
      beam([0,4.67,v],[x,3.34,v],.12,spruce)
      if(v){
        const end=Math.sign(v)
        beam([x,2.1,v],[x,2.1,end*2.55],.076,spruce)
        for(let j=0;j<4;j++){
          const z=end*(2.62+j*.2)
          box(x,1.31,z,.34,1.53,.2,leather[j%2?3:1])
          rock(x,2.04,z,.23,.14,.11,cord)
        }
        box(x,1.47,end*2.92,.38,.11,.84,cord)
      }
    }
    for(let i=0;i<16;i++){
      const a=i*.5-4,b=a+.5
      for(const drop of [0,.2]){
        quad([0,5-drop,a],[s*5,3.55-drop,a],[s*5,3.55-drop,b],[0,5-drop,b],
          drop?spruce:snow[i%4])
      }
      quad([s*5,3.55,a],[s*5,3.35,a],[s*5,3.35,b],[s*5,3.55,b],snow[(i+1)%4])
      if(i%3===1)tri([s*5,3.36,a],[s*5,3.36,b],[s*5,3.04,a+.11],ice[5])
    }
    for(const v of [-4,4]){
      quad([0,5,v],[s*5,3.55,v],[s*5,3.35,v],[0,4.8,v],snow[0])
      beam([0,4.62,v*.95],[s*4.65,3.27,v*.95],.11,cord)
    }
  }
  box(0,4.63,0,.26,.32,8,spruce)
}
