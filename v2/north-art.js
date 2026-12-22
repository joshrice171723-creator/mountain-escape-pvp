import {iceNeedles,burntSpires,carcasses,arches,northFootprints} from './north-sites.js'
import {northernSites} from './north-camps.js'

// One deterministic survey for all four northern rows. Static scenery shares
// the world buffers. The higher silhouettes have independent camera cutaways.
export function buildNorthArt({tri,quad,box,post,beam,section,ground}){
  const sides=[-1,1],tau=Math.PI*2,{sin,cos}=Math
  const iron=0x312a39,coal=0x241f2b,slate=0x554752,rust=0x904532,
    brass=0xdca15b,fire=0xff5827,lava=0xffbb3c,ivory=0xe7d3ad,bone=0xb69d83,
    snow=0xf1fbff,ice=0x79d4ed,blue=0x396092
  const rime=[0x4a89b7,0x699dca,0x90d8ec,0xc4f2ff,0x6abdd9]
  const basalt=[0x302837,0x463b4a,0x564452,0x3a3040,0x60454a]
  let seed=17147,id=0
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const start=name=>section(name+' '+(++id))

  // Each shard has a sheared shaft, broken shoulder and off-centre apex.
  function shard(x,y,z,r,h,dx,dz,cold,n=6){
    const t=cold?rime:basalt
    const vertex=(i,high)=>{
      const a=tau*i/n,size=high?.72:1
      return [x+r*size*cos(a)+(high?dx*.5:0),
        y+(high?h*(.56+.14*sin(3*a+1.1)):0),z+r*size*sin(a)+(high?dz*.5:0)]
    }
    for(let i=0;i<n;i++){
      const a=vertex(i,false),b=vertex(i+1,false),c=vertex(i+1,true),d=vertex(i,true)
      tri(t[i%5],a,b,c);tri(t[(i+1)%5],a,c,d)
      tri(i%3===0?(cold?snow:rust):t[(i+2)%5],d,c,[x+dx,y+h,z+dz])
    }
  }
  // Low-sided tapered segments keep the crooked branches and bones light.
  function limb(a,b,r,s,c,n=4){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz)
    const flat=Math.hypot(dx,dz),u=flat?dz/flat:1,v=flat?-dx/flat:0
    const point=(p,w,i)=>{
      const co=w*cos(i*tau/n),si=w*sin(i*tau/n)/len
      return [p[0]+u*co+dy*v*si,p[1]+(dz*u-dx*v)*si,p[2]+v*co-dy*u*si]
    }
    for(let i=0;i<n;i++){
      const p=point(a,r,i),q=point(a,r,i+1)
      if(s)quad(c,p,q,point(b,s,i+1),point(b,s,i))
      else tri(c,p,q,b)
    }
  }
  function snag(x,z,h,cold){
    const y=ground(x,z),t=rand()*tau,w=h*.062,bark=cold?0x53657d:0x39282c
    const p=(r,u,a=t)=>[x+r*h*cos(a),y+h*u,z+r*h*sin(a)]
    const root=p(0,-.09),fork=p(.115,.42),knot=p(.04,.68)
    limb(root,fork,w*1.4,w*.89,bark,5)
    limb(fork,knot,w*.93,w*.62,bark)
    limb(knot,p(.17,1),w*.64,0,cold?0xb8e1ed:0x513039)
    for(let i=0;i<3;i++){
      const a=t+tau*i/3+.7,b=i?knot:fork
      const elbow=p(.31,.49+i*.12,a)
      limb(b,elbow,w*.58,w*.32,bark)
      limb(elbow,p(.38,.78+i*.11,a+.19),w*.36,0,cold?0xa3ccdc:coal)
      if(i!==1)limb(elbow,p(.5,.55+i*.13,a-.3),w*.28,0,bark)
      limb(p(.028,.16),p(.27,-.06,a),w*.71,0,bark)
    }
  }
  function fracture(x,z,angle,length,cold){
    const w=cold?.13:.23
    function ridge(a,b){
      const u=x+cos(angle)*a+sin(angle)*b,v=z+sin(angle)*a-cos(angle)*b
      return [u,ground(u,v)+.09,v]
    }
    let l=ridge(0,0),r=l
    for(let i=1;i<=8;i++){
      const t=i/8,drift=(rand()-.5)*1.14,width=sin(t*Math.PI)*w
      const a=ridge(t*length,drift-width),b=ridge(t*length,drift+width)
      quad(cold?ice:i%3?fire:lava,l,r,b,a)
      if(i===4||i===6)tri(cold?snow:fire,a,b,ridge((t+.19)*length,drift+(i===4?1.87:-1.6)))
      l=a;r=b
    }
  }

  // The three ice arches span roads. The faceted soffit, low icicles and
  // broken ice shelves use the measured heights of their own two supports.
  for(const [x,z,d] of arches){
    const h=Math.max(ground(x-d,z),ground(x+d,z),ground(x,z))
    for(const s of sides){
      start('Glacial pier')
      const u=x+s*d,y=ground(u,z)
      shard(u,y-2,z,3.82,h-y+29,-s*1.1,.5,true)
      shard(u+s*3.4,y-1,z-1,2.73,h-y+19,s*4.4,-2,true)
      shard(u+s*2,y-1,z+2.4,2,h-y+16,s*3.2,2.1,true)
      for(let i=0;i<4;i++)shard(u+s*(4+rand()*5),y-2,z+rand()*6-3,1.4,6+rand()*6,s*3,1,true)
    }
    start('Glacier vault')
    const arc=(i,q,f)=>{
      const a=i*Math.PI/18
      return [x+(d+q)*cos(a),h+6+(11+q)*sin(a),z+f*(2.3+q*.2)]
    }
    for(let j=0;j<18;j++){
      const a=arc(j,-2,1),b=arc(j+1,-2,1),c=arc(j+1,2,1),e=arc(j,2,1)
      quad(blue,a,b,arc(j+1,-2,-1),arc(j,-2,-1))
      quad(snow,e,c,arc(j+1,2,-1),arc(j,2,-1))
      for(const s of sides){
        tri(rime[j%5],arc(j,-2,s),arc(j+1,-2,s),arc(j+1,2,s))
        tri(rime[(j+2)%5],arc(j,-2,s),arc(j+1,2,s),arc(j,2,s))
      }
      if(j%3!==0)limb(a,[a[0]+.13,a[1]-1.4-rand()*3,a[2]-.25],.54,0,ice,5)
      if(j%2===0)shard(e[0],e[1]-1,z,1.34,4+rand()*5,cos(j*.18)*2,-1,true)
    }
  }
  for(const [x,z] of iceNeedles){
    start('Blue ice cathedral')
    const y=ground(x,z),h=30+rand()*22
    shard(x,y-2,z,4.96,h,3.3,-1,true,8)
    for(let j=0;j<9;j++){
      const a=j*tau/9,r=4.35+rand()*4,u=x+r*cos(a),v=z+r*sin(a)
      shard(u,ground(u,v)-2,v,1.73+rand()*1.37,h*(.31+.42*rand()),6*cos(a),6*sin(a),true)
    }
    for(let j=0;j<5;j++)fracture(x,z,j*tau/5,11+rand()*9,true)
  }

  // Giant horned skulls, broken jaws, paired ribs and an articulated spine.
  for(const [x,z,s] of carcasses){
    start('Wyrm ossuary')
    const y=ground(x,z),p=(a,b,d)=>[x+a,y+b,z+d*s]
    post(bone,x,y+1.6,z,3.55,4.6,.82,8)
    post(ivory,x,y+4.1,z,2.98,1.42,.49,8)
    box(bone,...p(0,1,3.95),3.5,1.45,5.8)
    box(ivory,...p(0,2.63,3.9),3.84,1.13,5.07)
    for(const k of sides){
      box(coal,...p(k*1.65,3.51,2.32),1.41,1.31,1.21,k*s*.39)
      beam(ivory,p(k*.64,4.19,2.89),p(k*2.97,4.91,1.99),.56)
      limb(p(k*2.2,3.8,-.1),p(k*5.52,6.47,-3.1),1.02,.66,ivory,6)
      limb(p(k*5.52,6.47,-3.1),p(k*6.91,10,-5.7),.66,0,bone,6)
      for(let i=0;i<6;i++)limb(p(k*1.78,2.3,3+i*.56),p(k*1.95,i===4?.28:1.04,3+i*.59),.25,0,ivory)
    }
    let prior=p(0,1.6,-2)
    for(let j=0;j<10;j++){
      const t=4.5+j*2.57,u=x+2.4*sin(j*.43),v=z-t*s,b=ground(u,v)+.55
      const joint=[u,b,v]
      limb(prior,joint,.51,.49,bone,5);prior=joint
      post(ivory,u,b,v,.96,1.28,.7,6)
      limb(joint,[u,b+2.48,v-s*.76],.52,0,bone)
      if(j>6)continue
      const radius=4.4+1.8*sin(j*.59)
      for(const k of sides){
        const tip=[u+k*radius,b+1.62,v],bend=[u+k*radius*.86,b+5.5,v-s*.52]
        limb(joint,tip,.46,.39,bone,5)
        if((j===1&&k===1)||(j===4&&k===-1))continue
        limb(tip,bend,.42,.33,ivory,5)
        limb(bend,[u+k*radius*.34,b+7.6,v-s],.34,0,ivory,5)
      }
    }
  }
  for(const [x,z] of burntSpires){
    start('Charred watch')
    const y=ground(x,z),h=17+rand()*19
    post(coal,x,y+2,z,5.02,7,.77,8)
    post(slate,x,y+h*.5+2.5,z,3.93,h-4,.73,8)
    for(const band of [5.4,h*.61,h-.61]){
      const r=band<6?4.25:3.59
      post(iron,x,y+band,z,r,1.13,1,8)
      post(rust,x,y+band+.64,z,r+.06,.21,1,8)
    }
    for(let j=0;j<8;j++){
      const a=j*tau/8,c=cos(a),s=sin(a)
      shard(x+3.16*c,y+h-1,z+3.16*s,1.67,3+rand()*9,c*2,s*2,false)
      if(j%2)continue
      shard(x+c*4,y-2,z+s*4,2.12,h*.69,c*1.43,s*1.43,false)
      fracture(x,z,a+.4,18,false)
    }
    for(let i=0;i<6;i++)shard(x+rand()*2-1,y+h-1,z+rand()*2-1,1,4+rand()*6,rand()*2-1,1,false)
    post(fire,x,y+h+.38,z,2.57,.31,1,8)
  }

  // Extensive but sparse windfall. Keep paths, the destination and the
  // authored silhouettes clear. Each 53 by 50 area is one culling batch.
  const camps=northernSites(new Set())
  for(let row=0;row<8;row++)for(let col=0;col<16;col++){
    const cold=row<4
    let started=false
    for(let j=0;j<12;j++){
      const x=-425+(col+.13+.74*rand())*850/16,z=-1120-(row+.15+.7*rand())*50
      if(Math.abs(x)<8||Math.abs(Math.abs(x)-210)<8||Math.abs(x)<37&&z< -1450||
        Math.hypot(x-355,z+1270)<25||camps.some(p=>(x-p.x)**2+(z-p.z)**2<10)||
        northFootprints.some(([u,v,r])=>(x-u)**2+(z-v)**2<(r+5)**2))continue
      if(!started){start('North landscape');started=true}
      const y=ground(x,z)
      if(j<(cold?1:3))snag(x,z,4.6+rand()*6.8,cold)
      else if(j<6){
        if(!cold&&j===4)fracture(x,z,rand()*tau,5+rand()*3,false)
        else shard(x,y-.72,z,.53+rand(),1.6+rand()*(cold?6:2.2),rand()*1.6-.8,.41,cold,5)
      }else{
        const a=rand()*tau,h=.22+rand()*.56
        const b=[x+cos(a)*2.87,y+h*.4,z+sin(a)*2.87]
        limb([x,y-.13,z],b,h*.51,0,cold?0xb8d9eb:slate)
      }
    }
  }

  // Icefall. Two glacial wings rise from the edge of the clear landing.
  // Faceted diamonds and a suspended crystal crown frame the live effect.
  const ix=355,iz=-1270,iy=ground(ix,iz)
  for(const s of sides){
    start('Icefall wing')
    for(let i=0;i<5;i++){
      const x=ix+s*(24.6+i*1.51),z=iz+(i-2)*3.36
      shard(x,ground(x,z)-2,z,3.61,25+11*sin(i*.78),-s*(8+i),-3,true)
    }
    const shoulder=[ix+s*25.7,iy+4.5,iz],elbow=[ix+s*12.2,iy+11.6,iz]
    limb(shoulder,elbow,3.18,2.45,blue,7)
    limb(elbow,[ix+s*9.5,iy+18.8,iz],2.47,1.31,ice,7)
    for(const f of sides){
      const p=(a,b,d)=>[ix+s*a,iy+b,iz+f*d]
      tri(snow,p(9.15,5.2,.4),p(11.2,15.4,2.91),p(14.4,10.3,2.2))
      tri(ice,p(9.15,5.2,.4),p(14.4,10.3,2.2),p(22.2,5.9,1.6))
      for(let i=0;i<5;i++){
        const a=12.65+i*2.03,h=17.1-i*1.5
        tri(i%2?ice:snow,p(a,h,2.1),p(a+1.88,h-1.37,2.2),p(a+5.5,h+10.7,1.6))
      }
    }
  }
  start('Icefall crown')
  const crown=(i,r,d)=>[ix+sin(i*tau/32)*(8.6+r),iy+10.2+cos(i*tau/32)*(10.2+r),iz+d]
  for(let i=-8;i<8;i++){
    quad(blue,crown(i,0,-1),crown(i+1,0,-1),crown(i+1,0,1),crown(i,0,1))
    for(const f of sides){
      quad(rime[(i+10)%5],crown(i,0,f),crown(i+1,0,f),crown(i+1,2,f),crown(i,2,f))
      tri(i%2?ice:snow,crown(i,2,f),crown(i+1,2,f),crown(i+.5,i%2?4:6.8,0))
      quad(snow,crown(i,.18,f*1.05),crown(i+1,.18,f*1.05),crown(i+1,.43,f*1.05),crown(i,.43,f*1.05))
    }
  }
  shard(ix,iy+22,iz,2.37,11,0,-.43,true,8)
  // Last gate. A broken black sun rises over the aperture. Both faces
  // surround the live portal plane without placing stone on its threshold.
  const z=-1490,y=ground(0,z)
  for(const s of sides){
    start('Black sun bastion')
    const x=s*13.6
    limb([s*25,y+6.1,z],[x,y+7.5,z],3.18,4.12,coal,8)
    post(slate,x,y+13,z,4.34,17,.76,8)
    for(const [h,r] of [[4.32,4.85],[6.1,4.48],[17.3,3.89],[21.42,4.51]]){
      post(iron,x,y+h,z,r,1.06,1,8)
      post(brass,x,y+h+.61,z,r,.19,1,8)
    }
    shard(x,y+21,z,4.33,21.3,s*3.9,-2,false,8)
    for(const f of sides){
      shard(s*25,y-1,z+f*11.7,3.92,29,-s*6.34,-f*3.22,false)
      limb([s*25,y+5.4,z+f*11.7],[s*24,y+6.1,z],3.26,2.84,coal,7)
      const p=(a,b,d)=>[x+a,y+b,z+f*d]
      for(const [r,t,d,c] of [[2.41,6.71,4.61,brass],[2.07,6.1,4.67,coal],[1.2,4.4,4.74,fire]])
        quad(c,p(0,12-t,d),p(-r,12,d),p(0,12+t,d),p(r,12,d))
      tri(lava,p(0,7.61,4.82),p(1.2,12,4.82),p(0,16.4,4.82))
      for(let i=0;i<3;i++){
        const u=s*(23.7+3.5*i),v=z+f*(13.5+3*i)
        shard(u,ground(u,v)-1,v,2.83-i*.3,19-i*4,s*4,f*2,false)
      }
    }
  }
  start('Black sun corona')
  const rim=(i,r,d)=>[sin(i*tau/40)*(8.45+r),y+10.2+cos(i*tau/40)*(10.12+r),z+d]
  for(let i=-12;i<12;i++){
    quad(iron,rim(i,0,-1.35),rim(i+1,0,-1.35),rim(i+1,0,1.35),rim(i,0,1.35))
    quad(slate,rim(i,3,-1.35),rim(i+1,3,-1.35),rim(i+1,3,1.35),rim(i,3,1.35))
    for(const f of sides){
      const d=f*1.35
      for(const [a,b,c] of [[0,.27,brass],[.27,.67,coal],[.67,.85,fire],[.85,2.7,basalt[(i+15)%5]],[2.7,3,rust]])
        quad(c,rim(i,a,d),rim(i+1,a,d),rim(i+1,b,d),rim(i,b,d))
      const tip=rim(i+.5,i%2?5.4:8.52,0)
      tri(i%2?slate:iron,rim(i,2.82,d),rim(i+1,2.82,d),tip)
      tri(brass,rim(i+.32,1.68,d+f*.06),rim(i+.68,1.68,d+f*.06),rim(i+.5,2.54,d+f*.06))
    }
  }
  for(const f of sides){
    const p=(a,h,d)=>[a,y+h,z+f*d]
    for(const [w,h,d,c] of [[4,6.3,1.7,brass],[3.59,5.69,1.8,coal],[2.48,4.3,1.9,fire]]){
      quad(c,p(-w,26.7,d),p(0,26.7+h,d),p(w,26.7,d),p(0,26.7-h,d))
    }
    quad(lava,p(-.49,26.7,2),p(0,29.66,2),p(.49,26.7,2),p(0,23.74,2))
  }
}
