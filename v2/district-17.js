// Frostgate. Walls are ground cover. The two roofs and arch spandrels are overhead only.
const granite=[0x69798e,0x8091a4,0x8898ac,0x63748c,0x768397]
const snow=0xe6f4ff, dark=0x39495f, brass=0xe4ae64, blue=0x243e75
const wood=[0x724936,0x946449,0x84563a,0x604433]
const sides=[-1,1]
const slice=38/32
const crown=u=>12.96-6.9*(u/19)**2
const breakAt=(i,j)=>j>=2&&j<=4&&i>=11+j%2&&i<=17+j
const pier=u=>Math.abs(u)>=9&&Math.abs(u)<=13
const arch=(u,half)=>4+Math.sqrt(Math.max(0,half*half-u*u))

export function siteTop(p,x,z){
  const [w,n,e,s]=p.bounds_XZ
  if(x<w||x>e||z<n||z>s)return -Infinity
  if(p.kind==='solid')return p.top_Y
  const u=Math.abs(x-(w+e)/2),t=p.thickness
  const front=z>=s-t,back=z<=n+t
  if(u<(e-w)/2-t&&!(front&&u>p.face_cut_width/2||back&&u>p.clear_width/2))return -Infinity
  if(p.id==='C')return p.pad_Y+4.45
  if(front&&pier(u))return p.top_Y
  return p.pad_Y+crown(u)
}

// Optional projectile query for shells above the unobstructed ground lane.
export function overheadCover(p,x,y,z){
  const [w,n,e,s]=p.bounds_XZ
  if(p.kind!=='room'||x<w||x>e||z<n||z>s)return false
  const u=x-(w+e)/2,h=y-p.pad_Y
  if(p.id==='C'){
    const top=6-.31*Math.abs(u)
    return h>=top-.4&&h<=top
  }
  const i=Math.min(31,Math.floor((x-w)/slice)),j=Math.min(7,Math.floor((z-n)/3))
  const top=crown(u)
  if(h>=top-.4&&h<=top&&!breakAt(i,j))return true
  const half=z>=s-1?p.face_cut_width/2:z<=n+1?p.clear_width/2:0
  return half>0&&Math.abs(u)<=half&&h>=arch(u,half)&&h<=top
}

function panels({triangle}){
  return (a,b,c,d,color)=>{
    triangle(a,b,c,color)
    triangle(a,c,d,color)
  }
}

function gate(p,kit){
  const {box,beam}=kit,quad=panels(kit)
  const [w,n,e,s]=p.bounds_XZ,x=(w+e)/2,y=p.pad_Y
  // Each roof bay has a stone soffit and closed fracture faces along missing courses.
  for(let i=0;i<32;i++)for(let j=0;j<8;j++){
    if(breakAt(i,j))continue
    const at=(k,l,drop=0)=>[w+k*slice,y+crown(k*slice-19)-drop,n+l*3]
    const top=[at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j)]
    const base=top.map(([a,b,c])=>[a,b-.4,c])
    quad(...top,(i+3*j)%7===1?0xb2c6d8:snow)
    quad(...base.slice().reverse(),granite[(i+j)%5])
    for(const [k,di,dj] of [[0,-1,0],[1,0,1],[2,1,0],[3,0,-1]]){
      if(i+di>=0&&i+di<32&&j+dj>=0&&j+dj<8&&!breakAt(i+di,j+dj))continue
      const m=(k+1)%4
      quad(top[k],top[m],base[m],base[k],dark)
    }
  }
  for(const sign of sides){
    const edge=x+sign*18.5
    for(let j=0;j<11;j++)for(let i=0;i<11;i++)
      box(edge,y-.3+j*.6,n+2+i*2,1,.6,2,granite[(i+2*j)%5])
  }
  for(const front of [true,false]){
    const half=(front?p.face_cut_width:p.clear_width)/2
    const z=front?s-.5:n+.5,face=front?s:n,dir=front?1:-1
    for(const sign of sides){
      const count=12,pitch=(19-half)/count
      for(let i=0;i<count;i++){
        const r=half+(i+.5)*pitch,top=crown(r)-.22
        if(front&&r-pitch/2>=9&&r+pitch/2<=13)continue
        const rows=Math.ceil((top+.6)/.86),h=(top+.6)/rows
        for(let j=0;j<rows;j++)box(x+sign*r,y-.6+(j+.5)*h,z,pitch,h,1,granite[(i+3*j)%5])
      }
      if(!front)continue
      const u=x+sign*11
      for(let k=0;k<15;k++){
        const h=.84
        box(u,y-.6+h*(k+.5),z,4,h,1.012,granite[(2*k+1)%5])
      }
      for(let k=0;k<4;k++){
        const height=k===1 ? .47 : 1
        box(u-1.5+k,y+12+height/2,z,.86,height,1,snow)
      }
      box(u,y+7.2,face-.016,2.04,6.4,.072,blue)
      for(const side of sides){
        box(u+side*.94,y+7.2,face+.024,.068,6.4,.028,brass)
        beam([u,y+8.9,face+.042],[u+side*.64,y+7.4,face+.042],.052,brass)
        beam([u+side*.64,y+7.4,face+.042],[u,y+5.9,face+.042],.052,brass)
      }
    }
    // Voussoirs span the full wall depth. The tangent starts four units above the pad.
    for(let i=0;i<24;i++){
      const curve=(j,r,depth)=>[x+r*Math.cos(j*Math.PI/24),y+4+r*Math.sin(j*Math.PI/24),depth]
      const a=curve(i,half,face),b=curve(i+1,half,face)
      const c=curve(i+1,half,face-dir),d=curve(i,half,face-dir)
      quad(a,b,c,d,granite[i%5])
      for(const [l,r] of [[a,b],[d,c]]){
        const roof=q=>[q[0],y+crown(q[0]-x)-.2,q[2]]
        quad(l,r,roof(r),roof(l),granite[(i+2)%5])
      }
      const f=face+dir*.018
      quad(curve(i,half,f),curve(i+1,half,f),curve(i+1,half+.57,f),curve(i,half+.57,f),
        i===11||i===12?brass:granite[(i+1)%5])
    }
  }
}

function buttress(p,kit){
  const {box,triangle}=kit,quad=panels(kit)
  const [w,n,e,s]=p.bounds_XZ,y=p.pad_Y
  for(let j=0;j<4;j++)for(let i=0;i<6;i++)
    box(w+1+i*2,y+.125+.75*j,(n+s)/2,2,.75,s-n,granite[(i+j)%5])
  const colors=[0x438ccb,0x65bdec,0xa0e6ff,0x4482b0,0x76d7ee]
  // Each hexagonal rib terminates in an asymmetric ice crystal.
  for(let row=0;row<2;row++)for(let i=0;i<4;i++){
    const x=w+1.5+3*i,z=n+2.25+4.5*row
    const h=[10,17,15,9,7,12,11,6][i+4*row]
    const at=(k,r,H)=>[x+1.48*r*Math.cos(k*Math.PI/3),y+H,z+2.23*r*Math.sin(k*Math.PI/3)]
    const tip=[x+(i%2 ? .54 : -.62),y+h,z-.55]
    for(let k=0;k<6;k++){
      const shoulder=q=>at(q,.73,h-2.2+.45*Math.sin(q*Math.PI/3))
      quad(at(k,1,2.66),at(k+1,1,2.66),shoulder(k+1),shoulder(k),colors[(k+i)%5])
      triangle(shoulder(k),shoulder(k+1),tip,k%2?snow:colors[(k+2)%5])
    }
  }
}

function guard(p,kit){
  const {box,beam}=kit,quad=panels(kit)
  const [w,n,e,s]=p.bounds_XZ,x=(w+e)/2,y=p.pad_Y
  for(const side of sides){
    const u=x+side*4.75
    box(u,y+1.92,(n+s)/2,.44,5.04,8,wood[3])
    for(let i=0;i<11;i++)beam([u,y+.2+i*.4,n],[u,y+.2+i*.4,s],.25,wood[i%4])
    for(const z of [n+.25,s-.25]){
      box(x+side*3.25,y+1.92,z,3.5,5.04,.5,wood[1])
      const face=z+(z>n+1 ? .236 : -.236)
      for(let k=0;k<8;k++)box(x+side*(1.64+k*.28),y+2,face,.269,4,.055,wood[k%3])
      for(const level of [.46,3.54])box(x+side*2.62,y+level,face,2.24,.16,.085,dark)
      box(x,y+4.2,z,3,.4,.48,dark)
      quad([x,y+4.39,face],[u+side*.25,y+4.39,face],[u+side*.25,y+4.45,face],[x,y+6,face],wood[2])
    }
    const a=[x,y+6,n],b=[x,y+6,s],c=[x+side*5,y+4.45,s],d=[x+side*5,y+4.45,n]
    const lower=q=>[q[0],q[1]-.4,q[2]]
    quad(a,b,c,d,snow)
    quad(...[d,c,b,a].map(lower),wood[3])
    for(const [l,r] of [[b,c],[c,d],[d,a]])quad(l,r,lower(r),lower(l),0x65705b)
  }
}

export function buildSites(d,kit){
  const [hall,ice,room]=d.survey.construction.structures
  gate(hall,kit)
  buttress(ice,kit)
  guard(room,kit)
  const [x,z]=d.survey.construction.defense.banner_XZ
  kit.flag(x,hall.pad_Y,z,6,blue)
}

