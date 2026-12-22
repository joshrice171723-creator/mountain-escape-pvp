import {poolRadius,courtRise as rise,courtSteps as steps,courtBay,courtPoint as point} from './court-floor.js'
// Dusk Court. Polar masonry uses the same chord boundaries for art and cover.
const tau=Math.PI*2, sectors=96, da=tau/sectors
const stones=[0x68617b,0x887998,0x998399,0x776d85,0x786e89,0xa18e99]
const ivory=0xdab9ae, shade=0x403651, gold=0xe2ac61, violet=0x762885
const ice=0xadffff, cyan=0x43ecff, blue=0x2582aa
const tiers=Array.from({length:14},(_,i)=>34+i*2)
const stepRise=rise/steps,rim=6+12*rise
const seatY=i=>6+Math.min(i+1,12)*rise
const stairY=(row,k)=>seatY(row)-(steps-1-k)*stepRise

const bays=Array.from({length:sectors},(_,i)=>{
  const bay=courtBay(i)
  if(!bay)return null
  const crown=i%4===0&&!bay.stair?rim+(i%16===0?3.45:.75+(i%3)*.82):0
  return {...bay,crown}
})

function quad({triangle},a,b,c,d,color){
  triangle(a,b,c,color)
  triangle(a,c,d,color)
}
function randomStream(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
function wedge(kit,r,R,a,b,bottom,top,color){
  quad(kit,point(r,a,top),point(r,b,top),point(R,b,top),point(R,a,top),color)
  quad(kit,point(R,a,top),point(R,b,top),point(R,b,bottom),point(R,a,bottom),shade)
}

// A split face with a projecting, sloped top. Offset the joints between
// courses. The dark backing stays visible through gaps and chipped edges.
function facing(kit,at,top,bottom,width,seed){
  const rand=randomStream(seed)
  for(let row=0;top>bottom+.06;row++){
    const h=Math.max(bottom,top-.47-rand()*.25)
    let u=0
    while(u<width-.01){
      const w=Math.min(width,u+(u===0&&row%2?.46:1.08)+rand()*.48)
      const d=.08+rand()*.21
      const a=at(u+.018,top-.028,d),b=at(w-.022,top-.018-rand()*.048,d*.91)
      const c=at(w-.025,h+.024,d),e=at(u+.034,h+.02+rand()*.036,d)
      const l=at(u,top,0),r=at(w,top,0)
      quad(kit,a,b,c,e,stones[Math.floor(rand()*6)])
      quad(kit,l,r,b,a,0xc6a9ac)
      quad(kit,l,a,e,at(u,h,0),0x574960)
      quad(kit,b,r,at(w,h,0),c,0x53465e)
      u=w
    }
    top=h
  }
}

// Front bevels catch the sunset. Only expose the rear and end courses where
// the next tread or the next bay does not already conceal them.
function tread(kit,i,j,r,R,top,depth,rand){
  const a=i*da,b=a+da, stair=bays[i].stair
  const c=stair?0xbba3a1:stones[Math.floor(rand()*6)]
  const p=(s,t,h)=>point(s,t,h)
  const lip=depth?top-.065-rand()*.047:top,edge=r+Math.min((R-r)*.35,.055+rand()*.09)
  quad(kit,p(edge,a,top),p(edge,b,top),p(R,b,top),p(R,a,top),c)
  quad(kit,p(r,a,lip),p(r,b,lip),p(edge,b,top),p(edge,a,top),stair?ivory:0xbba4a7)
  if(depth)quad(kit,p(r,a,lip),p(r,b,lip),p(r,b,top-depth-.08),p(r,a,top-depth-.08),
    [0x60546f,0x635c73,0x77677e,0x5b5168][Math.floor(rand()*4)])
  if(j===12){
    if(i===2||i===93){
      quad(kit,p(R,a,top),p(R,b,top),p(R,b,5.36),p(R,a,5.36),shade)
      facing(kit,(u,h,d)=>p(R+d,a+u/R,h),top,5.89,R*da,i*339)
    }else for(let k=0;top-k*.74>5.4;k++){
      const h=top-k*.74
      quad(kit,p(R,a,h),p(R,b,h),p(R,b,h-.74),p(R,a,h-.74),stones[(i+k*5)%6])
      quad(kit,p(R+.016,a,h),p(R+.016,b,h),p(R+.016,b,h-.06),p(R+.016,a,h-.06),shade)
    }
  }
  for(const side of [-1,1]){
    const other=bays[(i+side+sectors)%sectors],t=side===1?b:a
    if(other&&(!other.stair||stair||j===12))continue
    const bottom=other?top-rise+stepRise-.03:5.4
    if(!other&&(i===2||i===93)){
      quad(kit,p(r,t,top),p(R,t,top),p(R,t,bottom),p(r,t,bottom),shade)
      facing(kit,(u,h,d)=>p(r+u,t+side*d/(r+u),h),top,5.91,R-r,i*113+j)
      continue
    }
    for(let h=top;h>bottom+.01;h-=.61){
      const base=Math.max(h-.61,bottom)
      quad(kit,p(r,t,h),p(R,t,h),p(R,t,base),p(r,t,base),stones[Math.floor(rand()*6)])
      const seam=t+side*.0006
      quad(kit,p(r,seam,h),p(R,seam,h),p(R,seam,h-.045),p(r,seam,h-.045),shade)
    }
  }
}

// Crossed blades, flower spikes and leaves are double-sided kit triangles.
function heather(kit,x,y,z,size,rand,wet=false){
  const {triangle}=kit
  for(let j=0;j<13;j++){
    const t=tau*rand(),dx=Math.cos(t),dz=Math.sin(t),w=.07*size
    const u=x+dx*rand()*size*.64,v=z+dz*rand()*size*.64
    const h=size*(.28+rand()*.65),tip=[u+dx*h*.29,y+h,v+dz*h*.29]
    triangle([u-w*dz,y,v+w*dx],[u+w*dz,y,v-w*dx],tip,
      wet?[0x4a695f,0x839567,0xb69562][j%3]:[0x452957,0x723674,0xa2479b][j%3])
    if(j%3===0){
      const [a,b,c]=tip,r=w*.86
      triangle([a-r,b-.11*size,c+r],[a+r,b-.11*size,c-r],[a,b+.16*size,c],j%2?0xffabe7:0xce64d9)
      triangle([a-r,b-.14*size,c-r],[a+r,b-.14*size,c+r],[a,b+.16*size,c],0xf28edf)
    }
  }
}

// Shallow, irregular mounds fill the two dry corners. Their edges follow
// the ground past the last block and stop short of the central walk.
function flowerBanks(kit){
  const rand=randomStream(27144)
  function mound(x,y,z,r,h,d,c){
    const peak=[x-.18*r,y+h,z+.12*d]
    const ring=Array.from({length:6},(_,i)=>{
      const a=i*tau/6
      return [x+r*Math.cos(a),y+h*(.16+rand()*.26),z+d*Math.sin(a)]
    })
    for(let i=0;i<6;i++){
      const a=ring[i],b=ring[(i+1)%6]
      kit.triangle(a,b,peak,c)
      kit.triangle(a,b,[x+(a[0]+b[0]-2*x)*.63,y-.16,z+(a[2]+b[2]-2*z)*.63],c)
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<27;i++){
      const x=-259.7+rand()*5.53,z=-600+side*(8.55+rand()*8.1)
      const y=kit.ground?.(x,z)??6
      const r=.52+rand()*.74,h=.19+rand()*.35
      mound(x,y-.08,z,r,h,.81*r,i%4===0?0x62536b:0x532453)
      if(i%4===0){
        kit.rock(x,y+.08,z,r*.88,h*1.33,r*.76,stones[i%6])
      }else{
        heather(kit,x,y+.1,z,.58+rand()*.67,rand)
        for(let j=0;j<3;j++){
          const u=x+rand()-.5,v=z+rand()-.5
          mound(u,y+h*.63,v,.28+rand()*.34,.17+rand()*.26,.36,[0x993585,0xc051aa,0x792372][j])
        }
      }
    }
    for(let k=0;k<9;k++){
      const x=-259.72+rand()*.94,z=-600+side*(10.8+rand()*4.8)
      const size=.39+rand()*.56
      kit.box(x,6.18+rand()*.52,z,size,.42+rand()*.77,size*1.25,stones[k%6],rand()*1.3)
    }
  }
}

// The kit emits flat colors. Sample a continuous world-space field instead of
// assigning a different tint to every radial sector.
function lagoon(y,kit){
  const {triangle,rock}=kit
  const blend=(a,b,t)=>{
    const channel=k=>Math.round(((a>>k)&255)*(1-t)+((b>>k)&255)*t)
    return (channel(16)<<16)|(channel(8)<<8)|channel(0)
  }

  // Split the floor at each surveyed walk edge. Each polygon is emitted once.
  const lines=[(x,z)=>z-2,(x,z)=>z+2]
  function floor(poly,index=0){
    for(let k=index;k<lines.length;k++){
      const ds=poly.map(p=>lines[k](...p))
      if(Math.min(...ds)>=-1e-8||Math.max(...ds)<=1e-8)continue
      const halves=[[],[]]
      for(let i=0;i<poly.length;i++){
        const j=(i+1)%poly.length,d=ds[i],f=ds[j],a=poly[i],b=poly[j]
        if(d<=0)halves[0].push(a)
        if(d>=0)halves[1].push(a)
        if(d*f<0){
          const q=a.map((v,m)=>v+(b[m]-v)*d/(d-f))
          for(const half of halves)half.push(q)
        }
      }
      for(const half of halves)floor(half,k+1)
      return
    }
    const avg=k=>poly.reduce((sum,p)=>sum+p[k],0)/poly.length
    const x=avg(0),z=avg(1),r=Math.hypot(x,z)
    const path=Math.abs(z)<=2
    const ripple=.5+.24*Math.sin(.37*x+.6*z)+.16*Math.cos(.52*x-.24*z)+.1*Math.sin(2.1*z+.3*x)
    const shallows=Math.max(0,(r-poolRadius+3+ripple)/3,(9-r)/3)
    const water=blend(blend(0x232745,0x525386,ripple),0x3494ab,Math.min(1,shallows*.78))
    const color=path?blend(0x74647c,0xb99799,.28+.48*ripple):water
    const pts=poly.map(([u,v])=>[u-320,y+.019,v-600])
    for(let i=2;i<pts.length;i++)triangle(pts[0],pts[i-1],pts[i],color)
  }
  for(let i=0;i<sectors;i++)wedge(kit,poolRadius,34,i*da,(i+1)*da,y-.1,y+.019,i%2?0x968295:0x89788c)
  // The inner edge follows the 48-sided dais. The outer edge meets all 96 seat bays.
  function rim(i,j){
    const a=i*da,r=j===0&&i%2?6*Math.cos(da):6+j*(poolRadius-6)/15
    return [r*Math.cos(a),r*Math.sin(a)]
  }
  for(let j=0;j<15;j++)for(let i=0;i<sectors;i++)
    floor([rim(i,j),rim(i+1,j),rim(i+1,j+1),rim(i,j+1)])

  const random=randomStream(1147)
  for(let i=0;i<65;i++){
    const a=random()*tau,r=poolRadius-2.9+random()*2.46
    const [x,,z]=point(r,a,y)
    if(Math.abs(z+600)<3.6)continue
    const extent=.45+random()*.77
    rock(x,y-.06,z,extent,.21+random()*.19,extent*.68,i%3?0x594d6b:0x474b64)
    heather(kit,x,y+.1,z,extent*1.24,random,i%3!==0)
    const [u,,v]=point(r-1.4,a,y)
    for(let k=0;k<5;k++){
      const s=k*tau/6,t=s+tau/6
      triangle([u,y+.046,v],[u+.34*Math.cos(s),y+.046,v+.29*Math.sin(s)],
        [u+.34*Math.cos(t),y+.046,v+.29*Math.sin(t)],0x627a75)
    }
    for(let k=0;k<5;k++){
      const t=k*tau/5
      triangle([u-.07,y+.05,v],[u+.07,y+.05,v+.05],
        [u+.19*Math.cos(t),y+.14+random()*.16,v+.19*Math.sin(t)],k%2?0xf87cbc:0xffccd8)
    }
  }
}

// Stone spans spring from existing pier positions only. Missing voussoirs
// expose the ends of the two partly collapsed arches.
function arcade(kit,i,count,rand,piers){
  const a=bays[i].angle,b=bays[i+4].angle
  const origin=(a+b)/2
  const spring=rim+2.7
  for(const t of [a,b]){
    if(piers.has(t))continue
    piers.add(t)
    const h=bays[Math.floor(t/da)].crown
    if(h<spring)kit.box(...point(59.55,t,(h+spring)/2),.93,spring-h,1.13,stones[i%6],-t)
    kit.box(...point(59.55,t,spring),1.29,.27,1.58,ivory,-t)
  }
  const at=(k,d,r)=>{
    const t=k*Math.PI/15
    return point(59.55+d,origin+(b-a)*.5*Math.cos(t)*r,spring+5.4*r*Math.sin(t))
  }
  for(let k=0;k<15;k++){
    if(k>=count&&k<13)continue
    const h=1.1+rand()*.1,l=k===7?.74:.83
    for(const d of [-.48,.48]){
      quad(kit,at(k,d,h),at(k+1,d,h),at(k+1,d,l),at(k,d,l),k===7?ivory:stones[(k+i)%6])
      quad(kit,at(k,d*1.03,h),at(k+.08,d*1.03,h),at(k+.08,d*1.03,l),at(k,d*1.03,l),shade)
    }
    for(const r of [l,h])quad(kit,at(k,-.48,r),at(k,.48,r),at(k+1,.48,r),at(k+1,-.48,r),r===l?shade:ivory)
    for(const n of [k,k+1])quad(kit,at(n,-.48,l),at(n,.48,l),at(n,.48,h),at(n,-.48,h),shade)
  }
  if(count===15&&i%8===0)standard(kit,origin,59.55,spring+3.94,3.55,5.07)
}

function standard(kit,t,r,y,width,length){
  const at=(u,v,d=0)=>point(r+d+.21*Math.sin(9*u+v)*v,t+u*width/r,
    y-length*v*(.72+.28*Math.abs(Math.sin(u*7.5)))-.13*Math.cos(u*3))
  kit.box(...point(r,t,y),.115,.115,width*1.35,gold,-t)
  for(let i=0;i<12;i++){
    const u=i/12-.5,w=(i+1)/12-.5
    for(const [v,V] of [[0,.5],[.5,1]]){
      quad(kit,at(u,v),at(w,v),at(w,V),at(u,V),
        i===0||i===11?0xce7e81:[0x59205d,0x76227a,0x962d86,0x62135f][i%4])
    }
  }
  for(const d of [-.08,.08])for(const side of [-1,1]){
    const V=(u,v)=>at(u*side,v,d)
    kit.triangle(V(0,.27),V(.095,.37),V(0,.68),0xffdda5)
    kit.triangle(V(.045,.39),V(.205,.28),V(.27,.12),0xffdda5)
  }
}

// Twisted elder trees grow out of the ruined crown, above the seating.
function elder(kit,t,rand){
  const at=(u,h,d)=>point(59.55+d,t+u/59.55,rim-.06+h)
  function limb(a,b,r,R){
    const edge=(p,j,w)=>[p[0]+w*Math.cos(j*tau/5),p[1],p[2]+w*Math.sin(j*tau/5)]
    for(let j=0;j<5;j++)
      quad(kit,edge(a,j,r),edge(a,j+1,r),edge(b,j+1,R),edge(b,j,R),[0x352339,0x52314e,0x754461,0x492742,0x302236][j])
  }
  let base=at(0,0,0)
  const lean=rand()>.5?1:-1
  for(const [u,h,d,r,R] of [[.4,1.6,.2,.71,.44],[-.19,3.3,.1,.44,.32],[.63,4.97,.38,.32,.21],[.28,6.54,.37,.21,.075]]){
    const end=at(u*lean,h,d)
    limb(base,end,r,R)
    base=end
    for(const side of [-1,1]){
      const w=side*(1.15+rand()*1.24),z=rand()*2.8-1.4
      const joint=at(u*lean+w,h+.75,z),tip=at(u*lean+w*1.5,h+1.87,z*1.47)
      limb(end,joint,R*.73,R*.42)
      limb(joint,tip,R*.42,.028)
      limb(joint,at(u*lean+w*.9,h+2.35,z+.48),R*.34,.018)
      if(rand()>.22){
        kit.rock(...tip,1.65,.74,1.42,side===1?0x66256b:0x51245f)
        kit.rock(tip[0]+.48,tip[1]+.55,tip[2]-.26,1.28,.58,1.1,h>4?0xb54e9d:0x8b3388)
      }
    }
  }
}


// The east portal spans the dry radial walk. Its piers sit against the cut ends.
function runeGate(kit){
  const {box,beam}=kit
  const at=(z,h,x=-259.6)=>[x,h,-600+z]
  const arc=(i,r,x)=>at(Math.cos(i*Math.PI/24)*(r+3),16+Math.sin(i*Math.PI/24)*(r+3),x)
  for(const side of [-1,1]){
    const z=side*9
    for(let i=0;i<10;i++)box(...at(z,6.5+i,-261),3.2,.99,2.6,stones[i%6])
    for(const h of [6.4,7.2,14.9,15.8]){
      box(...at(z,h,-261),3.9,.61,3.1,ivory)
      box(...at(z,h+.32,-261),4,.1,3.16,gold)
    }
    box(...at(z,11.1,-259.34),.2,6.75,1.61,shade)
    for(const s of [-1,1])box(...at(z+s*.78,11.1,-259.2),.11,6.75,.09,gold)
    for(let i=0;i<3;i++){
      const h=9+i*2.08
      const line=(a,b,c,d)=>beam(at(z+a,h+b,-259.15),at(z+c,h+d,-259.15),.112,ice)
      line(0,-.77,0,.77)
      for(const s of [-1,1]){line(0,.6,s*.48,.04);line(s*.48,.04,0,i===1?-.58:.24)}
    }
  }
  for(let i=0;i<24;i++){
    const R=(i===11||i===12)?8.1:7.32
    for(const x of [-259.4,-262.6]){
      const face=(r,R,c,d)=>quad(kit,arc(i,r,d),arc(i+1,r,d),arc(i+1,R,d),arc(i,R,d),c)
      face(4.7,R,stones[i%6],x)
      const f=x+(x>-261?.04:-.04)
      face(4.73,4.96,gold,f);face(5.2,6.8,shade,f);face(6.93,7.17,ivory,f)
      const mark=(j,r,k,s)=>beam(arc(i+j,r,2*f-x),arc(i+k,s,2*f-x),.094,i%3?cyan:ice)
      mark(.5,5.37,.5,6.62);mark(.17,5.88,.5,6.42);mark(.5,6.42,.83,i%2?5.88:6.11)
    }
    for(const r of [4.7,R])quad(kit,arc(i,r,-259.4),arc(i+1,r,-259.4),arc(i+1,r,-262.6),arc(i,r,-262.6),stones[i%6])
  }
}

function court({pad_Y:y},kit){
  lagoon(y,kit)
  runeGate(kit)
  const {box}=kit,rand=randomStream(788)
  for(let i=0;i<sectors;i++){
    const bay=bays[i]
    if(!bay)continue
    for(let j=0;j<tiers.length-1;j++){
      const r=tiers[j],R=tiers[j+1],top=seatY(j)
      if(bay.stair&&j<12){
        const run=(R-r)/steps
        for(let k=0;k<steps;k++)
          tread(kit,i,j,r+k*run,r+(k+1)*run,stairY(j,k),stepRise,rand)
      }else tread(kit,i,j,r,R,top,j===12?0:rise,rand)
      if(!bay.stair&&rand()<.12)
        heather(kit,...point(R-.22,bay.angle,top-.03),.34+rand()*.73,rand)
    }
    // Dress the foot of the retaining wall and stair cutbacks with scree.
    const end=!bays[i-1]||!bays[i+1]
    for(let k=0;k<(end?8:i%2?1:0);k++){
      const r=end?34.34+2.8*k:60.32
      const t=end?bay.angle+(!bays[i-1]?-1:1)*.036:bay.angle
      const [x,,z]=point(r,t,0),h=kit.ground?.(x,z)??y
      const size=.57+rand()*(end?.6:1.31)
      kit.rock(x,h-.13,z,size*.97,size*.66,size*.91,k%2?0x63566d:0x493e5a)
      heather(kit,x,h+.13,z,size*1.15,rand)
    }
    if(i%12===2){
      const at=h=>point(45,bay.angle,h)
      for(let k=0;k<4;k++)box(...at(6+6*rise+.3+k*.6),1.1,.6,2.4,stones[(i+k)%6],-bay.angle)
      box(...at(6+6*rise+2.5),1.1,.2,2.4,ivory,-bay.angle)
    }
    if(!bay.crown)continue
    const h=bay.crown,t=bay.angle
    const block=(r,base,top,w,d,c)=>box(...point(r,t,(base+top)/2),w,top-base,d,c,-t)
    block(59.55,rim,rim+.26,.98,1.48,ivory)
    for(let k=rim+.26;k<h-.24;k+=.67)
      block(59.55,k,Math.min(h-.24,k+.67),.81,1.05,stones[Math.floor(rand()*6)])
    block(59.55,h-.24,h-.11,.99,1.37,shade)
    block(59.55,h-.11,h,1.08,1.48,ivory)
    if(h>rim+1.45){
      block(59.14,rim+.45,h-.32,.08,.63,violet)
      block(59.09,rim+.62,h-.5,.04,.08,gold)
    }
    if([4,20,32,44,52,68,92].includes(i)){
      block(59.55,h,h+3.1,.1,.1,shade)
      standard(kit,t,59.48,h+2.92,1.74,3.74)
    }
  }
  const piers=new Set()
  for(let i=4;i<92;i+=4){
    if(i===16||i===64)continue
    arcade(kit,i,i===12||i===60?6:15,rand,piers)
  }
  for(const i of [19,67])elder(kit,bays[i].angle,rand)
  flowerBanks(kit)
}

function dais(p,kit){
  const {beam,box}=kit,y=p.pad_Y
  for(let i=0;i<48;i++){
    const a=i*tau/48,b=(i+1)*tau/48
    // Inlaid light replaces the center paving instead of floating above it.
    kit.triangle([-320,y+.018,-600],point(.66,b,y+.018),point(.66,a,y+.018),ice)
    for(const [r,R,c] of [[.66,1.24,cyan],[1.24,1.94,blue],[1.94,3.86,0x526779],[3.86,5.6,stones[(i>>2)%6]]]){
      const u=point(r,a,y+.018),v=point(r,b,y+.018),p=point(R,b,y+.018),q=point(R,a,y+.018)
      kit.triangle(u,v,p,c)
      kit.triangle(u,p,q,c)
    }
    wedge(kit,5.6,6,a,b,y-.5,y+.023,i%4===0?ivory:shade)
    for(const [r,c] of [[1.5,ice],[1.74,cyan],[3.68,blue],[3.85,cyan],[5.4,gold]]){
      if(r===3.68&&i%4===0)continue
      quad(kit,point(r,a,y+.036),point(r,b,y+.036),point(r+.054,b,y+.036),point(r+.054,a,y+.036),c)
    }
    if(i%3===0)kit.triangle(point(4.05,a-.035,y+.036),point(4.05,a+.035,y+.036),point(4.79,a,y+.036),ice)
  }
  // Twin aureoles flank the portal. The middle four units remain open to the sky.
  for(const sign of [-1,1]){
    const z=-600+sign*4.64
    box(-320,y+.17,z,2.1,.34,1.24,shade)
    box(-320,y+.385,z,1.85,.09,1.12,gold)
    for(const [r,color] of [[.74,gold],[.61,cyan],[.48,ice]]){
      const at=(i,R)=>[-320+Math.cos(i*tau/24)*R,y+1.2+Math.sin(i*tau/24)*R,z]
      for(let i=0;i<24;i++)quad(kit,at(i,r),at(i+1,r),at(i+1,r+.07),at(i,r+.07),color)
    }
    for(const side of [-1,1]){
      box(-320+side*.85,y+.71,z,.19,.59,.39,ivory)
      beam([-320+side*.85,y+1,z],[-320,y+1.77,z],.04,blue)
    }
  }
}

export function archCover(x,y,z){
  if(x< -262.6||x> -259.4||y<6)return false
  const d=Math.abs(z+600)
  if(y<=16)return d>=7.7&&d<=10.3
  const r=Math.hypot(d,y-16)
  return r>=7.7&&r<=(d<=(y-16)*Math.tan(Math.PI/24)?11.1:10.32)
}

export function siteTop(p,x,z){
  if(p.kind!=='deck')return -Infinity
  return Math.abs(x+320)<=1.05&&Math.abs(Math.abs(z+600)-4.64)<=.62?p.top_Y:-Infinity
}

export function buildSites(d,kit){
  const [arena,portal]=d.survey.construction.structures
  court(arena,kit)
  dais(portal,kit)
}
