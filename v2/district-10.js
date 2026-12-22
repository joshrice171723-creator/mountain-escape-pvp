// Red Stair, Crag Pass. World coordinates. The north wall is at minimum Z.
export const stairs=Object.freeze({
  xMin:132.5,xMax:135.7,zNorth:-502.5,zSouth:-496.14,
  startLane:'west',startDirection:'north',flights:6,padY:5.9,deckY:20.7
})

const ashlar=[0xa57a61,0xb38c70,0xb98261,0x9f7b6b,0xc59871,0xb48065]
const elm=[0x835034,0x98613e,0x79472e,0x995932]
const shade=0x62463e, cream=0xe1b78a, dark=0x4b2c26, iron=0x373337
const brass=0xe4a848, crimson=0xa72b21, rust=0x833524
const sides=[-1,1]
const booth=[183.6,-496,187,-493.8]

export function siteTop(p,x,z){
  const [w,n,e,s]=p.bounds_XZ
  if(x<w||x>e||z<n||z>s) return -Infinity
  if(p.kind==='solid') return p.top_Y
  if(p.kind==='yard' && x>=booth[0] && x<=booth[2] && z>=booth[1] && z<=booth[3])
    return p.pad_Y+3.6
  const t=p.thickness
  if(z>=s-t) return Math.abs(x-p.opening_XZ[0])<p.face_cut_width/2 ? -Infinity : p.top_Y
  if(z<=n+t) return p.exit_XZ && Math.abs(x-p.exit_XZ[0])<p.clear_width/2 ? -Infinity : p.top_Y
  return x<=w+t||x>=e-t?p.top_Y:-Infinity
}

export function buildSites(d,kit){
  const {structures,defense}=d.survey.construction
  fort(structures[0],kit)
  watch(structures[1],kit)
  caravan(structures[2],kit)
  const [x,z]=defense.banner_XZ
  kit.flag(x,structures[0].pad_Y,z,7.2,crimson)
}

// Stretchers alternate with half blocks at each end. The recessed mortar
// core seals vertical joints without extending beyond the surveyed wall.
function masonry(box,vertical,axis,a,b,low,high,t){
  const block=(u,y,w,h,depth,c)=>vertical?box(axis,y,u,depth,h,w,c):box(u,y,axis,w,h,depth,c)
  const len=b-a, rows=Math.ceil((high-low)/.71), dy=(high-low)/rows
  block((a+b)/2,(low+high)/2,len,high-low,t*.76,shade)
  for(let j=0;j<rows;j++){
    const n=Math.ceil(len/1.96), size=len/n
    for(let i=0;i<n+j%2;i++){
      const left=Math.max(a,a+(i-.5*(j%2))*size), right=Math.min(b,a+(i+1-.5*(j%2))*size)
      block((left+right)/2,low+dy*(j+.5),right-left-.028,dy-.023,t-(i%3)*.022,ashlar[(i*5+j*3+Math.floor(j/2))%6])
    }
  }
}

function fort(p,{box,beam,triangle}){
  const [w,n,e,s]=p.bounds_XZ,y=p.pad_Y,t=p.thickness,top=p.top_Y
  function curtain(a,b,axis,vertical){
    masonry(box,vertical,axis,a,b,y-.5,top-1.08,t)
    const block=(u,h,len,dy,depth,c)=>vertical?box(axis,h,u,depth,dy,len,c):box(u,h,axis,len,dy,depth,c)
    block((a+b)/2,top-1.13,b-a,.25,t,cream)
    block((a+b)/2,y+1.23,b-a,.18,t,shade)
    const count=Math.ceil((b-a)/2.4),pitch=(b-a)/count
    for(let i=0;i<=count;i++){
      const size=i===0||i===count ? .76 : 1.29
      const u=i===0?a+size/2:i===count?b-size/2:a+i*pitch
      block(u,top-.61,size-.04,.87,.69,ashlar[i%6])
      block(u,top-.105,size,.21,.8,cream)
      if(i%3===0) for(let j=0;j<8;j++)
        block(u,y+.5+j*.94,.65,.92,.8,j%2?ashlar[4]:ashlar[0])
    }
  }
  for(const x of [w+t/2,e-t/2]) curtain(n+t,s-t,x,true)
  for(const [x,z] of [p.opening_XZ,p.exit_XZ]){
    const sign=z===s?1:-1,axis=z-sign*t/2,half=(sign===1?p.face_cut_width:p.clear_width)/2
    curtain(w,x-half,axis,false)
    curtain(x+half,e,axis,false)
    for(const side of sides){
      const pier=x+side*(half+1.04)
      for(let j=0;j<10;j++) box(pier,y+.45+j*.9,axis,2.08,.89,.8,j%3?ashlar[4]:cream)
      const front=z-sign*.014
      box(pier,y+5.25,front,1.49,4.35,.025,crimson)
      const point=(dx,h)=>[pier+dx,y+h,front+sign*.013]
      triangle(point(-.74,3.08),point(.74,3.08),point(0,2.28),crimson)
      // The brass sun on each banner repeats the stamped caravan seals.
      for(let k=0;k<8;k++){
        const a=k*Math.PI/4,b=a+Math.PI/8
        triangle(point(0,5.36),point(.67*Math.cos(a),5.36+1.12*Math.sin(a)),
          point(.29*Math.cos(b),5.36+.5*Math.sin(b)),brass)
      }
      box(pier,y+7.47,axis,1.88,.13,.8,iron)
    }
  }
  // The market window faces the inside of the court, east of the entry pier.
  const [a,b,c,f]=booth, x=(a+c)/2,z=(b+f)/2
  box(x,y+.5,z,c-a,1.25,f-b,dark)
  for(let j=0;j<8;j++) box(a+.218+j*.423,y+.58,b+.06,.398,1.1,.12,elm[j%4])
  for(const u of [a+.11,c-.11]){
    box(u,y+1.39,z,.22,3.04,f-b,elm[0])
    box(u,y+1.72,b+.15,.21,3.04,.29,dark)
  }
  box(x,y+1.19,b+.19,3.4,.15,.38,cream)
  for(let j=0;j<7;j++) box(x+(j-3)*.37,y+1.96,b+.15,.047,1.55,.047,iron)
  for(let j=0;j<6;j++) box(x,y+2.96+j*.103,b+.19+j*.364,3.4,.25,.38,j%2?rust:crimson)
  for(const side of sides) beam([x+side*1.53,y+2,b+.17],[x+side*.88,y+2.86,b+.17],.095,dark)
  box(x,y+2.68,b+.06,1.45,.42,.1,dark)
  for(let k=-1;k<=1;k++) box(x+k*.28,y+2.68,b+.012,.105,.27,.023,brass)
}

function watch(p,kit){
  const {box,beam}=kit
  const [w,n,e,s]=p.bounds_XZ, y=p.pad_Y, top=p.top_Y
  const gate=p.opening_XZ[0]-p.clear_width/2
  function face(a,b,axis,vertical,header=false){
    masonry(box,vertical,axis,a,b,header?y+p.clear_height:y-.8,y+9.2,.5)
    const point=(u,h)=>vertical?[axis,h,u]:[u,h,axis]
    const cross=(h,dy,depth,c)=>box(...point((a+b)/2,h),vertical?depth:b-a,dy,vertical?b-a:depth,c)
    cross(y+9.22,.34,.5,cream)
    cross(top-1.47,.48,.5,dark)
    cross(top-.11,.22,.48,elm[1])
    cross(top-.73,.14,.34,elm[2])
    const bays=Math.ceil((b-a)/2.8), pitch=(b-a-.4)/bays
    for(let i=0;i<=bays;i++){
      const u=a+.2+i*pitch
      box(...point(u,(y+9.2+top)/2),.38,top-y-9.2,.38,dark)
      for(const h of [y+9.65,top-1.47,top-.27]) box(...point(u,h),.46,.2,.46,iron)
      if(i) for(const side of sides)
        beam(point(u-pitch,top-3.96+side*2.18),point(u,top-3.96-side*2.18),.122,elm[1])
    }
  }
  face(w,e,n+.25,false)
  face(w,gate,s-.25,false)
  face(gate,e-.5,s-.25,false,true)
  face(e-.5,e,s-.25,false)
  for(const x of [w+.25,e-.25]) face(n+.5,s-.5,x,true)
  // Rope drum, toothed ratchet and spindle sit in the eastern timber bay.
  const x=e-.25,z=n+4.87,h=y+11.61
  beam([x-.23,h,z],[x+.23,h,z],.73,dark)
  for(let i=0;i<12;i++){
    const at=(r,a)=>[x+.172,h+r*Math.sin(a),z+r*Math.cos(a)]
    const a=i*Math.PI/6
    beam(at(.27,a),at(1.24,a),.071,elm[1])
    beam(at(1.1,a),at(1.1,a+Math.PI/6),.077,brass)
  }
  beam([x-.23,h,z],[x+.24,h,z],.26,iron)
  for(const side of sides) beam([x+.11,h,z+side*.72],[x+.11,y+9.31,z+side*.72],.056,cream)
  flights(kit,e-.5,s-.5)
}

function flights({box,beam},east,south){
  const {xMin:w,xMax:e,zNorth:n,zSouth:s,padY,deckY,flights}=stairs
  const mid=w+1.6, head=n+1.5, foot=s-1.5, rise=(deckY-padY)/flights
  function floor(a,b,u,v,y){
    const count=Math.ceil((v-u)/.38), pitch=(v-u)/count
    for(let i=0;i<count;i++) box((a+b)/2,y-.125,u+(i+.5)*pitch,b-a,.25,pitch-.006,elm[i%4])
  }
  function guard(x,z,h,u,v,y){
    for(const [a,b,c] of [[x,z,h],[u,v,y]]) box(a,c+.6,b,.11,1.2,.11,dark)
    for(const dy of [.53,1.13]) beam([x,h+dy,z],[u,y+dy,v],.062,dy>1?elm[1]:iron)
  }
  floor(e,east,n,south,deckY)
  floor(w,e,s,south,deckY)
  floor(w,e,foot,s,padY)
  for(let i=0;i<flights;i++){
    const north=i%2===0, x=north?w+.75:e-.75, z=north?foot:head, end=north?head:foot
    const low=padY+i*rise, high=low+rise
    for(let j=0;j<12;j++){
      const h=low+(j+1)*rise/13
      box(x,h-.1,z+(end-z)*(j+.5)/12,1.5,.2,.28,elm[(i+j)%4])
    }
    for(const dir of sides) beam([x+.65*dir,low-.14,z],[x+.65*dir,high-.14,end],.1,dark)
    guard(mid,z,low,mid,end,high)
    if(!north) guard(e-.05,z,low,e-.05,end,high)
    const a=north?n:foot,b=north?head:s
    floor(w,e,a,b,high)
    if(i<flights-1){
      guard(e-.05,a,high,e-.05,b,high)
      if(!north) guard(w,s-.06,high,e-.05,s-.06,high)
    }
  }
  guard(e,n,deckY,e,foot,deckY)
  guard(w,foot,deckY,mid,foot,deckY)
}

function caravan(p,{box,beam,triangle}){
  const [w,n,e,s]=p.bounds_XZ,x=(w+e)/2,z=(n+s)/2,y=p.pad_Y
  box(x,y+.44,z,e-w,1.38,3.86,dark)
  box(x,y+1.66,z,13.96,1.16,4.12,elm[0])
  box(x,y+.2,z,13.6,.31,.22,iron)
  for(const side of sides){
    const face=z+side*2.09
    for(let i=0;i<4;i++) box(x,y+1.18+i*.27,face,14,.253,.15,elm[i])
    for(let i=0;i<=7;i++){
      box(w+.12+i*1.965,y+1.69,face+side*.095,.16,1.23,.08,iron)
      box(w+.12+i*1.965,y+2,face+side*.14,.085,.085,.025,brass)
    }
  }
  for(const a of [x-4.82,x+4.82]){
    beam([a,y+1,z-2.46],[a,y+1,z+2.46],.16,iron)
    for(const side of sides){
      const b=z+side*2.35
      const point=t=>[a+.91*Math.cos(t),y+1+.91*Math.sin(t),b]
      for(let k=0;k<16;k++){
        const t=k*Math.PI/8
        beam(point(t),point(t+Math.PI/8),.09,iron)
        if(k%2===0) beam([a,y+1,b],point(t),.067,elm[1])
      }
      beam([a,y+1,b-.14],[a,y+1,b+.14],.24,brass)
    }
  }
  // Ochre canvas with bound seams over arched elm hoops, sealed at both ends.
  const point=(u,j)=>[u,y+2.16+1.78*Math.sin(j*Math.PI/12),z+2.18*Math.cos(j*Math.PI/12)]
  for(let j=0;j<12;j++){
    for(let i=0;i<7;i++){
      const a=w+i*2,b=a+2
      const color=[0xcc8937,0xe2ad51,0xe9bb65,0xd39b47][(i+Math.floor(j/3))%4]
      triangle(point(a,j),point(b,j),point(b,j+1),color)
      triangle(point(a,j),point(b,j+1),point(a,j+1),color)
    }
    for(let i=0;i<=7;i++){
      const u=w+.06+i*13.88/7
      beam(point(u,j),point(u,j+1),.059,i%3===0?crimson:cream)
    }
    for(const u of [w,e]) triangle([u,y+2.15,z],point(u,j),point(u,j+1),0xb96b32)
  }
  for(const side of sides){
    const u=x+6.91*side
    for(let j=-3;j<=3;j++) box(u,y+2.61,z+j*.35,.16,1.1,.33,elm[(j+3)%4])
    box(u,y+3.05,z,.18,.14,2.72,dark)
    box(u,y+2.22,z,.18,.14,2.72,dark)
  }
}

