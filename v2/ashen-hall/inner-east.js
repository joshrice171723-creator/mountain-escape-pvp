// Keep the central travel lanes and the rappel clear. Coordinates are relative to room centres.
const rooms={mages:[8021,-242],cache:[7878,-328],archive:[7979,-327],seal:[8122,-219]}
const sides=[-1,1],pi=Math.PI
const plan=[
  ['mages','crystal',-10,-10,3,3],['mages','crystal',-10,10,3,3],['mages','crystal',10,10,3,3],
  ['cache','cage',-11.6,-10.8,4,4],['cache','cage',-6.9,-10.8,4,4],
  ['cache','scale',-5,6,5,2.4],['archive','return',9.6,-10.36,1.7,6.4],
  ['archive','shelf',0,-15.54,6.4,1.7],['archive','return',-12.54,-10.36,1.7,6.4],['archive','wreck',9,9,6,2.6]
]
for(const s of sides){
  plan.push(['mages','instrument',s*16,5,3.8,3.8],['archive','shelf',s*5.4,-13.5,6.4,1.7],
    ['archive','desk',s*5.65,4.72,4,2.05],['seal','tower',s*5.6,-15.6,3.7,3.7],
    ['seal','spine',s*4.8,-6.4,2.25,2.25])
}
export const eastBlocks=plan.map(([key,type,u,v,w,d])=>({key,type,x:rooms[key][0]+u,z:rooms[key][1]+v,w,d}))

export function east(put,lights){
  const iron=0x303038,basalt=0x49484b,ash=0x686961,brass=0xbf8b46,gold=0xf2bd5e,oak=0x6b422e,edge=0x986442
  const cyan=0x77edff,blue=0x3b78a6,ivory=0xe4c795,amber=0xffbd58,purple=0x845ac4,ice=0xb9ffff
  let x,z,seed=913
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  let turned=false
  function p(shape,col,u,y,v,w,h,d,yaw=0,roll=0,lit=false){
    if(turned)put(shape,col,x-turned*v,y,z+turned*u,w,h,d,yaw-turned*pi/2,roll,lit)
    else put(shape,col,x+u,y,z+v,w,h,d,yaw,roll,lit)
  }
  const box=(...a)=>p('block',...a)
  const drum=(c,u,y,v,r,h)=>p('pillar',c,u,y,v,r,h,r)
  const gem=(c,u,y,v,w,h,lit=false,roll=0)=>p('gem',c,u,y,v,w,h,w,0,roll,lit)
  const ring=(c,u,y,v,r,yaw=0,lit=false)=>p('hoop',c,u,y,v,r,r,r,yaw,0,lit)
  const lamp=(a,y,b,c)=>lights.push([x+a,y,z+b,c])
  function line(a,b,u,v,width,c,lit=true){
    box(c,(a+u)/2,lit?.072:.044,(b+v)/2,width,.038,Math.hypot(u-a,v-b)+.022,Math.atan2(u-a,v-b),0,lit)
  }
  function arc(r,c,start=0,end=2*pi,n=64){
    for(let i=0;i<n;i++){
      const a=start+(end-start)*i/n,b=start+(end-start)*(i+1)/n
      line(r*Math.cos(a),r*Math.sin(a),r*Math.cos(b),r*Math.sin(b),.105,c)
    }
  }
  function candle(u,y,v){
    drum(brass,u,y+.04,v,.34,.08)
    drum(ivory,u,y+.31,v,.21,.53)
    gem(0xffe695,u,y+.7,v,.19,.4,true)
  }
  function coins(u,y,v,n){
    for(let i=0;i<n;i++){
      const a=u+rand()*1.41-.7,b=v+rand()*.94-.47
      drum(i%3?gold:brass,a,y+.055,b,.27,.11+rand()*.1)
    }
  }
  function book(u,y,v,yaw){
    for(const [h,c] of [[.03,oak],[.13,ivory],[.23,0x882e36]])box(c,u,y+h,v,.85,h===.13?.16:.05,1.09,yaw)
  }
  function plinth(w){
    for(const [y,h,k,c] of [[.2,.4,1,iron],[.49,.19,.94,brass],[.79,.43,.84,basalt],[1.1,.21,.9,gold]])
      box(c,0,y,0,w*k,h,w*k)
  }
  for(const block of eastBlocks){
    x=block.x;z=block.z
    const {type,w,d}=block
    turned=type==='return'?Math.sign(x-rooms.archive[0]):0
    if(type==='instrument'){
      plinth(w)
      drum(brass,0,2.11,0,.68,1.94)
      drum(iron,0,3.04,0,2.18,.34)
      for(const q of sides){
        box(brass,0,3.82,q*.68,.38,1.75,.26)
        ring(gold,0,4.38,q*.84,1.17)
      }
      for(const [t,r,h,c] of [[0,1.28,3.56,brass],[-1.71,1.55,.37,iron],[1.28,1.64,1.49,edge],[2.13,1.9,.28,gold],[2.31,1.64,.14,cyan]]){
        const angle=x>8021?-1:1
        p('pillar',c,t*.87*angle,4.43+t*.49,0,r,h,r,0,-1.06*angle,c===cyan)
      }
      for(let i=0;i<6;i++)gem(gold,Math.cos(i*pi/3)*1.43,1.46,Math.sin(i*pi/3)*1.43,.32,.54)
    }
    if(type==='crystal'){
      plinth(w)
      for(let i=0;i<8;i++){
        const a=i*pi/4,u=1.02*Math.sin(a),v=1.02*Math.cos(a)
        gem(i%2?blue:purple,u,2.18,v,.68,2.89+rand()*1.21,false,-u*.24)
        gem(cyan,u,2.32,v,.29,1.84,true,-u*.24)
      }
      gem(blue,0,4.41,0,2.72,6.74)
      for(const s of sides){
        gem(cyan,s*.36,4.43,.43,.77,5.12,true,-s*.12)
        ring(brass,0,4.37,0,3.92,s*.81)
      }
      gem(ice,0,7.89,0,.55,1.03,true)
      lamp(0,3.17,1.62,cyan)
    }
    if(type==='cage'){
      box(iron,0,.17,0,w,.34,d)
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const layers=2+Math.floor(rand()*7)
        for(let h=0;h<layers;h++)box(h%3?gold:brass,i*.98,.53+h*.35,j*.94,.91,.32,.84)
        gem(i%2?0xb63158:0x47bba3,i*.98,.64+layers*.35,j*.94,.69,.77)
      }
      for(const s of sides){
        for(let i=-4;i<=4;i++){
          const t=i*.46
          box(iron,t,2.14,s*1.89,.125,4.12,.125)
          box(iron,s*1.89,2.14,t,.125,4.12,.125)
          if(s===1)box(iron,t,4.17,0,.13,.14,3.86)
        }
        for(const q of sides){
          box(brass,s*1.89,2.1,q*1.89,.29,4.25,.29)
          gem(gold,s*1.89,4.48,q*1.89,.38,.83)
        }
      }
      for(const y of [.42,2.03,3.98])for(const s of sides){
        box(iron,0,y,s*1.91,4,.24,.17)
        box(iron,s*1.91,y,0,.17,.24,4)
      }
      ring(gold,0,2.37,2.07,1.1)
      box(brass,0,1.87,2.11,1.05,.92,.32)
      gem(iron,0,1.9,2.31,.29,.51)
      lamp(0,3.3,.5,amber)
    }
    if(type==='scale'||type==='desk'){
      for(const s of sides)for(const q of sides){
        box(oak,s*(w/2-.27),.74,q*.73,.34,1.48,.34)
        box(brass,s*(w/2-.27),.25,q*.73,.4,.23,.4)
      }
      for(let j=-2;j<=2;j++)box(j%2?edge:oak,0,1.56,j*.41,w,.29,.398)
      if(type==='scale'){
        drum(brass,0,1.81,0,.93,.22)
        drum(gold,0,2.82,0,.18,2.11)
        box(brass,0,3.66,0,3.83,.16,.19,0,.113)
        gem(gold,0,4,0,.51,.81)
        for(const s of sides){
          const y=2.43+s*.19
          for(const q of sides)box(brass,s*1.63+q*.29,y+.63,0,.05,1.39,.05,0,q*.44)
          p('cup',brass,s*1.63,y,0,1.42,.34,1.42)
          coins(s*1.63,y+.18,0,14)
          coins(s*.98,1.74,.17,25)
        }
      }else{
        for(const s of sides){
          box(0x7b3730,s*.49,1.76,0,.98,.09,1.55)
          box(ivory,s*.47,1.84,0,.92,.14,1.44,0,s*.09)
          for(let j=-4;j<=4;j++)box(oak,s*.46,1.926,j*.13,.54+rand()*.22,.018,.036,0,s*.09)
        }
        for(let i=0;i<3;i++)book(1.42,1.72+i*.26,-.23,rand()*.36)
        candle(-1.54,1.72,-.37)
        candle(-1.21,1.72,-.57)
        lamp(-1.35,2.74,.12,amber)
      }
    }
    if(type==='shelf'||turned){
      box(0x392423,0,3.2,-.71,6.4,6.4,.21)
      box(brass,0,6.36,0,6.45,.16,1.72)
      box(oak,0,6.55,0,6.58,.25,1.8)
      if(turned)for(let i=0;i<12;i++)book(rand()*5-2.5,.02,1.2+rand()*1.23,rand()*pi)
      for(const u of [-3.04,0,3.04])box(oak,u,3.18,0,.27,6.36,1.51)
      for(let j=0;j<=5;j++){
        const y=.21+j*1.19
        box(edge,0,y,0,6.4,.19,1.65)
        box(brass,0,y,.84,6.4,.061,.061)
        if(j===5)break
        for(const s of sides)for(let k=0;k<10;k++){
          if(rand()<.08)continue
          const h=.56+rand()*.46,u=s*(.32+k*.262),v=.14+rand()*.14
          box([0x773338,0x444865,0x386054,0x87573d,0x644261][Math.floor(rand()*5)],u,y+.1+h/2,v,.243,h,1)
          for(const t of [.22,.82])box(brass,u,y+.1+h*t,v+.51,.22,.04,.038)
        }
      }
    }
    if(type==='wreck'){
      for(let k=0;k<19;k++)book(rand()*7-3.5,.028,-1.3-rand()*2.16,rand()*pi)
      for(const q of sides){
        box(oak,q*2.68,1.08,q*.3,.36,2.19,1.4,0,-.32)
        box(brass,q*2.68,1.29,q*.3,.39,.17,1.52,0,-.32)
      }
      box(edge,0,1.73,0,6.24,.22,1.43,.08,-.25)
      for(let i=0;i<12;i++){
        const u=rand()*5.15-2.57,v=rand()*1.48-.74
        for(let j=0;j<1+3*(1-Math.abs(u)/3);j++)book(u,j*.26,v,rand()*pi)
      }
      for(const s of sides)box(edge,.2,.94,s*.55,5.58,.22,.39,s*.17,s*.24)
    }
    if(type==='tower'||type==='spine'){
      plinth(w)
      const h=type==='tower'?7.4:3.24
      box(basalt,0,1.2+h/2,0,w*.7,h,w*.7)
      for(const s of sides){
        for(const q of sides)box(brass,s*w*.34,h/2+1.2,q*w*.34,.23,h,.23)
        box(cyan,0,h/2+1.2,s*w*.355,.21,h,.1,0,0,true)
        gem(gold,0,h*.55+1.2,s*w*.37,1.38,2.39)
        gem(ice,0,h*.55+1.2,s*(w*.37+.44),.71,1.57,true)
      }
      for(let j=0;j<3;j++)box(j===1?brass:iron,0,h+1.19+j*.3,0,w*(.78+j*.09),.34,w*(.78+j*.09))
      gem(cyan,0,h+2.73,0,w*.47,2.61,true)
      lamp(0,3.28,1.7,cyan)
    }
  }
  turned=false
  ;[x,z]=rooms.cache
  // The alcove has a shared cornice and two watch effigies on the doorposts.
  for(let i=0;i<4;i++)box(i%2?brass:basalt,-9.25,4.34+i*.21,-10.8,9.2-i*.28,.21,4.3-i*.28)
  for(const u of [-13.12,-5.34]){
    drum(iron,u,5.31,-9.36,1.32,.43)
    p('cup',brass,u,6.33,-9.36,1.34,1.8,1.06)
    p('chip',iron,u,7.5,-9.36,1.13,1.21,1.12)
    box(amber,u,7.53,-8.86,.84,.12,.15,0,0,true)
    gem(gold,u,8.24,-9.36,.45,1.06)
    drum(brass,u+.89,6.49,-9.1,.12,3.99)
    gem(gold,u+.89,8.51,-9.1,.42,.96)
    ring(gold,u,6.18,-8.77,1.49)
    gem(iron,u,6.19,-8.72,1.59,2.02)
  }
  for(let i=0;i<6;i++)coins(-7.15+rand()*2,.052,-8.31+rand()*1.54,12)
  ;[x,z]=rooms.mages
  // Focus the four observatories on a suspended planet above the floor dial.
  for(const s of sides)for(const q of sides){
    const yaw=Math.atan2(-q,s),rise=s===1&&q===-1?4.5:2.4
    const length=Math.hypot(14.14,rise)
    for(const off of [-.16,0,.16])box(off?cyan:ice,5*s,10.48-rise/2+off,5*q,length,off?.042:.114,.106,yaw,-Math.atan2(rise,14.14),true)
    for(let i=1;i<7;i++){
      const t=i/7
      p('chip',i%2?purple:cyan,s*10*t,10.48-rise*t+.48*Math.sin(i*3.4),q*10*t,.44,.44,.44,0,0,true)
    }
  }
  p('chip',blue,0,10.48,0,3.09,3.09,3.09)
  for(const s of sides)ring(cyan,0,10.48,0,4.42,s*.96,true)
  for(let i=0;i<8;i++){
    const a=i*pi/4
    p('chip',i%2?gold:ice,Math.sin(a)*3.52,10.48+Math.sin(2*a),Math.cos(a)*3.52,.82,.82,.82,0,0,true)
  }
  for(const r of [3.91,8.95,14.12])arc(r,r===8.95?ice:cyan,0,2*pi,96)
  for(const s of sides)for(const q of sides){
    line(0,0,s*10,q*10,.48,brass,false)
    line(0,0,s*10,q*10,.125,cyan)
    line(s*10,q*10,s*13,q*16,.11,cyan)
    for(let i=0;i<7;i++){
      const a=pi/4+i*pi/14
      box(ice,6.47*Math.cos(a)*s,.074,6.47*Math.sin(a)*q,.21,.054,.52,-s*q*a,0,true)
    }
  }
  ;[x,z]=rooms.seal
  arc(3.61,cyan)
  for(const q of sides){
    for(let i=0;i<4;i++){
      const width=5.12-i*.43
      box(i===2?brass:basalt,q*5.6,.106+i*.175,-15.6,width,.203,width)
    }
    line(10,-10+q*.28,0,-10+q*.28,.16,0xff7726)
  }
  for(let i=0;i<=9;i++)box(0xffbc46,i,.101,-10,.26,.064,.26,pi/4,0,true)
  for(let i=0;i<32;i++){
    const a=i*pi/16,b=(i+1)*pi/16
    line(10+3.31*Math.sin(a),-10+3.31*Math.cos(a),10+3.31*Math.sin(b),-10+3.31*Math.cos(b),.14,0xff8433)
  }
  lamp(6.45,1.35,-10,0xff8338)
  for(const s of sides){
    line(s*.63,-3.6,s*.63,-15.6,.21,cyan)
    for(const [u,v] of [[4.8,-6.4],[5.6,-15.6]])line(s*.63,v,s*u,v,.15,cyan)
    line(s*5.6,-15.6,s*13,-16,.13,cyan)
    for(let i=0;i<6;i++)line(s*.63,-5-i*1.65,s*1.41,-4.32-i*1.65,.13,gold)
  }
  // Suspended crown over the open northern exit. All teeth end above the player.
  for(let j=0;j<17;j++){
    const a=(j+.5)*pi/17
    p('wedge',j%2?ash:basalt,5.58*Math.cos(a),6.01+5.58*Math.sin(a),-15.6,1.04,1.73,2.42,0,a-pi/2)
  }
  for(const s of sides){
    ring(brass,0,8.55,-15.6+s*1.22,4.84)
    ring(cyan,0,8.55,-15.6+s*1.29,3.64,0,true)
    gem(gold,0,8.55,-15.6+s*1.32,2.19,5.45)
    gem(ice,0,8.55,-15.6+s*2.02,1.16,3.06,true)
  }
  for(let j=-4;j<=4;j++){
    const h=3.08-Math.abs(j)*.44
    box(iron,j*.85,10.64-h/2,-15.6,.22,h,.22)
    gem(gold,j*.85,10.64-h,-15.6,.32,.93)
  }
}


