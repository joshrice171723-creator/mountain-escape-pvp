import {discovery} from './mine-discoveries.js'
import {detailCover} from './mine-cover.js'
import {mineZones} from './mine-cards.js'
import {mineBanks} from './mines.js'

export function mineProps({beam,box,layer,tri,quad}){
  for(const [index,zone] of mineZones.entries()){
    for(const group of zone.groups){
      if(!group.rail)continue
      detailCover({box,beam,tri,quad,layer},group,index)
    }
    const [,,[[x,z]],start,end]=zone.features
    discovery({beam,box,tri,quad,layer},index,x,z)
    for(const [[u,v]] of [start,end]){
      for(const side of [-1,1]){
        const p=[u+side*1.2,0,v],q=[u+side*.92,2.9,v]
        beam(0x55404c,p,q,.29)
        box(0xd296f7,q[0],q[1],q[2],.4,.45,.4)
      }
      beam(0xaf8251,[u-1.3,2.8,v],[u+1.3,2.8,v],.17)
      for(let i=0;i<3;i++)box(0xd899ff,u,.08,v+i*.36,1.35-i*.36,.06,.16)
    }
  }
  eclipseShrine({beam,box,layer,tri})
  for(const [i,bank] of mineBanks.entries()){
    if(bank.works)continue
    spring({tri,quad,beam,box,layer},bank,Math.floor(i/2))
    const {waterX:x,waterZ:z}=bank
    // Stone-lined spring. Keep the bank centre, water level and casting tile fixed.
    const at=(i,r,y)=>[x+Math.cos(i*Math.PI/12)*r,y,z+Math.sin(i*Math.PI/12)*r]
    const depth=bank.shallow?0x174d60:0x172b54
    const edge=bank.shallow?0x439b97:0x416e9b
    for(let i=0;i<24;i++){
      const r=k=>1.02+.055*Math.cos(k*Math.PI/3)+.066*Math.sin(k*Math.PI/2)
      const p=at(i,r(i),.09),q=at(i+1,r(i+1),.09)
      const a=at(i,.64,.09),b=at(i+1,.64,.09)
      tri(depth,[x,.09,z],b,a)
      quad(i%4?edge:bank.shallow?0x499aab:0x395c89,a,b,q,p)
      const lip=k=>at(k,r(k)+.102,.112+.033*Math.cos(k*Math.PI/3))
      quad(i%3?0x46595c:0x637877,p,q,lip(i+1),lip(i))
      quad(0x353742,lip(i),lip(i+1),at(i+1,r(i+1)+.19,.007),at(i,r(i)+.19,.007))
      if(i%7<3)quad(0x8fd6cd,at(i,.81,.097),at(i+1,.81,.097),at(i+1,.86,.097),at(i,.86,.097))
    }
  }
  layer('base')
}

// Broken eclipse shrine on the east rock shelf. Nothing crosses the patrol or the fishing bank.
function eclipseShrine({beam,box,layer,tri}){
  const at=(u,y,d=0)=>[1207.7-d,y,-832.6+u]
  const stone=0x45344f,gold=0xb68c62
  layer('base')
  for(const s of [-1,1]){
    const n=s<0?10:8
    for(let k=0;k<n;k++)box(k%2?stone:0x67546c,...at(1.85*s,.39+k*.78),1.04,.765,.91)
    for(const k of [5,n-1])box(gold,...at(1.85*s,.54+k*.78),1.18,.13,1.08)
    beam(stone,at(1.84*s,5.1),at(.12*s,6.26),.36)
  }
  beam(0x766581,at(-2.32,4.98),at(2.32,4.98),.58)
  const arc=(j,r)=>at(r*Math.cos(j*Math.PI/10),6.78+r*Math.sin(j*Math.PI/10),.52)
  for(let j=0;j<20;j++){
    if(j===1||j===2||j===19)continue
    beam(gold,arc(j,1.49),arc(j+1,1.49),.156)
    if(j%2===0)beam(0xa396b8,arc(j,1.55),arc(j,1.85),.17)
  }
  beam(gold,at(-.04,5.16),at(-.04,6.14),.19)
  layer('light')
  for(let j=0;j<8;j++){
    const pt=i=>at(.64*Math.cos(i*Math.PI/4),6.68+.86*Math.sin(i*Math.PI/4),.41)
    tri(j%2?0xb280e8:0x7855a8,pt(j),pt(j+1),at(0,6.68,.86))
  }
  layer('base')
}

// Water rises at the surveyed recess. Build toward the wall so the near shore
// remains free for casting. None of these surfaces participates in picking.
function spring({tri,quad,beam,box,layer},bank,index){
  const {waterX:x,waterZ:z}=bank
  const dx=x-bank.x,dz=z-bank.z
  const p=(u,y,d)=>[x+dz*u+dx*d,y,z-dx*u+dz*d]
  const [dark,rock,top,wet,foam]=[
    [0x383125,0x665037,0x73863c,0x387a68,0xabedd6],
    [0x232e39,0x364850,0x62878b,0x307994,0xa1ebee],
    [0x493525,0x886146,0xc59557,0x397c83,0x9ed4c4],
    [0x1b1c36,0x363755,0x68659a,0x445b95,0xb1d5ff]
  ][index]
  const ledge=(u,y,d,r,h)=>{
    const rim=(k,t)=>{
      const a=k*Math.PI/3,scale=t ? .79 : 1
      return p(u+scale*r*Math.cos(a),y+t*(h+.12*r*Math.cos(k*3)),d+r*.65*scale*Math.sin(a))
    }
    for(let k=0;k<6;k++){
      const a=rim(k,1),b=rim(k+1,1)
      quad(k%2?rock:dark,rim(k,0),rim(k+1,0),b,a)
      tri(k%3?top:rock,a,b,p(u,y+h+.14*r,d))
    }
  }
  for(const s of [-1,1]){
    for(let j=0;j<4;j++)ledge(s*(.97+.18*Math.sin(4*j+s)),j*.48,.74+j*.12,.65+.12*Math.cos(j*2),.62)
    ledge(s*.95,0,.11,.43,.33)
    if(index===0){
      for(let i=0;i<4;i++){
        const a=s*(1.28-i*.15),h=2.86+.29*Math.sin(i+s),end=p(a+s*.22,h-1.08-.48*Math.sin(i*3+s),.28)
        beam(0x495527,p(a,h,.92),end,.068)
        tri(0x94a949,p(a,h,.92),p(a+s*.23,h-.21,.71),end)
      }
    }else if(index===3){
      for(let j=0;j<3;j++){
        const a=s*(.82+.19*j),tip=p(a+.12*s,1.79+.92*Math.sin(j+1),.17)
        tri(0x8173d1,p(a-.19,1.12,.3),p(a,1.19,.02),tip)
        tri(0x474791,p(a,1.19,.02),p(a+.21,1.12,.3),tip)
      }
    }
  }
  const head=bank.shallow?1.85:1.54
  if(index===1){
    // A bolted bronze drain interrupts the masonry above the spillway.
    const pt=(k,r,d)=>p(r*Math.cos(k*Math.PI/8),head+.19+r*Math.sin(k*Math.PI/8),d)
    for(let j=0;j<16;j++){
      quad(j%2?0xa76336:0x824330,pt(j,.52,.48),pt(j+1,.52,.48),pt(j+1,.52,1.7),pt(j,.52,1.7))
      quad(0xd9a353,pt(j,.52,.48),pt(j+1,.52,.48),pt(j+1,.36,.48),pt(j,.36,.48))
      tri(dark,pt(j,.36,.48),pt(j+1,.36,.48),p(0,head+.19,.49))
      if(j%2===0)box(dark,...pt(j,.44,.45),.082,.082,.082)
    }
  }else{
    ledge(0,head-.38,1.21,.96,.35)
    ledge(.12,head+.49,1.54,1.12,.45)
    if(index===2)for(const s of [-1,1])beam(0xdbad68,p(s*.39,head,.61),p(s*.39,head,1.54),.108)
  }
  // Broken alternating bands make a thin ribbon of water legible at game zoom.
  for(let k=0;k<7;k++){
    const u=(k-3.5)*.088
    const a=p(u,head+.04,.493),b=p(u+.09,head+.04,.493)
    const c=p(u*1.25,.112,.24+.07*Math.cos(k)),d=p((u+.09)*1.25,.112,.24+.07*Math.cos(k+1))
    quad(k%3?wet:top,a,b,d,c)
    if(k%2===0)tri(foam,a,p(u+.03,head,.472),p(u*1.23,.146,.17))
    ledge(u*1.59,.091,.24+.093*Math.cos(k),.126,.049)
  }
  layer('light')
  for(let k=0;k<5;k++){
    const t=(k-2)*.184
    tri(foam,p(t-.08,.135,.17),p(t+.16,.135,.14),p(t+.012,.156+.095*Math.sin(k)**2,.036))
  }
  layer('base')
}
