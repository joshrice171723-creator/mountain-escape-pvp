/** Each monument stands on a five-pace square of solid ground.
 * Front is local +Z. The visitor sees the face from the central aisle. */
export function monument(key,{put,box,disc,beam,rand,skull,coins}){
  const dark=0x25272a, basalt=0x393c42, silver=0xa3a699, brass=0xc49551, gold=0xefbc60
  const oak=0x64412d, oak2=0x885436, red=0x942f37, jade=0x347879, ivory=0xd8c59c
  const sun=0xffa044, ice=0x79ffff, sides=[-1,1], pi=Math.PI
  const ring=(c,x,y,z,r,pitch=0,yaw=0)=>put('hoop',c,x,y,z,r,r,r,0,pitch,yaw)
  const jewel=(c,x,y,z,r,h)=>put('gem',c,x,y,z,r,h,r)
  const ball=(...a)=>put('orb',...a)
  function chain(a,b,n){
    for(let i=0;i<=n;i++){
      const t=i/n,[x,y,z]=a.map((v,j)=>v+(b[j]-v)*t)
      put('link',i%3?brass:dark,x,y,z,.091,.15,.091,0,0,(i%2)*1.16)
    }
  }
  if(key==='thieves'){
    // A patched wine-coloured shelter over the fence’s counting mat.
    for(const z of [-1.45,1.45]){
      for(const s of sides)beam(oak,[s*2,.1,z],[s*-.19,3.82,z],.16)
      for(let i=0;i<5;i++)disc(ivory,0,3.22+i*.07,z,.24,.054)
    }
    box(oak,0,3.45,0,.19,.17,3.98)
    for(const s of sides){
      for(let i=0;i<10;i++){
        const z=-1.53+.34*i
        beam([0x674165,0x784c71,0x583652][i%3],[0,3.51,z],[s*1.93,.31+rand()*.2,z],.074,.345)
        if(i===0||i===9)beam(brass,[0,3.58,z],[s*2,.38,z],.1,.13)
      }
      for(let i=0;i<4;i++)box(i%2?oak:oak2,1.04*s,.14+i*.25,-.73,1.21,.24,1.07)
      for(const u of [.6,1.46])box(dark,s*u,.53,-.73,.1,1.06,1.11)
      box(0x774652,s*.65,.09,.59,1.25,.11,1.86)
      ball(ivory,s*.65,.22,-.03,.57,.22,.26)
    }
    chain([0,3.4,1.76],[0,2.54,1.76],5)
    disc(sun,0,2.28,1.76,.18,.48)
    for(const y of [2,2.56])disc(brass,0,y,1.76,.27,.11)
    coins(0,.1,1.71,16)
    return
  }
  for(const [r,y,c] of [[2.42,.12,basalt],[2.29,.36,silver],[2.18,.6,dark]])disc(c,0,y,0,r,.24)
  ring(brass,0,.727,0,1.95,pi/2)
  for(let i=0;i<24;i++){
    const a=i*pi/12
    box(i%3?brass:gold,2.17*Math.sin(a),.6,2.17*Math.cos(a),.21,.2,.09,0,0,a)
  }
  if(key==='jackals'){
    ball(basalt,0,2.49,-.35,1.32,2.05,1.22)
    for(const s of sides){
      ball(dark,s*1.05,1.5,-.47,.71,.9,1.02)
      ball(dark,s*.66,2.03,.66,.44,1.42,.57)
      disc(brass,s*.66,1.28,.81,.46,.22)
      for(let i=-1;i<=1;i++)ball(basalt,s*.66+i*.3,.96,1.23,.19,.26,.54)
      for(let j=0;j<6;j++)put('gem',j%2?brass:jade,s*(1.21-j*.12),3.82-j*.11,.36+j*.145,.31,.68,.24,s*.27)
    }
    for(let i=0;i<5;i++)disc(i%2?jade:brass,0,3.69+i*.15,-.06,1.31-.063*i,.14)
    jewel(sun,0,3.14,1.31,.22,.46)
    ball(dark,0,4.95,0,1.32,1.19,1.27)
    ball(basalt,0,4.7,1.01,.73,.54,1.19)
    ball(dark,0,4.83,2,.43,.26,.2)
    for(const s of sides){
      put('spike',dark,s*.8,6.41,0,.63,2.58,.51,-s*.21)
      put('spike',brass,s*.8,6.39,.23,.37,1.97,.36,-s*.21)
      put('gem',sun,s*.6,5.15,1.05,.31,.105,.13,s*.27)
      beam(brass,[s*.31,5.43,1.11],[s*1.15,5.58,.55],.11)
    }
    ring(brass,0,6.03,-.6,1.54)
    disc(gold,0,6.55,-.62,.79,.14,pi/2)
  }else if(key==='mimics'){
    for(let i=-5;i<=5;i++){
      box(i%2?oak:oak2,i*.35,1.47,0,.345,1.43,2.38)
      box(i%2?oak2:oak,i*.35,3.47,-.36,.345,.54,2.51,0,-.76)
    }
    box(dark,0,2.19,0,3.87,.16,2.45)
    for(const s of sides){
      for(const y of [.91,2.12])box(brass,0,y,1.22*s,3.95,.19,.1)
      box(dark,s*1.51,1.48,0,.28,1.56,2.55)
      box(brass,s*1.51,3.47,-.36,.23,.59,2.6,0,-.76)
      for(let i=0;i<5;i++)ball(gold,s*1.51,1+i*.24,1.29,.062,.062,.048)
      ball(gold,s*.72,3.74,.4,.39,.48,.22)
      jewel(dark,s*.72,3.74,.61,.082,.32)
    }
    for(let i=-7;i<=7;i++){
      const h=.41+rand()*.58
      put('spike',ivory,i*.23,2.24+h/2,1,.125,h,.13)
      put('spike',ivory,i*.23,4.13-h/2,.59,.13,h,.13,pi)
    }
    for(let i=0;i<14;i++)ball(i%2?0xb04447:red,.4*Math.sin(i*.34),2.74-i*.137,.06+i*.14,.42-i*.016,.21,.25)
    coins(-1,.74,1.43,23)
  }else if(key==='guards'){
    for(let i=-2;i<=2;i++){
      const h=i===0?7.6:4.3+rand()*1.8
      disc(oak,i*.74,h/2,-.48,.09,h)
      disc(brass,i*.74,h-.16,-.48,.15,.32)
      jewel(i===0?gold:silver,i*.74,h+.33,-.48,.24,.69)
    }
    box(brass,0,6.94,-.18,4.48,.14,.17)
    for(let i=-8;i<=8;i++){
      const h=3.22-.12*Math.abs(i)-rand()*.46,z=.12*Math.sin(i*1.4)
      box(i%2?red:0x782331,i*.22,6.88-h/2,z,.23,h,.1)
      box(gold,i*.22,6.95-h,z,.23,.098,.12)
    }
    for(const s of sides){
      beam(gold,[0,4.74,.2],[s*1.25,6.25,.2],.15)
      disc(brass,s*.94,1.93,.7,1.11,.22,pi/2)
      disc(red,s*.94,1.93,.84,.97,.11,pi/2)
      jewel(gold,s*.94,1.93,.99,.42,.79)
      for(let i=0;i<12;i++)ball(gold,s*.94+.84*Math.sin(i*pi/6),1.93+.84*Math.cos(i*pi/6),.93,.065,.065,.046)
    }
    jewel(gold,0,5.92,.28,.31,.62)
  }else if(key==='cache'){
    disc(basalt,0,2.74,0,.51,4.1)
    for(const y of [1,1.35,3.93,4.32,4.7])disc(brass,0,y,0,.65,.17)
    box(gold,0,4.71,0,4.45,.18,.24,.19)
    jewel(gold,0,5.23,0,.43,.78)
    for(const s of sides){
      const x=s*1.57,y=2.53+s*.31
      for(const z of [-.74,.74])chain([x,y+2.14,0],[x,y,z],11)
      disc(brass,x,y,0,.88,.14)
      ring(gold,x,y+.09,0,.81,pi/2)
      if(s<0)coins(x,y+.1,0,41)
      else skull(x,y+.41,0,1.4)
      for(let i=0;i<4;i++)for(let j=0;j<4-i;j++)box(i%2?gold:brass,s*.92+(j-(3-i)/2)*.39,.85+i*.23,1.06,.36,.218,.75)
    }
  }else if(key==='archive'){
    box(oak,0,2.03,0,2.58,2.6,1.62)
    for(let j=0;j<3;j++){
      box(oak2,0,.81+j*.83,.86,2.71,.12,.47)
      for(let i=-5;i<=5;i++){
        const h=.44+.21*rand()
        box([red,jade,brass,basalt][(i+j+5)%4],i*.223,.87+j*.83+h/2,.91,.21,h,.31)
      }
    }
    for(const s of sides){
      const x=s*1.05
      box(0x602931,x,3.59,0,2.12,.21,3.24,s*.14,.55)
      for(let i=0;i<7;i++)box(i%2?ivory:0xbea475,x,3.73+i*.061,.09+i*.035,2.02,.073,3.01,s*.14,.55)
      for(let i=0;i<10;i++){
        const z=-1.17+i*.25
        box(i===0?red:oak,x-s*.14*(.055),4.137-z*.523,z*.853+.329,1.47-rand()*.44,.032,.057,s*.14,.55)
      }
      chain([s*1.91,3.84,1.43],[s*1.51,.85,1.14],16)
    }
    box(red,0,3.55,1.42,.18,1.32,.09)
    jewel(gold,0,2.94,1.42,.21,.3)
  }else{
    const eclipse=key==='seal',tint=eclipse?sun:ice
    for(let i=0;i<5;i++)disc(i%2?brass:basalt,0,.87+i*.27,0,1.65-i*.17,.27)
    if(eclipse){
      disc(dark,0,4.17,0,1.74,.39,pi/2)
      ring(sun,0,4.17,.22,1.55)
      for(let i=0;i<28;i++){
        const a=i*pi/14
        if(i===4||i===5||i===19)continue
        const r=2.05+rand()*.17
        box(i%3?brass:silver,r*Math.sin(a),4.17+r*Math.cos(a),0,.42,.77+rand()*.63,.59,-a)
      }
      for(const s of sides)chain([0,4.16,.58],[s*1.47,.82,1.03],20)
    }else{
      for(let i=0;i<5;i++)ring(i%2?gold:brass,0,4.18,0,2.16-i*.19,i*.77,i*.48)
      for(let i=0;i<12;i++){
        const a=i*pi/6
        jewel(i%3?gold:ice,2.16*Math.sin(a),4.18+2.16*Math.cos(a),0,.14,.21)
      }
    }
    jewel(eclipse?red:jade,0,4.17,.22,.78,1.32)
    jewel(tint,0,4.17,.77,.36,.88)
  }
}

