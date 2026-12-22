import {rear} from './layout.js'
const gold=0xb99956,black=0x252923,oak=0x764530,pale=0xb3ac90,stone=0x777b6a
export function galleries(put,lights,flush){
 for(const {x,z,w,key} of rear){
  const color=({mages:0x76eaff,seal:0x618e97,guards:0xff6333,thieves:0xffba5a,cache:0xffdf82,mimics:0xffb158,jackals:0xffb444})[key]
  const add=(k,c,u,y,v,a,b,d,roll=0,lit=false)=>put(k,c,x+u,y,z+v,a,b,d,0,roll,lit)
  const box=(...args)=>add('block',...args)
  const r=w/2,gate=key==='cache',spire=key==='seal',timber=key==='thieves'||key==='guards'
  const h=timber?4.6:3.4
  const broken=key==='guards'&&x<7875,raid=key==='mimics'&&x<7867,loft=key==='thieves'
  box(black,0,h*.5,-1.9,w,h,5.2)
  for(let i=0;i<10;i++){
    let y=h*(10-i)/10
    box(i%2?stone:0x828472,0,y/2,.82+i*.385,w*.62,y,.39)
    for(const s of [-1,1])box(gold,s*w*.095,y+.04,.82+i*.385,.13,.08,.4)
    box(timber?0x8e2e20:0x305b54,0,y+.016,.82+i*.385,w*.18,.035,.39)
    for(let s of [-1,1]){
      box(gold,s*w*.21,y+.01,.83+i*.385,.058,.032,.38)
      if(i%3===0){
        const a=s*w*.275
        add('pillar',gold,a,y+.22,.82+i*.385,.53,.44,.53)
        add('gem',color,a,y+.76,.82+i*.385,.31,.79,.31,.13,true)
      }
    }
  }
  for(const s of [-1,1]){
   const u=s*r*.8
   for(let i=0;i<6;i++)box(i%2?stone:0x686a60,u,(i+.5)*h/6,.38,r*.38,h/6-.03,6.45)
   box(pale,u,h+.1,.36,r*.4,.27,6.65)
   for(const v of [-2.6,1.5]){
    const H=timber?4:6.8
    add('pillar',timber?oak:stone,u,h+H/2,v,1.25,H,1.25)
    for(const t of [0,.4,H-.55,H])add('pillar',t===0||t===H?gold:pale,u,h+t,v,1.78,.26,1.78)
    add('gem',color,u,h+H+.72,v,1.08,1.64,1.08,0,true)
   }
   for(const i of [0,1,2]){
    const v=3.5-i*1.05
    add('pillar',gold,u,h+.42,v,.64,.82,.64)
    add('gem',color,u,h+1.34,v,.52,1.42,.5,0,true)
   }
   lights.push([x+u,h+1.95,z+3.7,color])
  }
  if(timber){
    for(let j=0;j<9;j++){
      const length=broken?w*(.48+j*.039):loft?w*(.67+j*.009):w
      box(loft?0x443649:j%2?0x603427:oak,(w-length)*.5,h+4.5+Math.min(j,8-j)*.32,-3.5+j*.82,length,.3,.89,broken?-.12:0)
    }
    if(loft)for(let k=0;k<6;k++)for(let j=0;j<=k%3;j++){
      const q=-r+1+k*1.46
      box(oak,q,h+.89+j*1.64,1.7,1.42,1.56,1.65)
      box(gold,q,h+.89+j*1.64,2.53,1.43,.16,.1)
    }
    if(broken)for(let k=0;k<23;k++)add('chip',k%3?oak:stone,-r+1+k%5,h+.46,Math.sin(k)*2,1.43,1.1,1,k)
    for(let j=-Math.floor(r)+1;j<r;j++){
      box(oak,j,h+.96,.25,.36,1.92,.35)
      if(!loft&&j%3===0){box(0x7a2126,j,h+.24,.54,1.5,3.1,.12);box(gold,j,h+.76,.63,.77,.77,.16,.785)}
    }
    box(gold,0,h+1.85,.25,w,.14,.3)
    for(let j=-2;j<=2;j++)for(let i=0;i<3;i++)box(i%2?gold:oak,j*1.8,h+.65+i*1.22,-1.6,1.65,1.16,1.66)
  }else if(key==='mages'){
    for(const s of [-1,1])for(let j=0;j<3;j++){
      const u=s*(6+j*2),t=7-j*1.3
      add('pillar',gold,u,h+.57,-1,2.1,1.18,2.1)
      add('pillar',black,u,h+1.1,-1,2.4,.26,2.4)
      add('gem',color,u,h+t*.5,-1,1.5,t,1.5,s*.14,true)
    }
    for(let j=0;j<4;j++)put('hoop',j%2?gold:color,x,h+4.3,z-1,8-j*.97,8-j*.97,8-j*.97,j*.87,j*.45,j%2===0)
    add('gem',0xfff9be,0,h+4,-1,3,5,3,0,true)
  }else{
    const radius=Math.min(4.25,r*.58)
    box(black,0,h+2,-2,radius*2,4,.9)
    for(let j=0;j<17;j++){
      const a=j*Math.PI/16
      box(j%2?pale:stone,radius*Math.cos(a),h+3.76+radius*Math.sin(a),-1.55,radius*.2,1.06,1.44,a-Math.PI/2)
    }
    if(gate||key==='mimics'){
      for(let j=-4;j<=4;j++)if(!raid||Math.abs(j)>2)box(gold,j*radius*.2,h+2.1,-1,.13,4.3,.35,raid?j*.09:0)
      if(raid)for(let j=0;j<90;j++){
        const t=j%10
        add('pillar',j%2?gold:0xffcf65,Math.sin(j*7)*1.5,h*(10-t)/10+.1,.82+t*.385,.25,.12,.25,j)
      }
      add('hoop',gold,0,h+2.65,-.6,radius*1.6,radius*1.6,.9)
      for(let j=0;j<8;j++)box(gold,Math.sin(j*.785)*radius*.39,h+2.65+Math.cos(j*.785)*radius*.39,-.5,.18,radius*.85,.28,-j*.785)
    }else{
      add('hoop',gold,0,h+3,-1,5,5,1)
      add('gem',color,0,h+3,-.75,spire?1.6:2.8,4.2,1.5,0,true)
      if(!spire)for(const s of [-1,1]){
        add('gem',black,s*1.36,h+4.74,-.14,1.7,4.3,1.3,-s*.28)
        add('gem',gold,s*.64,h+3.3,.27,.58,.45,.7,0,true)
      }
    }
  }
  flush()
 }
}
