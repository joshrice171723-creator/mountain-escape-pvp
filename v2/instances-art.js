import {wheelshaft} from './wheelshaft-works.js'
import {buildMines} from './mine-art.js'
import * as T from 'three'
import {GATES,instanceAt} from './instances.js'
import {buildPortals} from './portal-art.js'

export function buildInstances(scene,{tri,quad,box,beam,post,shape,rock,gem,chip,r,pick,layer}){
  const tau=Math.PI*2
  for(const cx of [500,700]){
    const mine=cx===500
    const colors=mine?[0x544149,0x604b4a,0x4f4046,0x624e50]:[0x437e83,0x568e93,0x477986,0x518888]
    layer('base')
    let prev
    for(let j=-13;j<=13;j++){
      const row=[]
      for(let i=-13;i<=13;i++){
        row.push([cx+2*i+(Math.abs(i)<13?r(-.46,.46):0),0,-40+2*j+(Math.abs(j)<13?r(-.46,.46):0)])
        const k=i+13
        if(prev&&k){
          tri(pick(colors),prev[k-1],row[k-1],row[k])
          tri(pick(colors),prev[k-1],row[k],prev[k])
        }
      }
      prev=row
    }
    for(let side=0;side<4;side++){
      const edge=(l,d,y)=>[cx+(side%2?d:l)*(side<2?1:-1),y,-40+(side%2?l:d)*(side<2?1:-1)]
      for(let i=-26;i<26;i+=2){
        layer('base')
        quad(mine?0x342637:0x423561,edge(i,26,0),edge(i+2,26,0),edge(i+2,23,-13),edge(i,23,-13))
        if(mine){
          shape(rock,pick([0x372a37,0x493748,0x282539]),...edge(i,30,1),4,r(4,10),4,r(0,tau))
          shape(rock,0xa65b3b,...edge(i,27,.2),1,r(.45,1.6),1)
          if(i%8===0){
            for(const k of [-2,2])box(0x68412c,...edge(i+k,26.6,1.9),.46,3.8,.46)
            beam(0x955433,edge(i-2.5,26.6,3.8),edge(i+2.5,26.6,3.8),.52)
            beam(0x342532,edge(i,26.4,3.8),edge(i,26.4,3),.09)
            layer('light')
            post(0xffbc4f,...edge(i,26.4,2.8),.25,.54,1,6)
          }
        }else{
          shape(rock,0x655597,...edge(i,25.9,-1.4),1.6,1.55,1.6)
          if(i%8===0){
            const d=r(35,46),y=r(-5,6),w=r(2,5)
            post(0x514571,...edge(i,d,y-w),.28,w*2,w/.28,7)
            post(0x68b5a1,...edge(i,d,y),w,.38,.95,7)
            layer('light')
            shape(chip,0x91efff,...edge(i,d,y+2.4),.48,1.35,.48)
          }
        }
        if(i%6===0){
          layer('light')
          for(let k=-1;k<=1;k++){
            const h=r(.7,2.4)
            shape(chip,mine?pick([0xffac58,0x64fadd]):0xdd9cff,...edge(i+k*.52,26.8,h*.55),.36,h,.36,0,k*.22)
          }
        }
      }
    }
    layer('base')
    for(let j=0;j<700;j++){
      const a=r(-25,25),b=r(-25,25)
      if(Math.min(Math.abs(a),Math.abs(b))<1.8||!mine&&Math.hypot(a,b)<7)continue
      const x=cx+a,z=b-40
      if(mine)shape(gem,pick([0xcd7441,0x74453c,0x92756a]),x,.015,z,.24,.09,.17,r(0,tau))
      else for(let k=0;k<3;k++)tri(pick([0x98eab5,0x75c8bd,0xbb9fff]),[x-.09,0,z],[x+.09,0,z],[x+r(-.3,.3),r(.12,.47),z+r(-.25,.25)])
    }
    for(const cross of [false,true]){
      const track=(u,v,y,w,h,d,c)=>box(c,cx+(cross?v:u),y,-40+(cross?u:v),cross?d:w,h,cross?w:d)
      for(let i=-25.5;i<26;i++){
        if(cross&&Math.abs(i)<1.5)continue
        track(0,i,.021,mine?2.1:3,.04,mine?.28:.96,mine?0x855236:0x686391)
        for(const k of [-1,1])track(k*(mine?.74:1.39),i,.057,.095,.06,1,mine?0xde8c51:0x94e9e7)
      }
    }
    if(mine){
      // Emberpost. Keep the track and both shop approaches open.
      const timber=0x653822,brass=0xf3b44e
      for(const side of [-1,1]){
        const x=cx+side*3.75,z=-23.65
        for(let i=0;i<10;i++)box(i%2?0x9b633e:0x855136,x,.046,z+1.35-i*.3,3.8,.09,.29)
        for(const k of [-1,1]){
          for(const dz of [-.78,.78]){
            box(timber,x+k*1.42,1.17,z+dz,.16,2.34,.16)
            box(brass,x+k*1.42,.24,z+dz,.23,.12,.23)
          }
          for(let i=-3;i<=3;i++){
            const fabric=side<0?0xbd3927:0x236e62
            box(i%2?fabric:0xffd994,x+i*.5,2.57,z+k*.57,.501,.1,1.3,0,0,k*.44)
            box(i%2?fabric:0xffd994,x+i*.5,2.21,z+k*1.15,.5,.24,.08)
          }
        }
        box(timber,x,2.87,z,3.62,.14,.16)
        if(side<0){
          box(timber,x,.43,z,2.45,.68,.82)
          box(0xc48347,x,.8,z,2.62,.12,.96)
          for(let i=-2;i<=2;i++){
            post(0xd58b38,x+i*.45,.9,z,.19,.08)
            shape(gem,[0xc64128,0x86b93b,0x76e2fc,0xed8231,0xe14d54][i+2],x+i*.45,1.07,z,.16,.2,.16)
          }
        }else{
          box(0x753719,x,.51,z,2,.86,1.06)
          box(0xaf5927,x,1,z,2.06,.28,1.1)
          for(const d of [-.76,.76])box(brass,x+d,.62,z,.14,1.16,1.14)
          box(brass,x,.84,z+.57,.34,.38,.09)
          box(0x301a18,x,.84,z+.63,.08,.15,.04)
        }
        for(const offset of [1.8,8,14,20,25]){
          const p=cx+side*offset
          box(timber,p,.73,-26,.32,1.46,.32)
          box(brass,p,1.46,-26,.48,.12,.48)
          layer('light')
          shape(chip,0x73ffce,p,1.88,-26,.26,.42,.26)
          layer('base')
        }
        layer('light')
        post(0xffb541,x+side*1.1,1.86,z+.72,.15,.4,1,6)
        layer('base')
      }
      layer('light')
      box(0x73ffce,cx,.103,-26,52,.025,.12)
      layer('base')
    }else{
      // The unguarded return floats above the southern runway.
      for(let i=0;i<32;i++){
        const a=i*tau/32,b=(i+1)*tau/32
        const at=(r,angle,h)=>[cx+r*Math.cos(angle),h,-18+r*Math.sin(angle)]
        layer('light')
        for(const r of [2.6,3.3,3.55])quad(i%4?0x81f7ff:0xffcb72,at(r,a,.135),at(r,b,.135),at(r+.055,b,.135),at(r+.055,a,.135))
        if(i%2===0){
          const h=5+1.9*Math.cos(a*4)
          layer('base')
          shape(gem,0x605496,...at(10.8,a,h),.76,1.73,.76,a)
          layer('light')
          shape(chip,0x8fffff,...at(10.8,a,h+1.96),.24,.56,.24,a)
        }
      }
      layer('base')
      post(0x49466f,cx,.05,-40,7,.1,1,32)
      layer('light')
      const pt=(a,d)=>[cx+Math.sin(a)*d,.115,-40+Math.cos(a)*d]
      for(let i=0;i<64;i++){
        const a=tau*i/64,b=tau*(i+1)/64
        for(const d of [2,5.7,6.7])quad(0x8aefff,pt(a,d),pt(b,d),pt(b,d+.09),pt(a,d+.09))
        if(i%8===0)quad(0xffcc77,pt(a,2.25),pt(a-.19,3.3),pt(a,5.44),pt(a+.19,3.3))
      }
    }
  }
  const tools={tri,quad,box,beam,post,shape,rock,gem,chip,r,pick,layer}
  buildMines(tools,scene)
  const works=wheelshaft(scene)
  const updatePortals=buildPortals(scene,GATES,tools)
  let last
  const sky=scene.background
  return (t,hero,camera)=>{
    works(t,hero,camera)
    const zone=instanceAt(hero.x)
    if(zone!==last){
      last=zone
      const tint=zone==='mine'?0x211929:0x68609b
      scene.background=zone==='mine'||zone==='rift'?new T.Color(tint):sky
    }
    updatePortals(t,hero,camera)
  }
}
