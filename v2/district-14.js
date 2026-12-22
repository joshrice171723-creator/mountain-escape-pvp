// Sunwall arsenal. X increases east, so the incoming gate cuts the west wall.
const brick=[0xa76b4c,0xa2765d,0x8e5943,0xb48563,0x975c3f,0xb3744c]
const iron=0x39333a,steel=0x655254,bronze=0xba6934,gold=0xf1b451
const oak=0x825032,bark=0x4e3024,clay=0x883624,coal=0x332930
const sides=[-1,1]

export function siteTop(p,x,z){
  const [w,n,e,s]=p.bounds_XZ
  if(x<w||x>e||z<n||z>s) return -Infinity
  if(p.kind==='solid') return p.top_Y
  if(z<=n+p.thickness||z>=s-p.thickness) return p.top_Y
  if(x<=w+p.thickness){
    const flare=.62*(x-w)/p.thickness
    return Math.abs(z-p.opening_XZ[1])<p.face_cut_width/2+flare ? -Infinity : p.top_Y
  }
  if(x>=e-p.thickness && Math.abs(z-p.exit_XZ[1])>=p.clear_width/2) return p.top_Y
  return -Infinity
}

export function buildSites(d,kit){
  const {structures,defense}=d.survey.construction
  curtain(structures[0],kit)
  foundry(structures[1],kit)
  supply(structures[2],kit)
  const [x,z]=defense.banner_XZ
  kit.flag(x,structures[0].pad_Y,z,7,0xc6341a)
}

function curtain(p,{box,beam,triangle,rock}){
  const [w,n,e,s]=p.bounds_XZ, t=p.thickness,y=p.pad_Y, top=p.top_Y
  function wall(x,z,alongZ,a,b,rack=false){
    const block=(u,h,l,dy,depth,c,offset=0)=>alongZ?
      box(x+offset,h,u,depth,dy,l,c):box(u,h,z+offset,l,dy,depth,c)
    const span=b-a, mid=(a+b)/2
    block(mid,y+2.83,span,6.66,.49,0x684137)
    const count=Math.ceil(span/2.24)
    for(let j=0;j<9;j++){
      const k=count+j%2, step=span/k
      for(let i=0;i<k;i++)
        block(a+step*(i+.5),y-.125+j*.733,step-.033,.709,rack ? .53 : .655,brick[(i*5+j*2)%6])
    }
    for(const h of [.63,4.98,6.12]) block(mid,y+h,span,.19,.78,h===4.98?steel:brick[3])
    const bays=Math.ceil(span/4.4),pitch=(span-.8)/bays
    for(let i=0;i<=bays;i++){
      const u=a+.4+i*pitch
      block(u,y+3.08,.77,7.16,.8,iron)
      for(const h of [.48,2.12,4.71,6.44]) block(u,y+h,.8,.2,.8,bronze)
      block(u,top-.175,.8,.35,.8,brick[3])
      if(i===bays) continue
      block(u+pitch/2,top-.51,pitch-.82,.9,.6,brick[(i+2)%6])
      block(u+pitch/2,top-.09,pitch-.82,.18,.73,steel)
      if(!rack) continue
      // The wall recess houses paired weapon rails and hammered spearheads.
      for(const h of [1.23,3.44]) block(u+pitch/2,y+h,pitch-.82,.17,.11,bark,.337)
      for(let j=1;j<=5;j++){
        const a=u+.42+j*(pitch-.84)/6
        beam([a,y+.74,z+.318],[a,y+4,z+.318],.041,oak)
        triangle([a-.16,y+3.92,z+.337],[a+.16,y+3.92,z+.337],[a,y+4.65,z+.337],0xc3b69d)
        block(a,y+3.83,.16,.16,.1,bronze,.322)
      }
    }
  }
  wall(0,n+.4,false,w,e,true)
  wall(0,s-.4,false,w,e)
  for(const [gx,gz] of [p.opening_XZ,p.exit_XZ]){
    const west=gx===w, half=(west?p.face_cut_width:p.clear_width)/2
    const axis=gx+(west ? .4 : -.4)
    for(const dir of sides){
      const end=gz+dir*(half+(west ? .62 : 0))
      wall(axis,0,true,dir<0?n+t:end,dir<0?end:s-t)
      if(!west) continue
      // The iron cheek plate opens into the court, leaving the outer cut exact.
      const a=[w,y-.5,gz+dir*half], b=[w+.8,y-.5,end]
      const A=[w,top,a[2]],B=[w+.8,top,end]
      triangle(a,b,B,iron);triangle(a,B,A,steel)
      for(let j=0;j<8;j++){
        const h=y+.24+j*.89
        beam([w+.06,h,a[2]+dir*.14],[w+.74,h,end+dir*.05],.057,bronze)
        rock(w+.066,h,a[2]+dir*.15,.056,.071,.071,gold)
      }
      const u=end+dir*1.4
      box(w+.164,y+3.43,u,.314,6.78,2.74,iron)
      for(const h of [.32,1.19,5.88,6.52]) box(w+.039,y+h,u,.076,.17,2.7,bronze)
      box(w+.039,y+3.52,u,.059,4.29,1.81,0xa13422)
      for(let i=0;i<12;i++){
        const mark=(r,a)=>[w+.004,y+3.76+r*Math.sin(a),u+r*Math.cos(a)]
        const a=i*Math.PI/6
        triangle(mark(.24,a-.23),mark(.85,a),mark(.24,a+.23),gold)
      }
      rock(w+.035,y+3.76,u,.035,.32,.32,gold)
    }
  }
}

function foundry(p,{box,beam,triangle,rock}){
  const [w,n,e,s]=p.bounds_XZ,x=(w+e)/2,z=(n+s)/2,y=p.pad_Y
  box(x,y+2.04,z,11.46,4.58,9.45,coal)
  for(let j=0;j<7;j++){
    const count=7+j%2, pitch=12/count
    for(const sign of sides){
      for(let i=0;i<count;i++) box(w+pitch*(i+.5),y+.08+j*.635,z+sign*4.63,pitch-.032,.61,.45,brick[(i+j*3)%6])
      for(let i=0;i<6;i++) box(x+sign*5.8,y+.08+j*.635,z-3.75+i*1.5,.4,.61,1.47,brick[(i*5+j)%6])
    }
  }
  // Iron barrel roof, strapped at the ends and at two intermediate ribs.
  const rim=(u,i,r)=>[u,y+4.18+r*.72*Math.sin(i*Math.PI/14),z+r*Math.cos(i*Math.PI/14)]
  for(let j=0;j<14;j++){
    const a=rim(w+.16,j,4.5),b=rim(e-.16,j,4.5),c=rim(e-.16,j+1,4.5),d=rim(w+.16,j+1,4.5)
    triangle(a,b,c,j%2?steel:iron);triangle(a,c,d,j%2?steel:iron)
    for(const u of [w+.16,e-.16]) triangle([u,y+4.15,z],rim(u,j,4.5),rim(u,j+1,4.5),coal)
    for(const u of [w+.18,x-2,x+2,e-.18]) beam(rim(u,j,4.57),rim(u,j+1,4.57),.119,bronze)
  }
  for(const dir of sides){
    const u=x+dir*3.68
    for(const side of sides) box(u,y+2.12,z+side*4.81,.46,4.73,.36,iron)
    // Keyed vertical stacks with dark flue mouths.
    beam([u,y+6.47,z],[u,y+9.86,z],.85,iron)
    for(const h of [7.69,8.86,9.7]) beam([u,y+h,z],[u,y+h+.16,z],.99,bronze)
    beam([u,y+9.86,z],[u,p.top_Y-.018,z],.97,steel)
    beam([u,y+9.95,z],[u,p.top_Y,z],.77,coal)
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4
      rock(u+.89*Math.cos(a),y+9.79,z+.89*Math.sin(a),.08,.076,.08,gold)
    }
  }
  // Sealed tap and radial clinker bars. The bright seam has no opening.
  const tap=(a,r,off)=>[x+Math.cos(a)*r,y+2.25+Math.sin(a)*r,s-off]
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,b=a+Math.PI/8
    triangle(tap(a,0,.095),tap(a,1.76,.095),tap(b,1.76,.095),i%2?0xe4531e:0xff8122)
    beam(tap(a,1.85,.12),tap(b,1.85,.12),.113,iron)
    beam(tap(a,.39,.056),tap(a,1.75,.056),.054,iron)
    rock(...tap(a,1.84,.052),.075,.075,.046,gold)
  }
  beam(tap(0,0,.21),tap(0,0,.006),.47,coal)
}

function supply(p,{box,beam}){
  const [w,n,e,s]=p.bounds_XZ, x=(w+e)/2,z=(n+s)/2,y=p.pad_Y
  box(x,y+.48,z,7.9,1.46,2.94,bark)
  for(const side of sides){
    const u=x+side*2.52
    beam([u,y+.82,z-1.97],[u,y+.82,z+1.97],.134,iron)
    for(const dir of sides){
      const rim=a=>[u+.735*Math.cos(a),y+.82+.735*Math.sin(a),z+dir*1.86]
      for(let j=0;j<14;j++){
        const a=j*Math.PI/7
        beam(rim(a),rim(a+Math.PI/7),.085,iron)
        if(j%2===0) beam([u,y+.82,z+dir*1.86],rim(a),.064,oak)
      }
      beam([u,y+.82,z+dir*1.72],[u,y+.82,z+dir*1.99],.18,bronze)
    }
    const face=z+side*1.55
    for(let j=0;j<3;j++) box(x,y+1.31+j*.265,face,8,.25,.19,j%2?oak:brick[2])
    box(x,y+2.9,face,8,.2,.2,oak)
    for(let j=0;j<=4;j++) box(w+.13+j*1.935,y+2.01,face+side*.07,.19,1.97,.16,iron)
    box(x+side*3.9,y+2,z,.2,1.97,2.96,oak)
  }
  for(let j=0;j<4;j++){
    const u=w+1.17+1.89*j,h=1.48-.19*(j%2)
    box(u,y+1.2+h/2,z,1.81,h,2.86,j%2?brick[3]:oak)
    for(const dir of sides){
      const b=u+dir*.59
      box(b,y+1.24+h,z,.14,.09,2.96,iron)
      for(const sign of sides) box(b,y+1.2+h/2,z+sign*1.44,.14,h,.06,iron)
    }
  }
}

