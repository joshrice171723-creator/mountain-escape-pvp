import * as T from 'three'
import {shaftX,shaftZ,gantryHeight,settHeight} from './wheelshaft-layout.js'
import {parts,sign} from './wheelshaft-model.js'
import {lines,worksGround} from './wheelshaft-ground.js'

const iron=0x323541,black=0x1b2329,oak=0x79412a,honey=0xb97842,cut=0xe2ab66
const brass=0xd49547,copper=0xaa592f,bronze=0x81502d,blue=0x618394,slate=0x42566b
const cream=0xffe0a0,teal=0x45b8be,pi=Math.PI,tau=pi*2
const stones=[0x40536a,0x465d70,0x5b7086,0x566680,0x38485f,0x73818d]
const wood=[oak,0x95522f,0xa35f35,0x8e4b2b,0x73432a]
function createWorks(scene){
  const root=new T.Group();root.name='Wheelshaft D · North drift';root.position.set(shaftX,0,shaftZ);scene.add(root)
  let seed=143
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=a=>a[Math.floor(random()*a.length)]
  const f=parts(),lit=parts(),ticks=[],sections=[]
  const {box,beam,pipe,tip,rock,hoop}=f
  function section(name,build){
    const assembly=new T.Group();assembly.name=name;root.add(assembly)
    const body=parts(),lights=parts()
    build(assembly,body,lights)
    body.finish(assembly,name)
    if(lights.used)lights.finish(assembly,name+' highlights',true)
    sections.push(assembly)
  }
  function lamp(b,l,x,y,z,s=1){
    l.used=true
    l.pipe(0xd67929,[x,y-.33*s,z],[x,y+.3*s,z],.33*s)
    l.tip(0xfff4cd,x,y-.034*s,z,.46*s,.56*s,.46*s)
    for(const a of [-1,1]){
      b.pipe(black,[x,y+a*.31*s,z],[x,y+a*.39*s,z],.57*s)
      for(const j of [-1,1])b.box(iron,x+a*.162*s,y,z+j*.162*s,.041*s,.72*s,.041*s)
    }
    b.tip(brass,x,y+.51*s,z,.57*s,.26*s,.57*s)
    b.hoop(iron,x,y+.72*s,z,.11*s,'z')
  }
  function timber(b,x,y,z,height,w=.42){
    b.box(oak,x,y+height/2,z,w,height,w)
    b.box(honey,x-w*.31,y+height/2,z+w*.504,.037,height,.018)
    for(const j of [.12,.54,height-.36,height-.14]){
      b.box(iron,x,y+j,z,w+.07,.115,w+.07)
      b.box(brass,x,y+j,z+w/2+.05,.074,.074,.042)
    }
  }
  worksGround(root,random)
  section('Drift D',(group,b,l)=>{
    // A cut through the real perimeter. The rising bore turns behind the second set of frames.
    const bend=t=>Math.max(0,t-4)**2*.115
    for(let j=0;j<13;j++){
      const x=bend(j),z=-j,y=j*.108
      b.box(0x605347,x,y-.08,z,5.1,.16,1.22,.106)
      b.box(0x252733,x,y+4.8,z,6,.72,1.7)
      for(const k of [-1,1]){
        b.box(0x414052,x+k*2.65,y+2.2,z,1.32,5.2,1.8)
        b.beam(0xc19463,[x+k*.58,y+.09,z],[bend(j+1)+k*.58,y+.198,z-1],.115)
        for(let h=0;h<3;h++)b.rock(pick(stones),x+k*2.52,y+.66+h*1.58,z,1.42,2.25,2.17,.18,.8*random())
      }
      b.box(wood[j%4],x,y+.04,z,1.77,.09,.24)
      if(j%2===0){
        for(const s of [-1,1]){
          timber(b,x+s*1.96,y,z,3.98,.35)
          b.beam(honey,[x+s*1.84,y+2.68,z],[x+s*.96,y+3.79,z],.239)
        }
        b.box(oak,x,y+4,z,4.44,.32,.38)
        if(j>0)lamp(b,l,x+(j%4?1.62:-1.62),y+2.4,z,.79)
      }
    }
    l.used=true;l.box(0xe1f3fc,bend(12),3.3,-12.7,5.1,4.9,.2)
    for(const s of [-1,1]){
      for(let k=0;k<16;k++){
        const x=s*(3.9+k*1.8),z=k<6?-.14:-1.8
        const h=8.4+Math.sin(.68*k+s)*2.1+random()*2
        for(let j=0;j<4;j++){
          const y=h*(j+.21)*.25
          b.rock(stones[(k*3+j)%6],x+s*random()*.54,y,z-j*.45,3.65,h*.496,3.35,.13,random(),s*(.13+random()*.26))
          if(k<8&&j!==3)b.rock(j===1?0x719697:0x354960,x,y+.83,z-j*.4+.95,3.34,.46,1.36,.11,.13,s*.18)
        }
        if(k%2===1)b.tip(slate,x,h-.3,z+.6,.59+random(),1.4+random()*2,1.2,pi)
      }
      for(let k=0;k<12;k++){
        const a=k*pi/22
        b.rock(pick(stones),s*(.48+2.85*Math.cos(a)),3.12+2.77*Math.sin(a),-.59,1.83,2.16,3.15,.17,.3,s*a)
      }
      b.rock(0x50667a,s*3.4,1.45,-.07,2.68,5.2,3.22,.04,s*.23)
      timber(b,s*2.28,0,.65,4.76,.66)
      b.beam(honey,[s*2.23,2.86,.97],[s*1.03,4.41,.97],.32,.25)
      b.box(iron,s*2.27,4.25,.7,.87,.52,1.18)
      b.box(brass,s*2.27,4.25,1.32,.54,.13,.09)
      lamp(b,l,s*2.42,2.82,1.43,1.12)
      b.box(iron,s*2.42,3.77,1.03,.13,.14,1.05)
      for(let j=0;j<8;j++)b.rock(0x88978d,s*(3.2+random()*2),.1,1.12,.86,.58,.65,0,random())
    }
    b.box(oak,0,4.58,.69,5.96,.56,1.28)
    b.box(honey,0,4.77,1.34,5.99,.10,.09)
    b.box(black,0,4.99,1.12,4.29,1.01,.34)
    sign(group,'WHEELSHAFT  ·  D',0,5.12,1.47,4.16,.92)
    for(let i=0;i<4;i++)b.box(bronze,1.81-i*.12,4.91+i*.043,1.49,.136,.016,.017)
    b.pipe(iron,[-4.8,6.44,-.86],[4.8,6.44,-.86],.28)
    for(const s of [-1,1])for(let j=0;j<5;j++)
      b.rock(pick(stones),s*(1.34+j*1.8),6.58+random()*.56,-2.12,4,4+random()*2,4.2,.15,random())
  })
  // Broken side drifts and the raised lip along the north wall.
  for(const [x,z,height,n] of [[-8,5,5,5],[-18,15,6,5],[-13,1,9,6],[13,1,9,6],[-13.5,38,3.6,4]]){
    for(let i=0;i<n;i++){
      const y=i*height/n
      rock(stones[i%6],x+random()*.6-.3,y,z,4.08-i*.14,3.77,3.52,.12,i*.56,.19)
      rock(i%2?0x567f87:0x314659,x,y+.18,z+.62,4.3-i*.14,.35,2.78,.06,.25,.1)
    }
    for(let j=0;j<6;j++)tip(slate,x+random()*3-1.5,.64,z+random()*2-.8,.8,1+random()*2,.73)
    for(let j=0;j<16;j++)rock(pick(stones),x+random()*3.6-1.8,.16,z+random()*3.1-1.38,.7,.6,.64,0,random())
  }
  for(let k=0;k<6;k++)beam(k===2?cut:oak,[-9.85,.4+k*.41,6.79],[-6.51,.4+k*.33,6.79],.28)
  for(const x of [-9.68,-6.68])timber(f,x,0,6.86,3.26)
  beam(iron,[-9.93,.3,7.12],[-6.62,2.75,7.12],.17)
  for(const path of lines){
    for(let j=1;j<path.length;j++){
      const [x,z]=path[j-1],[u,v]=path[j],d=Math.hypot(u-x,v-z),dx=(u-x)/d,dz=(v-z)/d
      const pt=(t,w,y)=>[x+(u-x)*t+dz*w,y,z+(v-z)*t-dx*w]
      for(let k=0;k<Math.ceil(d/1.04);k++){
        const t=k/Math.ceil(d/1.04)
        beam(pick(wood),pt(t,-.87,.043),pt(t,.87,.043),.122,.2)
      }
      for(const s of [-.57,.57]){
        beam(0x2c2a32,pt(0,s,.101),pt(1,s,.101),.126)
        beam(0x9b917e,pt(0,s,.168),pt(1,s,.168),.058,.078)
      }
    }
  }
  // The spillway turns the wheel, the crankshaft and the bucket hoist.
  section('East wheelhouse',(group,b,l)=>{
    function cog(x,y,z,r,teeth,ratio,main=false){
      const gear=parts()
      for(const k of [-1,1]){
        const side=k*(main?.89:.18)
        gear.hoop(main?oak:iron,side,0,0,r)
        gear.hoop(main?brass:copper,side*1.14,0,0,r*.92)
        for(let j=0;j<(main?10:6);j++){
          const a=tau*j/(main?10:6),s=Math.sin(a),c=Math.cos(a)
          gear.beam(main?honey:brass,[side,0,0],[side,r*s,r*c],r*.071)
          if(main)gear.pipe(iron,[side,r*.86*s,r*.86*c],[side*1.3,r*.86*s,r*.86*c],.176)
        }
      }
      for(let j=0;j<teeth;j++){
        const a=tau*j/teeth,s=Math.sin(a),c=Math.cos(a)
        gear.box(main?wood[j%4]:bronze,0,s*r,c*r,main?2.12:.54,main?.225:r*.16,main?.57:r*.246,-a)
        if(main)gear.box(0xb18a5a,0,s*(r+.246),c*(r+.246),2.18,.105,.118,-a)
      }
      gear.pipe(iron,[-1.17,0,0],[1.17,0,0],r*.27)
      gear.pipe(brass,[-1.28,0,0],[-1.18,0,0],r*.18)
      const obj=gear.finish(group,main?'Overshot wheel':'Pump gear',false,x,y,z)
      ticks.push(t=>obj.rotation.x=t*ratio)
    }
    cog(9.5,4.56,16,3.98,32,.31,true)
    cog(7.48,4.56,16,1.66,24,.31)
    cog(7.48,3.28,18.35,.91,13,-.31*24/13)
    b.pipe(iron,[7.1,4.56,16],[15,4.56,16],.43)
    for(const x of [7.7,11.45]){
      for(const k of [-1,1]){
        b.beam(oak,[x,0,16+k*3.62],[x,4.61,16],.46)
        b.beam(honey,[x-.15,0,16+k*3.62],[x-.15,4.61,16],.19)
      }
      b.box(iron,x,4.56,16,.64,.9,1.26)
      b.box(brass,x,4.93,16,.69,.1,1.3)
    }
    for(let i=0;i<9;i++){
      b.rock(stones[i%6],10+random()*1.1,1+i*1.13,-.12,6.2,3.8,3.1,.16,random())
    }
    for(const k of [-1,1]){
      b.box(oak,9.5+k*1.13,8.92,6.72,.27,.8,14.95)
      b.box(honey,9.5+k*1.13,9.34,6.72,.26,.09,14.96)
      for(let j=1;j<=13;j+=4){
        timber(b,9.5+k*1.25,0,j,8.82,.39)
        b.beam(oak,[9.5+k*1.29,6.71,j],[9.5+k*1.29,8.48,j+1.86],.27)
        b.box(iron,9.5+k*1.25,8.94,j,.48,1.02,.157)
      }
    }
    b.box(oak,9.5,8.5,6.72,2.6,.3,14.95)
    l.used=true;l.box(0x479da9,9.5,9.02,6.83,2,.066,14.6)
    // This low bed stays visible even when the camera cuts away the wheel.
    const wetBed=parts(),wetLight=parts()
    wetBed.box(0x183f54,9.5,.096,15,4,.13,25.9)
    for(let k=0;k<25;k++){
      for(const x of [7.68,11.32]){
        wetBed.rock(k%2?blue:slate,x,.17,k+3,.46,.6,1.48,.13,random())
        if(k%3===0)wetBed.rock(0x49683f,x,.43,k+3,.39,.15,.85)
      }
      wetLight.box(k%3?0x287985:0x367d88,9.5,.19,k+3.26,3.34,.04,1.038)
    }
    wetBed.finish(root,'Race bed')
    wetLight.finish(root,'Wheelrace water',true)
    const stream=parts()
    for(let i=0;i<24;i++){
      const x=8.65+random()*1.74
      stream.beam(i%3?0x65c4cb:0xe1f4df,[x,9.06,14],[x,8.46,15.15],.083)
      stream.box(0x9de6e2,x,9.088,random()*12+.4,.036,.024,.52)
      const z=random()*22+3
      stream.box(i%5?0x72babe:0xa6dbd9,x,.224,z,.28,.017,.054)
    }
    const current=stream.finish(group,'Race current',true)
    ticks.push(t=>{current.position.z=(t*1.8)%1-.26;current.position.y=.013*Math.sin(t*2)})
    // A second cascade feeds the race through a crack in the rear wall.
    for(let i=0;i<12;i++){
      const x=8.79+i*.134
      l.beam(i%4===0?0xb2edf0:0x529eb1,[x,10.65+random()*.37,-.23],[x,9.03,1.8+random()*.2],.156)
    }
    for(let j=0;j<8;j++){
      const z=2.4+j*1.3
      b.box(0x544133,9.5,.24,27.36+j*.086,3.73,.17,.044)
      b.box(iron,9.5,.37,27.42+j*.082,.069,.26,.12)
      b.rock(0xa4cbca,8.4+random()*2.2,.3,z,.21,.043,.09)
    }
    for(let i=0;i<3;i++){
      const fish=parts()
      fish.rock(i===0?0xcaa25f:0x76b8b7,0,0,0,.18,.12,.53)
      fish.tip(0x93c1bb,0,0,-.29,.18,.2,.1,pi/2)
      const f=fish.finish(root,'Bream',false)
      ticks.push(t=>{const a=i*2.09+t*.8;f.position.set(9.48+1.03*Math.cos(a),.249,24+Math.sin(a)*1.9);f.rotation.y=-a})
    }
    const drift=parts()
    drift.box(honey,0,0,0,.61,.074,.18,0,.6)
    drift.box(oak,.3,.014,-.32,.34,.08,.12)
    const debris=drift.finish(root,'Driftwood',false)
    ticks.push(t=>debris.position.set(9.6+Math.sin(t*.81)*.41,.269+.012*Math.sin(t*2),26.72+.28*Math.sin(t)))
    for(let i=0;i<2;i++){
      const x=13.72+i*1.65
      b.pipe(copper,[x,.2,14.63],[x,4.1,14.63],1.5)
      for(const y of [.32,1.4,3.54,4.12])b.pipe(brass,[x,y,14.63],[x,y+.16,14.63],1.59)
      b.pipe(iron,[x,4.12,14.63],[x,6,14.63],.29)
      b.pipe(copper,[x,1.3,14.63],[x,1.3,20.57],.41)
      const piston=parts()
      piston.pipe(blue,[0,0,0],[0,1.52,0],.55)
      piston.box(brass,0,1.5,0,1.04,.26,.68)
      const p=piston.finish(group,'Piston',false)
      ticks.push(t=>p.position.set(x,4.18+.4*Math.cos(t*.31*24/13+pi*i),14.63))
    }
    // Oil-darkened rear manifold, failed pressure line and replacement sections.
    for(const x of [13.65,14.9]){
      b.pipe(copper,[x,.29,20],[x,2.6,20],.74)
      for(const y of [.4,1.4,2.6])b.pipe(brass,[x,y,20],[x,y+.12,20],.86)
    }
    b.pipe(iron,[13.6,2.62,20],[14.9,2.62,20],.41)
    b.pipe(copper,[10,1.59,28],[10,1.59,29.45],.8)
    for(let j=0;j<8;j++)b.box(iron,8.08+j*.412,.65,28.24,.14,1.2,1.7)
    for(const x of [8,11])timber(b,x,0,28.6,2.36)
    b.box(oak,9.5,2.1,28.57,3.85,.3,.26)
    lamp(b,l,10.93,1.38,29.02)
    for(const k of [13,19]){
      for(const x of [4.35,5.07])timber(b,x,0,k,3.86,.46)
      b.pipe(copper,[4.02,2.84,k],[5.3,2.84,k],.53)
      lamp(b,l,3.72,2.1,k,1.02)
    }
    b.pipe(copper,[4.44,3.71,13],[4.44,3.71,19],.391)
    for(let k=13;k<=19;k++)b.pipe(brass,[4.44,3.71,k],[4.44,3.71,k+.105],.472)
    for(let i=0;i<4;i++){
      const x=i===3?8.37:7.99+i*.66,z=i===3?24:10.87
      const dam=parts()
      dam.rock(0xa7edee,0,0,0,.078,.2,.084)
      const drop=dam.finish(group,'Drip',true)
      const ripple=parts();ripple.hoop(0x80cfce,0,0,0,.51,'y')
      const circle=ripple.finish(group,'Ripple',true)
      ticks.push(t=>{
        const q=(t*.78+i*.37)%1
        drop.position.set(x,3.8-q*q*3.55,z)
        circle.position.set(x,.244,z);circle.scale.setScalar(.12+.94*q)
      })
    }
  })
  section('Service gantry',(group,b,l)=>{
    for(let k=2;k<36;k++){
      const h=gantryHeight(shaftZ+k),j=gantryHeight(shaftZ+k+1)
      b.beam(k%3?oak:honey,[6,h+.028,k],[6,j+.028,k+1],1.06,.123)
      for(const x of [5.53,6.47])b.beam(brass,[x,h+.13,k],[x,j+.13,k+1],.102)
      if(k%5===3)b.box(iron,6,h-.064,k,1.24,.12,.28)
    }
    for(const k of [2,36]){
      b.box(honey,6,.107,k,1.54,.152,1.05)
      for(const x of [5.4,6.6])b.box(brass,x,.2,k,.13,.05,1.08)
    }
  })
  function cart(parent,x,z,loaded,tilt=0){
    const b=parts()
    for(const k of [-1,1]){
      b.box(iron,k*.62,.74,0,.16,.77,1.89,0,0,-k*.19)
      b.box(oak,0,.74,k*.92,1.41,.73,.12)
      for(const y of [.5,1.07]){
        b.box(honey,k*(y*.23+.56),y,0,.085,.11,1.94)
        b.box(bronze,0,y,k*.967,1.56,.137,.088)
      }
      for(const j of [-1,1]){
        b.pipe(black,[k*.46,.39,j*.56],[k*.71,.39,j*.56],.51)
        b.pipe(brass,[k*.704,.39,j*.56],[k*.745,.39,j*.56],.21)
      }
    }
    b.box(iron,0,.43,0,1.6,.22,2)
    if(loaded)for(let j=0;j<13;j++)b.rock(j%4?slate:teal,random()-.5,1.07+random()*.2,random()*1.4-.7,.48,.48,.54,.4,random())
    const obj=b.finish(parent,'Ore tram',false,x,0,z)
    obj.rotation.z=tilt
    return obj
  }
  // Miners are animated set pieces inside the inaccessible working bays.
  function crew(parent,x,y,z,job,heading){
    const human=new T.Group();human.position.set(x,y,z);human.rotation.y=heading;parent.add(human)
    const b=parts(),skin=0xbd7b4c,coat=job==='boss'?0x973b29:job==='porter'?0x386372:0x86613a
    b.box(coat,0,1,0,.48,.63,.32)
    b.box(0x3e3028,0,.81,0,.5,.11,.34)
    b.box(brass,0,.82,.185,.116,.083,.042)
    b.rock(skin,0,1.49,.023,.406,.475,.423,.06,.31)
    b.rock(0x3b271f,0,1.39,.115,.34,.29,.28)
    b.pipe(job==='boss'?iron:brass,[0,1.59,0],[0,1.78,0],.44)
    b.box(honey,0,1.6,.041,.5,.049,.48)
    b.box(cream,0,1.665,.226,.104,.102,.068)
    for(const k of [-1,1]){
      b.box(bronze,k*.156,1.09,.173,.064,.47,.067)
      b.box(black,k*.094,1.535,.215,.049,.036,.024)
      const limb=parts()
      limb.box(0x3a4354,0,-.316,0,.19,.574,.19)
      limb.box(black,0,-.62,.035,.204,.21,.31)
      const boot=limb.finish(human,'Boot',false,k*.129,.73,0)
      if(job==='porter')ticks.push(t=>boot.rotation.x=k*.38*Math.sin(t*5)*Math.cos(t*.34))
    }
    b.finish(human,'Shift '+job)
    const arms=parts()
    for(const k of [-1,1]){
      arms.beam(coat,[k*.283,0,0],[k*.325,-.209,.183],.165)
      arms.beam(skin,[k*.325,-.209,.183],[k*(job==='porter'?.292:.07),-.143,.486],.121)
    }
    if(job==='miner'){
      arms.beam(honey,[0,-.38,.418],[0,.51,.788],.083)
      arms.beam(iron,[0,.63,.48],[0,.41,1.06],.096)
      arms.beam(blue,[0,.41,1.06],[0,.286,1.22],.063)
    }else if(job==='boss')arms.box(cream,0,-.12,.53,.55,.38,.048,-.78)
    const jobArms=arms.finish(human,job+' arms',false,0,1.23,0)
    if(job==='miner')ticks.push(t=>{jobArms.rotation.x=-.11+.93*Math.sin(t*3.2+x);human.rotation.x=.076+.092*Math.sin(t*3.2+x)})
    if(job==='boss')ticks.push(t=>jobArms.rotation.x=.1*Math.sin(t*1.8))
    return human
  }
  section('Sorting and haul road',(group,b,l)=>{
    for(let k=0;k<12;k++)b.box(wood[k%5],-10,.146,10+k,6.82,.29,.968)
    for(const z of [10,15,21]){
      for(const x of [-13,-7]){
        timber(b,x,.23,z,4.25)
        b.beam(oak,[x,3.16,z],[x+(x===-13?1:-1),4.37,z],.27)
        b.box(iron,x,4.27,z,.62,.24,.69)
      }
      b.box(honey,-10,4.49,z,6.97,.31,.27)
      lamp(b,l,-6.82,3.08,z+.25)
    }
    for(let i=0;i<10;i++){
      const z=11+i
      b.rock(stones[i%6],-13,1.29,z,1.9,3.78,2.24,.48,i)
      if(i%3===0)b.rock(0x73a2ab,-12.26,1.54,z,.59,.74,.57,.69,i)
    }
    for(const z of [12,17])crew(group,-11.04,.29,z,'miner',-pi*.5)
    crew(group,-7.87,.29,19.46,'boss',pi*.66)
    const tram=cart(group,-5,16,true),porter=crew(group,-5,0,14.5,'porter',0)
    ticks.push(t=>{
      const a=t*.34,z=16+3.03*Math.sin(a),dir=Math.tanh(6*Math.cos(a))
      const siding=Math.floor((a+pi/2)/tau)%2===0
      const split=siding?Math.max(0,z-16)/3.03:0
      tram.position.set(-5-split,0,z);tram.rotation.y=split>0?-.318:0
      porter.position.set(-5-split-.62*(1-dir*dir),0,z-dir*1.56)
      porter.rotation.y=(1-dir)*pi/2
    })
    const yard=cart(group,-8.5,12,false);yard.position.y=.25
    const broken=cart(group,-17.3,15.61,true,-.71);broken.position.y=.41;broken.rotation.y=.72
    for(let k=0;k<11;k++)b.rock(stones[k%5],-17+random(),.16,15+random()*3,.48,.53,.58,.63,k)
    // Crane, chain, travelling bucket and tipping hopper.
    timber(b,-8.38,.25,16,6.31,.62)
    b.beam(honey,[-8.48,6.5,16],[-4.86,6.5,16],.38)
    b.beam(oak,[-8.48,4.18,16],[-6.19,6.5,16],.34)
    for(const x of [-5.18,-8.35])b.hoop(brass,x,6.61,16,.37,'z')
    b.beam(black,[-8.35,6.98,16],[-5.18,6.98,16],.061)
    const bucket=parts()
    bucket.pipe(iron,[0,-.36,0],[0,.36,0],1.08)
    for(const j of [-1,1]){
      bucket.hoop(brass,0,j*.34,0,.54,'y')
      bucket.beam(iron,[0,.86,0],[j*.5,.36,0],.078)
    }
    for(let i=0;i<7;i++)bucket.rock(i%3?blue:teal,random()*.6-.3,.41,random()*.6-.3,.42,.34,.41,0,i)
    const load=bucket.finish(group,'Tipping bucket',false,-5.18,3.95,16)
    const chainParts=parts()
    for(let j=0;j<13;j++)chainParts.hoop(j%2?brass:iron,0,-.155*j,0,.104,j%2?'x':'z')
    const chain=chainParts.finish(group,'Chain',false,-5.18,6.45,16)
    const spill=parts()
    for(let i=0;i<7;i++)spill.rock(i%2?blue:teal,random()*.58-.3,random()*.48,random()*.58-.3,.23,.27,.26,0,i)
    const stonesOut=spill.finish(group,'Ore pour')
    ticks.push(t=>{
      const phase=(.34*t/tau+.27)%1,h=3.48+.67*Math.cos(t*.68)
      const turn=Math.max(0,1-Math.abs(phase-.27)*8)
      load.position.y=h;load.rotation.z=2.19*turn
      chain.scale.y=(6.45-h-.62)/1.95
      stonesOut.visible=phase>.24&&phase<.33
      stonesOut.position.set(-5.12,h-.32-2.43*((phase-.24)/.09),16)
    })
    for(const z of [14,19]){
      b.box(oak,-9.46,1.18,z,1.18,.16,2.15)
      for(const k of [-.82,.82])b.box(black,-9.46,.68,z+k,.78,.9,.18)
      for(let j=0;j<12;j++)b.rock(j%3?blue:teal,-9.84+random()*.76,1.39,z+random()*1.62-.81,.22,.23,.31,.13,j)
    }
  })
  section('Mess room and fork',(group,b,l)=>{
    for(const x of [-9.86,-6.12]){
      timber(b,x,0,25.28,3.25)
      timber(b,x,0,27.95,2.65)
    }
    for(let i=0;i<10;i++)b.box(wood[i%5],-10.03+i*.45,3.09,26.56,.442,.156,3.91,.229)
    for(const k of [-1,1]){
      b.box(honey,-8,.54,26.52+k,3.83,.19,.46)
      for(const j of [-1,1])b.box(black,-8+j*1.47,.28,26.52+k,.16,.54,.36)
    }
    b.box(oak,-8,1,26.52,3.69,.18,1.21)
    for(const x of [-9.32,-6.68])b.box(black,x,.5,26.52,.18,.98,.76)
    for(const x of [-9.1,-7.98,-6.79]){
      b.pipe(cream,[x,1.11,26.52],[x,1.16,26.52],.53)
      b.rock(honey,x,1.22,26.52,.49,.23,.27,.07,.2)
      b.pipe(0xa6b0ac,[x+.36,1.1,26.24],[x+.36,1.39,26.24],.198)
      b.hoop(blue,x+.46,1.23,26.24,.068,'z')
    }
    lamp(b,l,-6.33,2.01,27.63)
    for(const x of [-3.36,3.36]){
      timber(b,x,0,29.55,3.92,.5)
      b.box(iron,x,3.84,29.55,.97,.18,.88)
      b.box(brass,x,3.97,29.55,.6,.18,.71)
      lamp(b,l,x,2.81,30.04)
      lamp(b,l,x,2.81,29.06)
      for(const k of [0,1])b.box(oak,x,.19+k*.36,29.62,1.64,.35,1.42)
    }
    b.box(black,3.47,1.96,29.17,2.83,1.04,.38)
    sign(group,'DROWNED ENGINE',3.47,1.96,28.96,2.76,.89,pi)
    b.box(black,-3.47,1.96,29.82,2.34,1,.33)
    sign(group,'D  ·  NORTH',-3.47,1.96,30.01,2.19,.84)
    for(const [x,z] of [[-3.73,29.1],[3.54,30.1],[-13.84,38.98]]){
      b.beam(oak,[x,.1,z],[x+.48,1.35,z],.092)
      b.beam(blue,[x-.03,1.58,z],[x+.86,1.19,z],.153)
      b.beam(iron,[x+.86,1.19,z],[x+1.04,.98,z],.069)
    }
    for(let i=0;i<8;i++)b.rock(i%3?blue:brass,7.95+random()*2,.1,30.06+random()*.62,.25,.23,.32,.6,i)
    b.box(oak,9.5,.84,29.16,1.85,1.03,.78)
    b.box(bronze,9.5,1.54,28.76,1.88,.54,.13,.19)
    for(const k of [-1,1])b.box(iron,9.5+k*.56,.84,29.16,.114,1.14,.9)
  })
  // The turnout is driven by the return stroke of the haul chain.
  for(const s of [-.57,.57])beam(0xafa99e,[-5+s,.17,16],[-6+s,.17,19.8],.113)
  const handle=parts()
  handle.pipe(iron,[0,0,0],[0,1.1,0],.115)
  handle.rock(brass,0,1.17,0,.34,.28,.33)
  const lever=handle.finish(root,'Point lever',false,-4.8,.34,20.13)
  box(iron,-4.8,.18,20.13,.56,.36,.69)
  const points=parts()
  points.beam(0xb6ada1,[0,0,0],[0,0,2.76],.08)
  const moving=points.finish(root,'Switch blade',false,-4.43,.185,16)
  ticks.push(t=>{
    const branch=Math.floor((.34*t+pi/2)/tau)%2===0
    lever.rotation.x=branch?-.67:.67;moving.rotation.y=branch?-.318:0
  })
  // Copper return line marks the route south without obstructing its running surface.
  for(let j=1;j<lines[0].length;j++){
    const a=lines[0][j-1],b=lines[0][j]
    pipe(copper,[a[0]+1.38,.042,a[1]],[b[0]+1.38,.042,b[1]],.133)
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2.8)
    for(let k=0;k<n;k++){
      const x=a[0]+1.38+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n
      box(brass,x,.081,z,.248,.107,.115)
    }
  }
  for(const [x,z] of [[-15,37],[-12,38],[-9,6],[14,20],[8,29]]){
    for(let i=0;i<8;i++)rock(i%2?0x477648:0x7f874c,x+random()-.5,.14,z+random()-.5,.74,.38,.52,.06,i)
  }
  // Floor debris is shallow enough for a full running stride.
  for(let i=0;i<174;i++){
    const x=random()*52-26,z=random()*49+1
    if(Math.abs(x)<3||Math.abs(x-6)<1.6)continue
    const r=random()*.22+.063
    rock(i%5?pick(stones):0x537776,x,.041,z,r*1.38,r*.64,r,.16,i)
  }
  // Rotating contact shadows and local highlights require no shadow map.
  const shadow=parts()
  for(let k=0;k<9;k++){
    const a=tau*k/9
    shadow.beam(0x19292f,[0,.02,0],[3.5*Math.sin(a),.02,3.5*Math.cos(a)],.14,.12)
  }
  const spokes=shadow.finish(sections[1],'Spoke shade',false,9.55,.21,16)
  ticks.push(t=>spokes.rotation.y=t*.31)
  // Old workings on the north bench. A boarded passage ends in a dark dogleg.
  for(const [x,z,k] of [[-13,2,1],[14,2,-1]]){
    box(0x0b151f,x,1.65,z+.07,3.5,3.76,.43)
    for(let i=0;i<3;i++){
      const w=1.94-.33*i
      for(const s of [-1,1])box(i?bronze:oak,x+s*w,1.56,z+.53-i*.1,.226,3.21-i*.31,.224)
      box(i?bronze:honey,x,3.25-i*.29,z+.53-i*.1,w*2+.23,.24,.19)
    }
    for(const s of [-1,1]){
      beam(iron,[x+s*.25,.12,z+.29],[x+s*.76,.08,z+2.7],.087)
      beam(oak,[x+s*1.75,.37,z+.75],[x-s*1.75,2.38,z+.75],.212)
    }
    lamp(f,lit,x+k*1.92,2.45,z+.67,.75)
  }
  // Ruptured flywheel and a high water mark below a disused pressure pipe.
  const wreckX=-14.27
  for(let j=0;j<9;j++){
    const a=.42*j,c=a+.39
    const arc=t=>[wreckX+Math.cos(t)*1.09,1.04+Math.sin(t)*1.09,39.26]
    beam(copper,arc(a),arc(c),.214)
    if(j%2===0)beam(brass,[wreckX,1.04,39.26],arc(a),.092)
  }
  pipe(iron,[-14.28,1.04,38],[-14.28,1.04,39.42],.38)
  pipe(copper,[-13.51,2.97,38.3],[-12.7,1.84,38.71],.41)
  pipe(copper,[-12.16,1.12,39],[-12.27,.17,38.54],.43)
  const stain=0x8fb2ad
  for(let k=0;k<7;k++){
    rock(stain,-15.23+.44*k,1.59+random()*.06,39.27,.57,.105,.23,0,.39)
    tip(0xc8bba4,-12.62+random()*.34,1.67,38.77,.137,.36,.112,pi)
  }
  for(let i=0;i<16;i++)rock(0x413325,-13+random()*1.43,.16,39.28+random(),.42,.32,.24,.39,i)
  // A wet side channel, a leak and patches of calcite under the pump.
  for(let i=0;i<42;i++){
    const z=3.6+i*.54,x=10.31+.39*Math.sin(z*.83)
    rock(0x347785,x,.237,z,1.15,.036,.93,0,.3)
    if(i%3===0)rock(0x6ab9bc,x,.266,z,.61,.037,.144)
    if(i%4===1)rock(0xb4ae87,11.32,.36,z,.34,.19,.61)
  }
  const surge=parts()
  for(let i=0;i<8;i++)surge.rock(0xb2ded8,Math.sin(i*2.4)*1.23,0,.58*Math.cos(i*.82),.57,.084,.11)
  const pulse=surge.finish(root,'Pump discharge',true)
  ticks.push(t=>{
    const q=(t*.31*24/13/tau)%1
    pulse.position.set(9.5,.29,20.9+5.9*q)
    pulse.scale.y=.35+2.33*Math.sin(pi*q)
  })
  const shaft=parts()
  shaft.pipe(iron,[0,0,-5],[0,0,4.5],.36)
  for(let j=-5;j<5;j++){
    shaft.pipe(brass,[0,0,j],[0,0,j+.11],.53)
    shaft.box(copper,0,.187,j+.36,.13,.135,.65)
  }
  const spindle=shaft.finish(sections[1],'Wall mounted pump spindle',false,13.76,3.92,16)
  for(const z of [12,16,20])box(iron,13.75,3.56,z,.84,.41,.42)
  ticks.push(t=>spindle.rotation.z=-t*.31*24/13)
  // Physical steps, fixtures and maintenance gear on the bank beside the workshop.
  for(let i=0;i<4;i++){
    const x=-8.04+.84*i
    box(oak,x,.48,11.04,.66,.86,.74)
    for(const y of [.26,.61,.87])hoop(honey,x,y,11.04,.37,'y')
    for(let j=0;j<5;j++)rock(i%2?blue:bronze,x+random()*.38-.2,.92,10.84+random()*.4,.21,.24,.25,.16,j)
  }

  // Setts crown the haul road on both sides, then fall away to the drains.
  for(const [x,z,w,h] of [[-3,13,2,10],[2,13,2,10],[-23,26,8,2],[15,46,9,3],[-28,39,6,3]]){
    for(let i=0;i<w;i++)for(let j=0;j<h;j++){
      const u=x+i,v=z+j,y=settHeight(u,v)
      if(y<.001&&random()<.17)continue
      box(pick([0x505860,0x545451,0x786d60,0x5b6060]),u,y*.5+.015,v,.916,.04+y,.905,0,(random()-.5)*.11)
    }
  }
  // An insulated return pipe leads southwest along the same side as the engine route.
  pipe(copper,[.93,.104,35],[-4,.12,38],.186)
  for(const [x,z] of [[-4,38],[-8,42],[-12,46],[-16,50],[-20,54]]){
    pipe(copper,[x,.12,z],[x-4,.12,z+4],.186)
    pipe(brass,[x,.12,z],[x-.17,.12,z+.17],.265)
  }
  // Return main disappears through a sealed floor flange at the edge of the worksite.
  pipe(iron,[-24,0,58],[-24,.22,58],.61)
  // Shut-off valve physically connected to the eastern wash.
  const inlet=parts()
  inlet.hoop(copper,0,0,0,.58,'z')
  for(let i=0;i<6;i++)inlet.beam(brass,[0,0,0],[.58*Math.cos(i*pi/3),.58*Math.sin(i*pi/3),0],.077)
  const inletWheel=inlet.finish(root,'Mithril intake',false,19.5,1.59,47.56)
  ticks.push(t=>inletWheel.rotation.z=.21*Math.sin(.31*24/13*t))
  for(const s of [-1,1]){
    // Daylight strips on the rock and floor line up with the two narrow roof cracks.
    const wedge=new T.Mesh(new T.CylinderGeometry(.15,1.37,9.6,8,1,true),
      new T.MeshBasicMaterial({color:0xc5e8ff,transparent:true,opacity:.052,depthWrite:false,blending:T.AdditiveBlending}))
    wedge.position.set(s*3.41,4.64,1.69);wedge.rotation.z=s*-.26;wedge.scale.z=.38;root.add(wedge)
    lit.box(0xc8efff,s*4.72,9.16,1.69,1.23,.16,.36)
  }

  // The low return main reaches the engine feed at the edge of the north workings.
  const returnLine=parts()
  for(const [x,z,u,v] of [[9.6,29.3,4.9,31],[4.9,31,.93,35],[-24,58,-25.32,59.32]]){
    returnLine.pipe(copper,[x,.11,z],[u,.11,v],.24)
    for(let j=0;j<3;j++){
      const at=a=>[x+(u-x)*a,.11,z+(v-z)*a]
      returnLine.pipe(brass,at(j/3),at(j/3+.055),.31)
    }
  }
  for(const side of [-1,1]){
    const x=side*3.45
    returnLine.box(0x1d2b33,x,1.18,29.57,1.76,.5,.55)
    returnLine.box(bronze,x,1.46,29.57,1.82,.074,.63)
  }
  sign(root,'PUMP   /   D',3.45,1.18,29.27,1.71,.42,pi)
  // A broken outlet feeds a chalk-stained catch basin below the pipe.
  const cx=14.61,cz=21.16
  returnLine.pipe(copper,[cx,1.41,20.06],[cx,1.41,cz],.47)
  returnLine.pipe(brass,[cx,1.41,cz-.17],[cx,1.41,cz+.04],.554)
  returnLine.pipe(black,[cx,1.41,cz+.04],[cx,1.41,cz+.06],.323)
  for(let j=0;j<13;j++){
    const a=j*2.4,r=.55+.15*Math.sin(a*4)
    const x=cx+Math.cos(a)*r,z=cz+.34+Math.sin(a)*r*.54
    returnLine.rock(j%2?0xa5a489:0x708579,x,.14,z,.34,.26,.24,.28,a)
    if(j%3===0)returnLine.tip(0xc3bd9e,x,.31,z,.13,.34,.11)
  }
  for(let j=0;j<5;j++)lit.rock(0x488c96,cx+.21*Math.cos(j*2),.089,cz+.31+.16*Math.sin(j*2),.82,.095,.51)
  const drip=parts()
  for(let j=0;j<4;j++)drip.rock(0x91ccd2,Math.cos(j*2)*.08,-j*.089,.018*j,.092,.21,.088)
  const leak=drip.finish(root,'Broken return outlet',true)
  ticks.push(t=>{const q=t*1.4%1;leak.position.set(cx,1.39-1.19*q*q,cz+.12+.23*q)})
  returnLine.finish(root,'Return main')
  // Face the mill spur toward the mineral seam. Keep the switch and footpath open.
  for(const [x,z,u,v] of [[-20,35,-23.43,35],[26,33,30.36,33.41]]){
    const n=Math.round(Math.hypot(u-x,v-z))
    for(let j=0;j<n;j++)box(wood[j%4],x+(u-x)*j/n,.047,z+(v-z)*j/n,.23,.094,1.64)
    for(const side of [-.57,.57])beam(0x948b7c,[x,.151,z+side],[u,.151,v+side],.09)
  }

  // Gullies, turntable and ore debris are foot-level. They do not consume extra combat tiles.
  const banks=parts(),water=parts()
  for(const [x,z] of [[-29.3,43.9],[-30.5,37.7],[-24.1,40.4],[15,47.8],[22.2,48.3],[19.5,52.3],[31.5,33.5]]){
    for(let j=0;j<14;j++){
      const a=j*2.4,r=.78+random()**2*1.19
      const size=.092+random()**2*.37
      banks.rock(j%3?pick(stones):x>28?iron:0x4b94ae,x+r*Math.cos(a),.048,z+r*Math.sin(a),size*1.67,size*.47,size,.11,a,.13)
    }
  }
  for(const [u,v] of [[18.95,48.55],[17.5,49.23],[16,49.66],[15.35,50.53],[13.35,51.18],[11.6,51.14],[9.72,50.61]]){
    for(const s of [-1,1])for(let j=0;j<4;j++){
      const x=u+random()*1.9-.95,z=v+s*(.79+random()*.25)
      banks.rock(j===1?0x557457:pick(stones),x,.056,z,.44+random()*.51,.14+random()*.18,.39+random()*.19,.12,random(),.09)
      if(j===1)banks.rock(0xb0bea1,x,.149,z,.38,.073,.23,.071,.26)
    }
  }
  for(let j=0;j<9;j++){
    banks.box(wood[j%5],13.29,.092,49.65+j*.39,2.28,.129,.37,0,-.25+random()*.04)
    for(const s of [-1,1])banks.box(iron,13.29+s*.83,.166,49.65+j*.39+s*.21,.089,.03,.083)
  }
  for(const s of [-1,1])banks.box(oak,13.29+s*.93,.07,51.21,.19,.119,3.84)
  banks.box(black,8.78,.034,49.19,1.7,.04,1.49)
  for(let k=0;k<10;k++)banks.box(iron,8.03+k*.166,.075,49.19,.086,.08,1.55)
  for(const s of [-1,1])banks.box(bronze,8.78,.075,49.19+s*.76,1.83,.097,.09)
  for(let j=0;j<11;j++)water.rock(j%3?0x92c7cf:0xdbede1,(random()-.5)*1.13,.057,(random()-.5)*.55,.21,.056,.094,.09,.23)
  const froth=water.finish(root,'Wash foam',true)
  ticks.push(t=>{
    const q=(t*.44)%1
    froth.position.set(19.46-1.97*q,.043,47.94+1.63*q)
    froth.scale.setScalar(.21+Math.sin(pi*q)*.94)
  })
  // Make the old broken pump visible from the rail fork, on the exposed southwest face.
  const hub=[-15.32,1.62,39.37],axis=.77
  const edge=(t,r)=>[hub[0]+r*Math.cos(t)*Math.cos(axis),hub[1]+r*Math.sin(t),hub[2]+r*Math.cos(t)*Math.sin(axis)]
  for(let j=0;j<15;j++){
    const a=j*.32+.5
    banks.beam(j%2?copper:bronze,edge(a,1.29),edge(a+.325,1.29),.19)
    if(j%3===0)banks.beam(brass,hub,edge(a,1.29),.137)
    banks.box(iron,...edge(a,1.43),.29,.29,.23,0,-axis,a)
  }
  banks.pipe(iron,[-14.45,1.62,38.5],[-15.53,1.62,39.58],.53)
  banks.pipe(brass,[-15.53,1.62,39.58],[-15.65,1.62,39.7],.37)
  banks.beam(oak,[-15.15,1.34,38.95],[-15.15,3.33,38.95],.28)
  banks.beam(oak,[-15.15,3.22,38.95],[-16.18,3.22,38.95],.21)
  lamp(banks,lit,-16,2.59,38.95,.82)
  for(let j=0;j<14;j++){
    const a=j*.449
    banks.box(wood[j%5],-23.45+1.77*Math.cos(a),.059,35+1.77*Math.sin(a),.71,.094,.54,0,pi/2-a)
    banks.box(bronze,-23.45+1.79*Math.cos(a),.117,35+1.79*Math.sin(a),.17,.029,.103,0,pi/2-a)
  }
  for(const s of [-1,1])banks.beam(0x9b8875,[-23.45+s*.57,.141,35],[-23.94+s*.57,.141,39.15],.091)
  for(let j=0;j<5;j++)banks.box(wood[j],-23.45-j*.099,.057,35.39+j*.79,1.67,.12,.24,0,-.12)
  for(let i=0;i<15;i++){
    const u=-21+i*.46,v=38.5+i*.29
    banks.rock(i%3?0x6a716e:0x786250,u,.009,v,1.05,.138,1.42,.013,i*.51)
  }
  banks.finish(root,'Rail salvage and wash bed')


  if(lit.used)lit.finish(root,"Abandoned drifts",true)
  // Western dressing mill. It faces the guarded rail and leaves the west flank open.
  section('Guarded mill',(group,b,l)=>{
    const ox=-23,oz=23
    for(let j=0;j<10;j++){
      const x=ox-4.25+j
      b.rock(stones[j%6],x,2.28,oz-1.9,3.55,6+random()*3,3.33,.14,j,.24)
      b.rock(0x415369,x,1.05,oz-1.08,2.47,2.6,1.71,.32,j)
    }
    for(let j=0;j<16;j++)b.box(wood[j%4],ox-4.5+j*.6,.29,oz,.59,.57,3.65)
    for(const k of [-4.33,-1.52,1.52,4.33]){
      const x=ox+k
      timber(b,x,0,oz+1.53,5.7,.48)
      timber(b,x,0,oz-.68,6.14,.48)
      for(const s of [-1,1])b.beam(honey,[x,4.1,oz+1.53],[x+s*.87,5.47,oz+1.53],.21)
      b.box(bronze,x,5.58,oz+.37,.25,.23,4.56,.19)
      lamp(b,l,x,3.57,oz+1.83,.84)
    }
    b.box(oak,ox,5.35,oz+1.59,10.46,.33,.36)
    for(let j=0;j<18;j++){
      const x=ox-4.86+j*.57
      b.box(j%3?0x345268:0x52717a,x,5.94,oz+.25,.56,.137,4.71,.21)
      if(j%3===0)b.box(copper,x,6.03,oz+.25,.096,.082,4.7,.21)
    }
    for(const x of [ox-2.95,ox+2.95]){
      for(let j=0;j<4;j++){
        b.box(wood[j],x,1.16+j*.46,oz+.83,1.19+.31*j,.45,1.58)
        b.box(iron,x,1.31+j*.46,oz+.87,1.29+.31*j,.083,1.65)
      }
      for(let i=0;i<15;i++)b.rock(i%4?slate:teal,x+random()*1.73-.86,2.94+random()*.2,oz+.33+random(),.57,.51,.44,.1,i)
      for(const k of [-1,1])b.beam(iron,[x+k*.55,.86,oz+1.78],[x+k*1.04,2.91,oz+1.78],.107)
    }
    const lift=parts()
    lift.hoop(copper,0,0,0,1.19,'z')
    lift.hoop(brass,0,0,.09,1.02,'z')
    for(let i=0;i<10;i++){
      const a=i*tau/10
      lift.beam(honey,[0,0,0],[1.13*Math.cos(a),1.13*Math.sin(a),0],.108)
      lift.box(iron,1.26*Math.cos(a),1.26*Math.sin(a),0,.25,.19,.35,0,0,a)
    }
    const wind=lift.finish(group,'Hoist',false,ox,2.4,oz+1.33)
    ticks.push(t=>wind.rotation.z=.53*t)
    sign(group,'RIVET MILL',ox,4.65,oz+1.86,2.7,.69)
    for(const x of [-30,-28]){
      timber(b,x,0,29,3.25,.4)
      lamp(b,l,x,2.1,29.34,.81)
    }
    b.box(oak,-29,3.1,29,2.8,.38,.54)
    for(let k=0;k<5;k++)b.box(wood[k%4],-29,.43+k*.48,29,2.12,.43,.36)
    for(let i=0;i<13;i++)b.rock(stones[i%6],-29+random()*1.9-.95,.17,29.36,.46,.48,.53,0,i)
    for(let j=0;j<10;j++)b.box(black,-23.44,.046,25.03+j*1.01,1.9,.078,.21)
    for(const x of [-24.01,-22.87])b.box(0x7c7166,x,.115,30,.09,.086,10.04)
    // Protected overhead cable to the original one-tile winding drum.
    for(const k of [-.16,.16])b.beam(iron,[-20+k,5.35,24.5],[-20+k,2.5,31],.071)
  })
  // Eastern cut. New stone hugs the original collision island.
  section('Mithril wash',(group,b,l)=>{
    const x=18.5,z=43.5
    for(let i=0;i<16;i++){
      const a=i*tau/16,u=x+3.93*Math.sin(a),v=z+3.05*Math.cos(a)
      const top=4.4+Math.cos(a*3)*.92+random()*.55
      for(let j=0;j<3;j++)
        b.rock(pick(stones),u,j*1.69+.69,v,2.44,2.94,2.11,.17,a,.21)
      b.rock(blue,u,top,v,2.23,.49,2.16,.11,a,.18)
      b.rock(slate,u*.93+.07*x,top+.69,v,2.36,2.04,1.95,.17,a,.42)
    }
    for(const s of [-1,1]){
      const u=x+s*2.51
      timber(b,u,0,z+2.7,4.52,.46)
      b.beam(honey,[u,2.93,z+2.95],[u-s*1.11,4.32,z+2.95],.3)
      lamp(b,l,u,2.82,z+3.19)
      for(let j=0;j<7;j++){
        const y=.28+j*.48
        b.beam(slate,[u-.55,y,z+2.89],[u-.04,y+.25,z+2.86],.065)
      }
    }
    b.box(oak,x,4.48,z+2.73,6.53,.41,.68)
    b.pipe(copper,[x-3.22,4.83,z+2.71],[x+3.22,4.83,z+2.71],.285)
    for(let i=0;i<10;i++){
      const u=x-1.09+.64*Math.sin(i*.73),y=.53+i*.37
      b.rock(0x276493,u,y,z+3.69,.92,.78,.61,0,i,.29)
      l.rock(0x6ddadf,u+.17,y+.06,z+3.98,.28,.53,.194,0,.43,.71)
    }
    for(let i=0;i<8;i++){
      const u=x+.35+i*.13
      l.beam(i%3?0x3b879d:0x84c7ce,[u,4.65,z+3.06],[u+.42,2.05,z+4.08],.135)
      l.beam(0x499ca4,[u+.42,2.05,z+4.08],[u,.18,z+4.32],.143)
    }
    for(let j=0;j<9;j++){
      b.rock(0x36534d,x+random()*2,.22,z+4.04,.48,.31,.56,0,j)
      l.rock(0x458ba0,x+random()*1.49,.07,z+4.38,.57,.044,.61,0,j)
    }
    b.box(0x483933,x+.75,1.26,z+3.9,1.71,.18,.81)
    lamp(b,l,x-.6,3.36,z+4.14,.7)
  })

  sections[6].add(inletWheel)
  f.finish(root,'Ballast, ties and rubble')
  // Radiance is baked into the floor. The flame surface breathes independently.
  const bulbs=sections.flatMap(s=>s.children.filter(m=>m.name.endsWith(' highlights')))
  for(const lampGroup of bulbs){
    const g=lampGroup.geometry,p=g.attributes.position,c=g.attributes.color
    const d=new T.BufferAttribute(new Float32Array(p.count*3),3)
    let tips=0
    for(let j=0;j<p.count;j++){
      if(c.getX(j)>.97&&c.getY(j)>.88&&c.getZ(j)>.57&&c.getZ(j)<.65){
        d.setXYZ(j,.072,-.145,.033);tips++
      }
    }
    if(!tips)continue
    g.morphTargetsRelative=true
    g.morphAttributes.position=[d]
    lampGroup.updateMorphTargets()
    const phase=1.47*bulbs.indexOf(lampGroup)
    ticks.push(t=>lampGroup.morphTargetInfluences[0]=.44+.27*Math.sin(5.21*t+phase)+.2*Math.sin(9.34*t+phase))
  }
  // Do not submit tiny details that cannot be read across the chamber.
  const details=root.children.concat(sections[1].children).filter(m=>['Drip','Ripple','Bream','Driftwood','Wash foam','Pump discharge'].includes(m.name))
  const frustum=new T.Frustum(),proj=new T.Matrix4()
  root.updateWorldMatrix(true,true)
  const bounds=sections.map(group=>new T.Box3().setFromObject(group).expandByScalar(2))
  const workers=sections[3].children.filter(e=>e.isGroup)
  // Keep the full sweep inside each moving assembly's conservative bounds.
  return (time,hero,camera)=>{
    const animated=!reduced.matches
    const t=animated?time:0
    for(const move of ticks)move(t)

    const dz=hero.z-shaftZ
    for(const group of sections)group.visible=true
    for(const npc of workers)npc.visible=Math.hypot(hero.x-shaftX-npc.position.x,dz-npc.position.z)<24
    sections[5].visible=Math.hypot(hero.x-shaftX+23,dz-23)<45
    sections[6].visible=Math.hypot(hero.x-shaftX-18,dz-44)<45
    for(const m of details)m.visible=!camera||Math.hypot(hero.x-shaftX-m.position.x,dz-m.position.z)<19
    if(!camera)return
    frustum.setFromProjectionMatrix(proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(let i=0;i<bounds.length;i++)if(!frustum.intersectsBox(bounds[i]))sections[i].visible=false
    const cx=camera.position.x-shaftX,cz=camera.position.z-shaftZ
    // Hide just the obstructing structure if the eye passes behind it.
    const hx=hero.x-shaftX,head=(hero.shortcutY||0)+1.23
    for(let i=1;i<20;i++){
      const a=i/20,x=hx+(cx-hx)*a,z=dz+(cz-dz)*a,y=head+(camera.position.y-head)*a
      if(z<1.26&&Math.abs(x)<8&&y<9&&cz<dz)sections[0].visible=false
      if(x>6.96&&x<12.2&&z>11.6&&z<20.4&&y<9.4||x>4&&x<5.36&&Math.abs(z-16)>1.6&&Math.abs(z-16)<4.2&&y<4)sections[1].visible=false
      if(Math.abs(x-6)<.61&&Math.abs(y-gantryHeight(z+shaftZ))<.39&&z>=2&&z<=36)sections[2].visible=false
      if(x< -4.36&&x> -13.6&&z>9.5&&z<21.6&&y<5)sections[3].visible=false
      if(x< -17.5&&x> -28.5&&z>19.5&&z<25.5&&y<7)sections[5].visible=false
      if((x-18.5)**2+(z-43.5)**2<17&&y<6)sections[6].visible=false
      if(x< -5.45&&x> -10.56&&z>24.5&&z<28.58&&y<3.6)sections[4].visible=false
    }
  }
}
const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false}
export function wheelshaft(scene){
  let paint,group
  return (time,h,camera)=>{
    const close=Math.abs(h.x-shaftX)<72&&Math.abs(h.z-shaftZ-20)<67
    if(!close&&!paint)return
    if(!paint){
      group=new T.Group();scene.add(group)
      paint=createWorks(group)
    }
    group.visible=close
    if(close)paint(time,h,camera)
  }
}

