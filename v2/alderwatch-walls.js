import {CASTLE_SCALE,WALL_X,WALL_END,POSTERN_Z,POSTERN_HALF} from './duel-venue.js'
// The north curtain follows the Wilderness boundary. The south gate follows
// the single crossing at z=72. Keep the public promenade and sand at grade.
export function buildRamparts({box,tri,quad,post,section}){
  const slate=0x47475b,ash=0x817983,stone=0xb3a39c,light=0xdac6a9,
    trim=0xf2d9ac,ink=0x252c44,blue=0x385477,sky=0x577899,
    gold=0xe8ac4d,silk=0xffdb7d,red=0xa2213c,teal=0x096975
  const sides=[-1,1],pi=Math.PI
  let number=0,duel=false
  const start=name=>section('Alderwatch • '+name+' '+(++number),duel)

  // Arched lancets sit on flat facets. A single inset plane carries the
  // glass and tracery, without extra transparent materials or lights.
  function lancet(x,y,z,angle,w,h,lit){
    const sn=Math.sin(angle),cs=Math.cos(angle)
    const at=(u,v,d)=>[x+u*cs+d*sn,y+v,z-u*sn+d*cs]
    function arch(c,a,b,f,d){
      quad(c,at(-a,b,d),at(a,b,d),at(a,f,d),at(-a,f,d))
      tri(c,at(-a,f,d),at(a,f,d),at(0,f+a*1.32,d))
    }
    if(duel)arch(gold,w*.74,-.28,h+.12,.008)
    arch(light,w*.64,-.13,h,.015)
    arch(ink,w*.5,0,h-.04,.04)
    arch(lit?0xffbc61:blue,w*.32,.15,h-.1,.065)
    quad(ink,at(-.045,.07,.08),at(.045,.07,.08),at(.045,h,.08),at(-.045,h,.08))
  }

  function streamer(x,y,z,s,c){
    post(gold,x,y+s*1.32,z,.071*s,2.8*s)
    post(silk,x,y+2.87*s,z,.18*s,.52*s,0,6)
    const p=(u,v,d)=>[x+u*s,y+v*s,z+d*s]
    quad(c,p(0,2.61,0),p(1.63,2.43,.42),p(1.63,1.29,.42),p(0,1.52,0))
    for(const k of sides)tri(c,p(1.63,2.43,.42),p(1.63,1.29,.42),p(3.35,1.83+.47*k,-.22))
    for(const k of sides)tri(silk,p(.21,2.4,.06+k*.04),p(1.24,1.94,.32+k*.04),p(.21,1.69,.06+k*.04))
  }

  // Graduated corbels and two slopes of slate give each tower a distinct
  // silhouette. Gate turrets spring from the wall above head height.
  function tower(x,z,r,h,spire,base=0){
    start('Watchtower')
    const band=(c,y,height,a,b=a)=>post(c,x,y+height/2,z,r*a,height,b/a,8)
    if(base){
      band(ash,base,1.65,.43,1.03)
      band(light,base+1.65,.31,1.055)
    }else{
      band(ash,-1,2.9,1.14,1.02)
      band(light,1.9,.32,1.07)
    }
    const foot=base?base+1.96:2.22
    // Flare the upper drums above the lane. Keep the foundations clear
    // of the promenade and the approach to the side doors.
    if(duel){
      const shoulder=h*.32
      band(stone,foot,shoulder-foot,1)
      band(ash,shoulder,2,1,1.32)
      band(trim,shoulder+2,.56,1.36)
      band(gold,shoulder+2.56,.23,1.35)
      r*=1.29
      band(stone,shoulder+2.79,h-shoulder-2.79,1)
      band(gold,h-10.2,.26,1.065)
      band(trim,h-10,.76,1.09)
    }else band(stone,foot,h-foot,1)
    if(!duel)band(light,h-4.72,.28,1.034)
    band(ash,h-.85,.65,1,1.14)
    band(trim,h-.2,.36,1.155)
    band(slate,h+.16,.34,1.12)
    for(let i=0;i<8;i++){
      const a=(i+.5)*pi/4,s=Math.sin(a),c=Math.cos(a)
      if(duel){
        const px=x+s*r*.924,pz=z+c*r*.924
        lancet(px,h-8.4,pz,a,r*.41,4.65,true)
        lancet(px,h*.32+4.2,pz,a,r*.48,h*.68-17.6,true)
        const b=i*pi/4
        box(trim,x+Math.sin(b)*r,h*.66-3,z+Math.cos(b)*r,.45,h*.68-13,.48,b)
      }else lancet(x+s*r*.924,h-3.93,z+c*r*.924,a,r*.31,2.01,i%3!==1)
      for(let level=h-9.25;!duel&&level>foot+1;level-=8)
        lancet(x+s*r*.924,level,z+c*r*.924,a,r*.24,1.4,false)
      if(!spire&&(!duel||(z===72?c<0:s*x>0)))box(light,x+s*r,h+.97,z+c*r,r*.45,1.08,r*.31,a)
    }
    if(spire){
      band(ink,h+.5,.29,1.29)
      band(blue,h+.79,spire*.29,1.29,.78)
      band(sky,h+.79+spire*.29,.2,.83,.8)
      band(blue,h+.99+spire*.29,spire*.62,.8,.18)
      band(gold,h+.99+spire*.91,.24,.21)
      band(ink,h+1.23+spire*.91,spire*.21,.23,.025)
      if(duel){
        band(gold,h+.74,.18,1.3)
        band(gold,h+.95+spire*.29,.19,.84)
        for(let i=0;i<8;i++){
          const a=i*pi/4
          const rib=(u,y,d)=>[x+r*u*Math.sin(a)+d*Math.cos(a),y,z+r*u*Math.cos(a)-d*Math.sin(a)]
          const e=h+.79,m=e+spire*.29,f=m+.2+spire*.62
          for(const [a,b,c,d] of [[1.3,e,.8,m],[.81,m,.19,f]])
            quad(gold,rib(a,b,-.073),rib(a,b,.073),rib(c,d,.073),rib(c,d,-.073))
        }
      }
      streamer(x,h+1.2+spire*1.12,z,r*.37,duel?(x<0?red:teal):(x<0?teal:red))
    }
  }

  // Repeating bays are grouped by run, so the camera can remove the
  // individual stretch between the player and the eye.
  function curtain(x,z,u,v,h,depth=1.45){
    const vertical=x===u,length=Math.abs(vertical?v-z:u-x)
    const count=Math.ceil(length/(duel?6/CASTLE_SCALE:24))
    for(let n=0;n<count;n++){
      start('Curtain wall')
      const w=length/count,cx=x+(u-x)*(n+.5)/count,cz=z+(v-z)*(n+.5)/count
      function block(c,t,y,width,height,d){
        if(vertical)box(c,cx,y,cz+t,d,height,width)
        else box(c,cx+t,y,cz,width,height,d)
      }
      block(stone,0,(h-1)/2,w,h+1,depth)
      block(ash,0,.45,w,1.05,depth+.14)
      block(light,0,1.08,w,.26,depth+.23)
      block(ash,0,h-.61,w,.44,depth+.36)
      block(trim,0,h-.27,w,.29,depth+.57)
      block(slate,0,h-.035,w,.18,depth+.39)
      // Stagger the exposed stones on the gate and the lower courses.
      // Paint only individual faces. The masonry behind them is continuous.
      const stonework=[0xa89b98,0xbcaea3,0xb8a699,0xc2b1a3]
      const rows=duel?Math.floor((h-2)/.64):4
      for(let row=0;row<rows;row++){
        for(let j=0;j<Math.floor(w/1.44);j++){
          if((j+row*3+n)%5>1)continue
          const a=-w/2+j*1.44+(row%2)*.63,b=Math.min(w/2,a+1.39)
          const y=1.26+row*.64
          for(const face of sides){
            const d=face*(depth*.5+.012)
            const p=(u,t)=>vertical?[cx+d,t,cz+u]:[cx+u,t,cz+d]
            quad(stonework[(row+j*3+n)%4],p(a,y),p(b,y),p(b,y+.59),p(a,y+.59))
          }
        }
      }
      const bays=Math.max(1,Math.round(w/5.7)),span=w/bays
      for(let i=0;i<bays;i++){
        const t=(i+.5)*span-w/2
        block(light,t,h*.51,.61,h-.65,depth+.31)
        block(ash,t,h-.99,.92,.37,depth+.52)
        block(slate,t-span*.32,h-2.21,.24,1.09,depth+.05)
        block(slate,t+span*.32,h-2.21,.24,1.09,depth+.05)
        // Carry the buttress line through the parapet.
        for(let j=-1;j<=1;j++){
          const height=j?1.04:duel?1.96:1.42
          block(j?light:trim,t+j*span/3,h+height/2+.01,span*(j?.18:.23),height,depth+(j?.15:.31))
        }
      }
    }
  }

  // Outer enceinte. The older market gallery remains visible inside it.
  start('North sluice')
  // Carry the battlements over the channel while leaving the cart gate clear.
  box(ash,9.9,3.7,0,3.1,4.0,1.26)
  for(const x of [8.51,11.24])box(stone,x,.93,0,.38,1.9,1.38)
  for(const face of [-1,1]){
    for(let i=-6;i<=6;i++)box(ink,9.88+i*.19,.84,face*.48,.078,1.74,.11)
    for(const y of [.38,1.25])box(slate,9.88,y,face*.55,2.52,.13,.11)
    for(const y of [1.8,4.94,5.64])box(trim,9.88,y,face*.63,3.1,.21,.24)
    // Flush staggered ashlar leaves the grate recessed beneath its lintel.
    const blocks=[0x998e89,0xaea39c,0xbcae9f,0xa39792,0xc1b5a8]
    for(let row=0;row<6;row++)for(let j=0;j<3+(row%2);j++){
      const x=8.38+j-.5*(row%2),y=1.93+row*.48
      const at=(u,v)=>[Math.max(8.38,Math.min(11.38,x+u)),y+v,face*.65]
      quad(blocks[(j*2+row*3)%5],at(.015,0),at(.985,0),at(.985,.45),at(.015,.45))
    }
  }
  // Continuous gatehouse shoulders. The east shoulder spans the grated sluice.
  box(stone,9.88,7.08,0,3.32,3.04,1.32)
  box(trim,9.88,8.55,0,3.42,.32,1.58)
  // Narrow lights mark the room over the sluice from either bank.
  for(const face of sides){
    for(const x of [9.16,9.88,10.6])lancet(x,6.26,face*.677,face===1?0:pi,.39,1.54,x===9.88)
    box(ash,9.88,6.01,face*.69,2.6,.11,.22)
    box(trim,9.88,6.1,face*.71,2.74,.09,.23)
  }
  for(let i=0;i<3;i++)box(stone,8.86+i,9,0,.62,.78,1.18)
  curtain(-77,0,-15,0,5.6,.36)
  curtain(15,0,109.4,0,5.6,.36)
  curtain(-15,0,-6.45,0,8.6)
  curtain(11.14,0,15,0,8.6)

  start('North portcullis')
  // The sun standard belongs to the tower bank so it cuts away with the stone.
  for(const side of sides){
    tower(side*6.45,0,2,14.5,5.5)
    const x=side*6.45
    box(ink,x,7.85,2.14,2.53,.12,.14)
    for(const k of sides)box(gold,x+k*1.23,7.85,2.14,.15,.22,.22)
    const at=(u,v,d=0)=>[x+u,v,2.16+d-.08*Math.abs(u)]
    for(const [c,w,d] of [[gold,1,0],[0x142f65,.924,.018]]){
      for(const k of sides){
        quad(k===1&&d?0x214582:c,at(0,7.8,d),at(w*k,7.8,d),at(w*k,4.67,d),at(0,4.67-w,d))
      }
    }
    for(let i=0;i<8;i++){
      const a=i*pi/4,r=i%2?.53:i%4?.77:1.29
      const ray=(angle,len)=>at(Math.sin(angle)*len,5.98+Math.cos(angle)*len,.058)
      const tip=ray(a,r),center=ray(a,0)
      tri(silk,center,ray(a-.4,.18),tip)
      tri(gold,center,tip,ray(a+.4,.18))
    }
  }
  start('North portcullis')
  // Preserve the 8.2-unit navigation lane. The iron teeth stop at 75% of the opening.
  for(const side of sides){
    // Recess the mortar behind the 4.10 jamb plane on both sides.
    box(ash,side*5.34,4.5,0,2.32,11,2.72)
    const x=side*4.55
    box(ink,x,3.49,1.69,.13,.15,.56)
    post(ink,x,3.69,1.97,.33,.21,.18,6)
    post(0xffcd59,x,3.24,1.97,.19,.69,1.31,6)
    post(ink,x,2.86,1.97,.26,.1,1,6)
    for(const k of sides)box(ink,x+.16*k,3.24,2.1,.038,.72,.038)
    for(let i=0;i<10;i++)box(i%2?stone:light,side*4.54,i+.48,0,.88,.96,2.94)
  }
  box(ash,0,12,0,11,4,3)
  for(const y of [10.12,13.65,14])box(y===13.65?gold:light,0,y,0,11.1,.25,3.34)
  for(let i=-4;i<=4;i++){
    const height=i===0?1.82:i%2?1:1.34
    box(i%2?stone:trim,i*1.18,14.08+height/2,0,i%2?.73:.91,height,3)
  }
  for(const face of sides){
    for(let i=-2;i<=2;i++)lancet(i*1.84,10.78,face*1.52,face===1?0:pi,.56,1.65,i%2===0)
    // Stone voussoirs follow the shallow arch on both approaches.
    for(let i=0;i<16;i++){
      const edge=(j,r)=>[r*Math.cos(pi*j/16),8.35+(r-2.45)*Math.sin(pi*j/16),face*1.56]
      const a=edge(i,4.1),b=edge(i+1,4.1)
      quad(ash,a,b,[b[0],10.2,b[2]],[a[0],10.2,a[2]])
      const rim=(j,r)=>{const v=edge(j,r);v[2]=face*1.71;return v}
      const crest=i===7||i===8
      const outer=crest?4.79:4.58
      quad(crest?trim:i%2?light:stone,rim(i+.018,4.1),rim(i+.982,4.1),rim(i+.982,outer),rim(i+.018,outer))
      if(face===1)quad(slate,a,b,[b[0],b[1],-b[2]],[a[0],a[1],-a[2]])
    }
  }
  for(let i=-7;i<=7;i++){
    const x=i*.545
    box(ink,x,9.1,0,.145,2.4,.19)
    post(slate,x,7.72,0,.012,.44,14,4)
    for(const face of sides)for(const y of [8.2,9.28])
      box(gold,x,y,face*.177,.142,.142,.07,0,pi/4)
  }
  for(const y of [8.2,9.28])box(slate,0,y,0,8.32,.21,.32)
  curtain(-77,0,-77,34,6.25)
  curtain(-77,34,-29.4,34,6.25)
  curtain(-29.4,34,-29.4,72,6.25)
  curtain(109.4,0,109.4,72,6.25)
  for(const [x,z] of [[-77,34],[-31,35],[-31,54],[111.1,39]])
    tower(x,z,2.55,9.15,0)
  for(const x of [-74,-38,-15,15,44,75,108])tower(x,0,2.29,10.6,4.4,2.55)

  // Scale the plan about the town entrance, leaving heights and the town intact.
  const scale=CASTLE_SCALE,station=z=>72+(z-72)*scale
  const point=([x,y,z])=>[x*scale,y,station(z)]
  const primitive={box,post,tri,quad}
  box=(c,x,y,z,w,h,d,...args)=>primitive.box(c,x*scale,y,station(z),w*scale,h,d*scale,...args)
  post=(c,x,y,z,r,h,...args)=>primitive.post(c,x*scale,y,station(z),r*scale,h,...args)
  tri=(c,...points)=>primitive.tri(c,...points.map(point))
  quad=(c,...points)=>primitive.quad(c,...points.map(point))
  const halfWidth=WALL_X/scale,back=72+(WALL_END-72)/scale
  const door=72+(POSTERN_Z-72)/scale,halfDoor=POSTERN_HALF/scale
  duel=true
  for(const k of sides){
    const x=k*halfWidth
    curtain(x,72,x,door-halfDoor,34.5,2.3)
    curtain(x,door+halfDoor,x,back,34.5,2.3)
    start('Postern')
    box(stone,x,22.5,door,2.3,24,halfDoor*2)
    for(const y of [10.5,33.9,34.4])box(trim,x,y,door,2.87,.4,halfDoor*2+.4)
    for(let j=-3;j<=3;j++)box(light,x,35.03,door+j*2,2.45,1.04,1)
    // Recessed guard windows above the postern. Retain the entire clear span.
    for(const face of sides){
      for(let j=-2;j<=2;j++){
        const center=door+j*2.7
        lancet(x+face*1.18,17.4,center,face*pi/2,1.24,8.45,j%2===0)
        box(ash,x+face*1.21,16.74,center,.24,.47,1.98)
        box(trim,x+face*1.25,17.02,center,.32,.17,2.12)
      }
    }
    curtain(0,back,x,back,35.5,2.3)
    tower(k*(halfWidth-2),77.25,5.26,57.9,21)
    for(const z of [99,146])tower(x,z,4.38,36.5,0)
    tower(k*(halfWidth-2),back-2,5.26,61,21)
    tower(k*30,back+1,4.2,50,18)
  }
  tower(0,back+2,7,58,21)

  // The central sun and lancets are repeated on the inner face of the gate.
  const z=72,r=5.5,spring=14,cap=41
  const lapis=0x10366c,midnight=0x092342
  function banner(x,y,w,h,f,d,c){
    const p=(u,v,t=0)=>[x+u*w,y-v*h,z+f*(d+t)]
    box(gold,x,y,z+f*d,w*1.26,.32,.36)
    for(const a of sides){
      quad(c,p(0,0,.16),p(a*.5,0),p(a*.5,.83),p(0,1,.16))
      quad(gold,p(a*.43,0,.07),p(a*.46,0,.07),p(a*.46,.82,.07),p(a*.43,.83,.07))
    }
    // Pleated silk, woven borders and a sixteen-ray solar badge.
    for(const k of sides){
      quad(midnight,p(.3*k,0,.09),p(.38*k,0,.06),p(.38*k,.86,.06),p(.3*k,.89,.09))
      quad(gold,p(0,.96,.19),p(.46*k,.81,.05),p(.46*k,.83,.05),p(0,.99,.19))
    }
    const ray=(j,r,t)=>p(Math.cos(j*pi/16)*r,.42+Math.sin(j*pi/16)*r*w*scale/h,t)
    for(let j=0;j<32;j++){
      const tip=i=>ray(i,i%2?.138:i%4?.248:.367,.225)
      tri(j%2?gold:silk,tip(j),tip(j+1),p(0,.42,.36))
      tri(0xffdc83,ray(j,.116,.29),ray(j+1,.116,.29),p(0,.42,.39))
    }
  }
  for(const k of sides){
    curtain(k*16,z,k*halfWidth,z,31.8,2.3)
    tower(k*21,z,6.1,51,18,3.29)
    tower(k*36,z,3.8,36.5,0,3.29)
    tower(k*52,z,4.8,47,15,3.29)
    start('Gate jamb')
    box(stone,k*10.75,cap/2,z,10.5,cap,2.3)
    for(const x of [6.45,14.6]){
      box(light,k*x,10,z,1.46,20,2.55)
      for(const y of [.7,2.1,18.3,19.4])box(trim,k*x,y,z,1.84,.78,2.59)
      box(gold,k*x,18.88,z,1.77,.24,2.6)
    }
    for(const f of sides){
      const a=f<0?pi:0
      lancet(k*11.1,24,z+f*1.15,a,5.2,10,true)
      banner(k*10.7,18.7,4.7,15.5,f,1.65,lapis)
      // Deep piers flank the original clear span. Recessed joints catch light.
      for(const [x,w,d] of [[5.85,.68,1.79],[6.68,.88,2.05],[7.48,.64,1.86]]){
        for(let j=0;j<11;j++)
          box([0xcbb592,0xbda786,0xdbc5a1][(j+Math.floor(x))%3],k*x,(j+.5)*spring/11,z+f*(d+1.1)/2,w-.025,spring/11-.035,d-1.1)
        for(const [y,h,c,lip] of [[.4,.8,ash,.08],[.94,.22,trim,.13],[1.13,.13,gold,.06],[13.29,.22,ash,.06],[13.55,.29,trim,.12],[13.83,.16,gold,.15]])
          box(c,k*x,y,z+f*(d+.02),w,h,lip+.1)
      }
      const lx=k*7.46,lz=z+f*2.36
      box(ink,lx,5.26,z+f*2,.25,.25,.78)
      for(const [y,r,h,t,c] of [[5.42,.29,.32,1.6,ink],[5.65,.46,.14,1,gold],[6.22,.35,1.03,1,0xffcf73],[6.8,.47,.15,1,gold],[7.06,.5,.44,.16,midnight],[7.38,.11,.28,0,silk]])
        post(c,lx,y,lz,r,h,t,8)
      for(let j=0;j<6;j++)post(ink,lx+.36*Math.cos(j*pi/3),6.22,lz+.36*Math.sin(j*pi/3),.035,1.12,1,5)
    }
    for(const y of [21,22.2]){
      box(trim,k*12,y,z,9,.73,3.7)
      box(gold,k*12,y+.44,z,9,.16,3.75)
    }
  }
  for(const k of sides)for(const x of [29,44,59])for(const f of sides){
    start('Silk standard')
    banner(k*x,30,7.7,22,f,2.14,lapis)
  }
  start('Gate vault')
  const arch=(i,a,d)=>[Math.cos(i*pi/32)*a,spring+Math.sin(i*pi/32)*a,z+d]
  // Build the curved soffit and the solid spandrels up to the battlements.
  for(let i=0;i<32;i++){
    quad(ash,arch(i,r,-1.15),arch(i+1,r,-1.15),arch(i+1,r,1.15),arch(i,r,1.15))
    for(const f of sides){
      // Stepped archivolts with bronze returns and a projecting keystone.
      for(const [lo,hi,depth,c] of [[r,5.8,1.82,trim],[5.8,6.02,1.91,gold],[6.02,6.24,1.8,ash],[6.24,7.14,2.05,i%3?light:trim],[7.14,7.27,2.12,gold],[7.27,7.78,1.89,stone]]){
        const d=f*(depth+(i===15||i===16?.16:0))
        const u=i+.018,v=i+.982
        quad(c,arch(u,lo,d),arch(v,lo,d),arch(v,hi,d),arch(u,hi,d))
        for(const radius of [lo,hi])
          quad(ash,arch(u,radius,d),arch(v,radius,d),arch(v,radius,f*1.15),arch(u,radius,f*1.15))
      }
      const p=arch(i,r,f*1.15),q=arch(i+1,r,f*1.15)
      quad(stone,p,q,[q[0],cap,q[2]],[p[0],cap,p[2]])
      for(const [a,b,d,c] of [[r,5.82,1.65,gold],[5.82,7.45,1.56,i%2?trim:light],[7.45,7.78,1.7,gold],[7.78,8.47,1.52,light]])
        quad(c,arch(i,a,f*d),arch(i+1,a,f*d),arch(i+1,b,f*d),arch(i,b,f*d))
    }
  }
  box(trim,0,cap,z,32.5,.83,3.5)
  box(gold,0,cap-.63,z,32.3,.32,3.34)
  for(let i=-5;i<=5;i++){
    const height=i===0?3.82:i%2?2:2.74
    box(i%2?light:trim,i*2.91,cap+.37+height/2,z,i%2?1.54:1.98,height,3.19)
  }
  for(const f of sides){
    const sun=(i,r,d)=>[Math.sin(i*pi/16)*r,31+Math.cos(i*pi/16)*r,z+f*d]
    for(let i=0;i<32;i++){
      tri(ink,sun(i,7.44,1.42),sun(i+1,7.44,1.42),sun(0,0,1.42))
      for(const [a,b,c] of [[7.44,7.77,gold],[7.77,8.18,trim]])
        quad(c,sun(i,a,1.5),sun(i+1,a,1.5),sun(i+1,b,1.5),sun(i,b,1.5))
      const spike=j=>sun(j,j%2?3.1:j%4?5.15:j%8?6.31:7.26,1.79)
      tri(i%2?gold:silk,spike(i),spike(i+1),sun(0,0,2.8))
      tri(i%4<2?lapis:0x285c98,sun(i,2.3,2.83),sun(i+1,2.3,2.83),sun(0,0,3.7))
    }
    for(let i=0;i<4;i++)
      tri(i%2?gold:silk,sun(8*i,2.17,3.7),sun(8*i+8,2.17,3.7),sun(0,0,4.72))
  }
}
