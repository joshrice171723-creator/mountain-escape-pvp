// Rime observatory. Angles start at the southern approach and turn east.
const cx=220, cz=-1060, tau=2*Math.PI
const stone=[0x817d88,0x9c9492,0xb3a59b,0xada7ac,0x847f82]
const ice=[0x5381a4,0x77a6c9,0x88c5e4,0xb6e3f1,0x628fb9]
const snow=0xdcecf6, bronze=0xa46b36, gilt=0xe6bc69, midnight=0x243455
const open=-Infinity, sides=[-1,1]
const point=(r,a,y)=>[cx+Math.sin(a)*r,y,cz+Math.cos(a)*r]
const bays=112, delta=tau/bays
// Each wall face is a chord. Omit the complete bay if it clips a walk.
// The last approach leg runs from (228,-1028) to (220,-1042).
const heights=Array.from({length:bays},(_,i)=>{
  for(const a of [i*delta,(i+1)*delta]){
    for(const r of [17,18]){
      const u=r*Math.sin(a),v=r*Math.cos(a)
      if(Math.abs(u)<(v>0?3.455:2.5))return 0
      if(v>0 && Math.abs(14*u-8*(v-18))<2.5*Math.hypot(14,8))return 0
    }
  }
  const ridge=i>=72&&i<=92 ? 12.6 : i>=27&&i<=41 ? 9.4 : 4.15
  if(i%7===0)return i===84?19:ridge+3.2
  const breach=i%19
  return breach<3 ? 1.18+breach*.84 : ridge+.33*((i*3)%5)
})

const screen=[1.84,2.62,3.38,3.92,5,4.24,3.88,3.34,2.56,2.01]
const screenWidth=10.5/screen.length
export function siteTop(p,x,z){
  const [w,n,e,s]=p.bounds_XZ
  if(x<w||x>e||z<n||z>s)return open
  const u=x-cx,v=z-cz
  if(p.kind==='ring'){
    const angle=(Math.atan2(u,v)+tau)%tau
    const i=Math.floor(angle/delta)%bays, a=(i+.5)*delta
    const r=(u*Math.sin(a)+v*Math.cos(a))/Math.cos(delta/2)
    return r>=17&&r<=18&&heights[i] ? p.pad_Y+heights[i] : open
  }
  if(p.name==='Lens dais'){
    const distance=Math.max(Math.abs(Math.abs(u)-3.7),Math.abs(v))
    if(distance>.58)return open
    return p.pad_Y+(distance<=.28?3.62:distance<=.43?1.04:.39)
  }
  const d=Math.abs(x-(w+e)/2)
  if(z>n+.5||d<=1.5)return open
  return p.pad_Y+screen[Math.min(screen.length-1,Math.floor((d-1.5)/screenWidth))]
}

function drum(p,{triangle,beam,rock}){
  const base=p.pad_Y
  function course(a,b,low,high,inside,outside,color){
    const ring=y=>[point(inside,a,y),point(outside,a,y),point(outside,b,y),point(inside,b,y)]
    const lower=ring(low), upper=ring(high)
    triangle(upper[0],upper[1],upper[2],color)
    triangle(upper[0],upper[2],upper[3],color)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      triangle(lower[i],lower[j],upper[i],color)
      triangle(lower[j],upper[j],upper[i],color)
    }
  }
  for(let i=0;i<bays;i++){
    if(!heights[i])continue
    const a=i*delta, b=a+delta, mid=a+delta/2, top=base+heights[i]
    const pillar=i%7===0
    course(a,b,base-.6,base+.48,17,18,stone[0])
    course(a,b,base+.48,top-.44,17.055,17.945,stone[(3*i)%5])
    course(a,b,top-.44,top-.18,17,18,pillar?bronze:stone[2])
    course(a,b,top-.18,top,17,18,snow)
    if(heights[i]<3.5)continue
    course(a,b,base+1.72,base+1.93,17.01,17.99,stone[2])
    if(pillar){
      // Engaged columns, scored with bronze collars and a snow-buried capital.
      for(const r of [17.25,17.75]){
        beam(point(r,mid,base+.54),point(r,mid,top-.49),.246,stone[3])
        for(const y of [base+.88,top-.97])beam(point(r,mid,y),point(r,mid,y+.17),.25,gilt)
      }
      course(a,b,top-.74,top-.44,17,18,stone[1])
    }else if(i%3===1){
      const h=base+2.78
      for(const q of [-1,1]){
        const end=point(17.966,mid+q*.017,h)
        beam(point(17.966,mid,h+.43),end,.046,gilt)
        beam(end,point(17.966,mid,h-.43),.046,bronze)
      }
      rock(...point(17.964,mid,h),.087,.17,.087,0x60cbd9)
    }
    if(i%5===3){
      for(let j=0;j<3;j++){
        const t=a+delta*(j+1)/4, y=top-.16
        const tip=point(17.97,t,y-.32-.17*((i+j)%4))
        triangle(point(18,t-.005,y),point(18,t+.005,y),tip,ice[3])
        triangle(point(18,t-.005,y),tip,point(17.83,t,y),ice[1])
      }
    }
  }
}

function dais(p,{box,beam,triangle,rock}){
  const y=p.pad_Y
  // Inlaid compass paving is flush with the surrounding drum.
  for(let i=0;i<48;i++){
    const a=tau*i/48, b=tau*(i+1)/48
    const u=point(6,a,y),v=point(6,b,y)
    triangle([cx,y,cz],u,v,stone[1+(i%3)])
    triangle(u,point(6,a,y-.5),v,stone[0])
    triangle(v,point(6,a,y-.5),point(6,b,y-.5),stone[0])
    const low=point(i%4===0?4.66:5.28,a,y+.012)
    triangle(low,point(5.69,a-.019,y+.012),point(5.69,a+.019,y+.012),i%4===0?gilt:midnight)
  }
  for(const sign of sides){
    const x=cx+sign*3.7
    box(x,y+.195,cz,1.16,.39,1.16,stone[0])
    box(x,y+.715,cz,.86,.65,.86,bronze)
    box(x,y+2.33,cz,.56,2.58,.56,midnight)
    for(const h of [1.18,2.95,3.45])box(x,y+h,cz,.56,.13,.56,gilt)
    beam([x,y+3.47,cz],[cx+sign*2.6,y+3.47,cz],.12,bronze)
    rock(x,y+3.44,cz+.23,.18,.17,.15,0x5de2f1)
  }
  // Opposed inclinations leave the full viewing aisle unobstructed below Y + 3.
  const optic=(a,r,tilt)=>[cx+r*Math.cos(a),y+3.49+tilt*Math.sin(a),cz+r*Math.sin(a)]
  for(const [radius,tilt,tint] of [[3.26,.41,gilt],[2.88,-.36,bronze],[1.78,.18,gilt]]){
    for(let j=0;j<40;j++){
      const a=tau*j/40,b=tau*(j+1)/40
      beam(optic(a,radius,tilt),optic(b,radius,tilt),.077,tint)
      if(j%5===0)beam(optic(a,radius-.21,tilt),optic(a,radius+.13,tilt),.054,gilt)
      if(radius===1.78){
        const A=optic(a,radius,tilt), B=optic(b,radius,tilt)
        triangle(A,B,[cx,y+4,cz],j%3===0?0x77f0f2:0x37bad0)
        triangle(B,A,[cx,y+3.04,cz],j%2?0x207baf:0x389ec6)
        if(j%5===0)beam(A,optic(a,2.88,-.36),.058,bronze)
      }
    }
  }
}

function shelf(p,{box,triangle}){
  const [w,n,e,s]=p.bounds_XZ, x=(w+e)/2, y=p.pad_Y
  box(x,y-.4,(n+s)/2,e-w,.2,s-n,stone[0])
  for(let i=0;i<12;i++){
    const u=w+2*i
    box(u+1,y-.15,(n+s)/2,2,.3,s-n,ice[(i*3)%5])
    for(let j=0;j<4;j++){
      const z=n+1.2+3.1*j
      triangle([u+.26,y+.009,z],[u+1.68,y+.009,z+.28],[u+1.15,y+.009,z+.18],snow)
    }
  }
  // Two crystal screens flank the entire three-unit walk to the far edge.
  for(const sign of sides)for(let i=0;i<screen.length;i++){
    const a=x+sign*(1.5+i*screenWidth), b=a+sign*screenWidth
    const h=screen[i], top=y+h
    box((a+b)/2,y+.25*h,n+.25,screenWidth,h*.5,.5,ice[i%5])
    const peak=[a+.67*(b-a),top,n+.22]
    const ring=[[a,y+h*.5,n],[b,y+h*.5,n],[b,y+h*.5,n+.5],[a,y+h*.5,n+.5]]
    for(let j=0;j<4;j++){
      const A=ring[j],B=ring[(j+1)%4]
      const shoulder=[(A[0]+B[0])/2,y+h*.83,(A[2]+B[2])/2]
      triangle(A,B,shoulder,ice[(i+j)%4])
      triangle(A,shoulder,peak,ice[(i+j+1)%5])
      triangle(B,peak,shoulder,j%2?snow:ice[2])
    }
  }
}

export function buildSites(d,kit){
  const [observatory,lens,iceShelf]=d.survey.construction.structures
  drum(observatory,kit)
  dais(lens,kit)
  shelf(iceShelf,kit)
}
