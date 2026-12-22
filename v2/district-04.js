// Copper Rise, Ember Hill. World coordinates, with north toward negative Z.
export const stairs = Object.freeze({
  xMin:112.9, xMax:116.1, zNorth:-160.1, zSouth:-153.74,
  startLane:'west', startDirection:'north', flights:5, padY:6.3, deckY:19.1
})

const iron=0x393639, steel=0x605752, copper=0xb76532, brass=0xeda44e
const bark=0x513325, timber=0x805035, oak=0xa46b42, cut=0xc89058
const woods=[timber,0x684331,0x74432a,0x935d38,0x5a392a,0x875137]
const signs=[-1,1]

export function buildSites(d,kit){
  const {structures,defense}=d.survey.construction
  stockade(structures[0],kit)
  tower(structures[1],kit)
  wagon(structures[2],kit)
  const [x,z]=defense.banner_XZ
  kit.flag(x,structures[0].pad_Y,z,6,0xd94b18)
}

function stockade(s,{box,beam}){
  const [w,n,e,south]=s.bounds_XZ, y=s.pad_Y
  // Each face has its own local horizontal and outward axes.
  function run(x,z,length,dx,dz){
    const p=(u,h,v=0)=>[x+u*dx+v*dz,y+h,z+u*dz-v*dx]
    const block=(u,h,v,a,b,c,color)=>box(...p(u,h,v),dx?a:c,b,dx?c:a,color)
    const count=Math.ceil(length/.48), pitch=length/count
    for(let i=0;i<count;i++){
      const u=(i+.5)*pitch, last=i===0||i===count-1
      const split=Math.abs(i%23-9)
      const h=last?6:5.25+.49*Math.sin(i*17.23+x)-Math.max(0,3-split)*.64
      const wood=woods[(i*5+count)%woods.length]
      const point=split<2 && !last ? .16 : .63
      block(u,(h-point-.5)/2,0,pitch-.006,h-point+.5,.36,wood)
      // Three facets of exposed sapwood narrow to a split tip.
      for(let t=0;t<3;t++){
        const size=1-t*.35
        block(u+(1-size)*.066,h-point*(5-2*t)/6,0,pitch*.88*size,point/3,.34*size,t===0?oak:cut)
      }
      if(last||i%7===0){
        for(const a of [.53,2.85]) block(u,a,0,pitch,.18,.5,iron)
        block(u,2.85,.236,.105,.105,.028,brass)
      }
    }
    const panels=Math.ceil(length/4.7)
    for(let i=0;i<panels;i++){
      const a=i*length/panels,b=(i+1)*length/panels
      beam(p(a,i%2?2.76:.7,-.16),p(b,i%2?.7:2.76,-.16),.086,bark)
    }
    for(const h of [.68,2.7]) block(length/2,h,-.198,length,.18,.104,bark)
    // Copper fasteners and forked pennants lie within the half-unit wall.
    for(let u=2;u<length-1;u+=12){
      block(u,4.45,.204,1.75,.095,.09,iron)
      block(u,3.32,.195,1.32,2.19,.041,0xad3416)
      for(const side of signs){
        block(u+side*.48,2.01,.195,.36,.48,.041,0xad3416)
        beam(p(u+side*.44,3.88,.23),p(u,2.85,.23),.038,brass)
        block(u+side*.53,4.36,.215,.085,.31,.065,copper)
      }
    }
  }
  for(const [z,x0,x1,gap] of [[n,w,e,s.clear_width],[south,e,w,s.face_cut_width]]){
    const dir=Math.sign(x1-x0), half=(e-w-gap)/2
    for(const start of [x0,x1-dir*half]) run(start,z+(z===n?.25:-.25),half,dir,0)
  }
  run(w+.25,south-.5,south-n-1,0,-1)
  run(e-.25,n+.5,south-n-1,0,1)
}

function tower(s,{box,beam,rock}){
  const [w,n,e,south]=s.bounds_XZ, base=s.pad_Y, top=s.top_Y
  const {deckY:deck,xMin,xMax,zNorth,zSouth,flights}=stairs
  const near=zSouth-1.5, far=zNorth+1.5, rise=(deck-base)/flights
  const center=(xMin+xMax)/2
  // Larch bents with iron shoes, cross-bracing and an open southern door.
  function frame(x,z,len,dx,dz){
    const p=(u,h)=>[x+u*dx,h,z+u*dz]
    const bays=Math.ceil(len/4.5)
    for(let j=0;j<=bays;j++){
      const u=.2+(len-.4)*j/bays
      box(...p(u,(base-.8+top)/2),.35,top-base+.8,.35,timber)
      for(const h of [base+.18,base+4.16,base+8.35,deck-.33,top-.12])
        box(...p(u,h),.4,.23,.4,iron)
    }
    for(let i=0;i<3;i++){
      const lo=base+i*rise*5/3, hi=lo+rise*5/3
      box(...p(len/2,hi-.14),dx?len:.29,.28,dx?.29:len,bark)
      for(let j=0;j<bays;j++){
        const a=.2+j*(len-.4)/bays,b=a+(len-.4)/bays
        beam(p(a,lo),p(b,hi-.2),.13,oak)
        beam(p(b,lo),p(a,hi-.2),.105,timber)
      }
    }
    for(const h of [deck+.44,top-.08]) box(...p(len/2,h),dx?len:.16,.16,dx?.16:len,oak)
  }
  frame(w,n+.2,9,1,0)
  frame(w+.2,n+.4,8.2,0,1)
  frame(e-.2,n+.4,8.2,0,1)
  const door=s.opening_XZ[0]-s.clear_width/2
  frame(w,south-.2,door-w,1,0)
  box(e-.2,(top+base-.8)/2,south-.2,.4,top-base+.8,.4,timber)
  for(const h of [base+4.18,base+8.5,deck-.2,deck+.45,top-.15])
    box((door+e)/2,h,south-.2,e-door,.3,.32,h>deck?oak:bark)
  for(const side of signs) beam([door,base+6.35+side*2,south-.2],[e-.2,base+6.35-side*2,south-.2],.115,oak)

  function floor(left,right,a,b,h){
    const count=Math.ceil((b-a)/.36),step=(b-a)/count
    for(let j=0;j<count;j++)
      box((left+right)/2,h-.125,a+(j+.5)*step,right-left,.25,step-.006,j%3?oak:timber)
  }
  floor(xMax,e-.4,zNorth,south-.4,deck)
  floor(xMin,xMax,zNorth,far,deck)
  floor(xMin,xMax,zSouth,south-.4,deck)
  function rail(x,z,endX,endZ,y,endY){
    for(const h of [.5,1.14]) beam([x,y+h,z],[endX,endY+h,endZ],.057,h>1?oak:iron)
    for(const k of [0,.5,1]) box(x+(endX-x)*k,y+(endY-y)*k+.59,z+(endZ-z)*k,.097,1.18,.097,iron)
  }
  for(let i=0;i<flights;i++){
    const north=i%2===0, x=center+(north?-.85:.85), z=north?near:far
    const dir=north?-1:1, h=base+i*rise
    for(let j=0;j<12;j++){
      const t=h+rise*(j+1)/13
      box(x,t-.101,z+dir*(j+.5)*.28,1.5,.202,.28,j%2?oak:0x91603d)
    }
    for(const side of signs){
      const a=x+side*.68
      beam([a,h-.12,z],[a,h+rise-.12,z+dir*3.36],.1,bark)
    }
    rail(center,z,center,z+dir*3.36,h,h+rise)
    if(!north) rail(xMax,z,xMax,near,h,h+rise)
    if(i<flights-1){
      const a=north?zNorth:near, b=north?far:zSouth
      floor(xMin,xMax,a,b,h+rise)
      rail(xMax,a,xMax,b,h+rise,h+rise)
      if(!north) rail(xMin,b,xMax,b,h+rise,h+rise)
      box(center,h+rise-.36,(a+b)/2,3.2,.22,.19,bark)
    }
  }
  rail(xMax,far,xMax,zSouth,deck,deck)
  rail(xMin,zSouth,xMax,zSouth,deck,deck)
  rail(center,far,xMax,far,deck,deck)

  // Suspended charcoal basket on the east parapet, clear of the stair head.
  const bx=e-.99,bz=n+1.53
  box(bx+.22,top-.09,bz,1.43,.18,.19,bark)
  for(let i=0;i<10;i++){
    const p=(a,r,h)=>[bx+Math.cos(a)*r,deck+h,bz+Math.sin(a)*r]
    const angle=i*Math.PI/5
    beam(p(angle,.27,.19),p(angle,.55,.8),.045,iron)
    beam(p(angle,.55,.8),p(angle+Math.PI/5,.55,.8),.046,copper)
    if(i%5===0) beam(p(angle,.55,.8),p(angle,.42,1.08),.027,steel)
    rock(...p(angle,.29,.69),.17,.16,.17,i%2?0xdc5118:0xffad32)
  }
  rock(bx,deck+.49,bz,.41,.28,.41,iron)
}

function wagon(s,{box,beam,rock}){
  const [x,z]=s.opening_XZ, y=s.pad_Y, mid=z-2
  box(x,y+.28,mid,6.92,1.06,2.82,bark)
  box(x,y+1.42,mid,7,1.42,3.12,0x603d29)
  for(const side of signs){
    const face=mid+side*1.62
    for(let j=0;j<4;j++){
      const h=y+1.05+j*.341
      box(x,h,face,7,.324,.2,woods[j+1])
      box(x+side*3.4,h,mid,.2,.324,3.03,woods[j])
    }
    for(const a of [-3.34,-1.49,0,1.49,3.34]){
      box(x+a,y+1.61,face+side*.14,.19,1.61,.09,iron)
      for(const h of [1.13,2.13]) box(x+a,y+h,face+side*.203,.082,.082,.045,brass)
    }
    box(x,y+2.31,face,7,.13,.23,steel)
    const axle=x+side*2.27
    beam([axle,y+.78,mid-1.94],[axle,y+.78,mid+1.94],.15,iron)
    for(const sign of signs){
      const wz=mid+sign*1.84
      const point=a=>[axle+.71*Math.cos(a),y+.78+.71*Math.sin(a),wz]
      for(let k=0;k<16;k++){
        beam(point(k*Math.PI/8),point((k+1)*Math.PI/8),.079,steel)
        if(k%2===0) beam([axle,y+.78,wz],point(k*Math.PI/8),.071,oak)
      }
      beam([axle,y+.78,wz-.145],[axle,y+.78,wz+.145],.19,copper)
      box(axle+side*.69,y+.117,wz,.4,.234,.29,timber)
    }
  }
  for(let i=-4;i<=4;i++) for(let j=-1;j<=1;j++){
    const ore=[0x644e46,0x904927,0xbc683b,0x514b4a,0x786059][(i*7+j+30)%5]
    rock(x+i*.71,y+2.23+.19*Math.cos(i*2+j),mid+j*.91,.58,.49,.62,ore)
  }
  for(const a of [-1.49,1.49]){
    const ridge=[x+a,y+2.947,mid]
    for(const side of signs) beam([x+a,y+2.25,mid+side*1.78],ridge,.053,cut)
  }
}

