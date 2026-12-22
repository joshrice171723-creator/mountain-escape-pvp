import {skyScopes,skyOrb} from './gallery.js'
import {WALL_X,WALL_END} from './duel-venue.js'
import * as THREE from 'three'
// The parent doubles horizontal dimensions. Human-scale props contract
// around their own anchors to retain the original size.
export function addGalleries(root,material,{frame,block,quad,tri,tile,drum,ring,pennant,star,begin,finish}){
  const ivory=0xf8dda1,stone=0xc4a787,shadow=0x504358,gold=0xfac45a,bronze=0xb37836
  const blue=0x163756,azure=0x23648a,red=0xb62144,teal=0x098286
  const pieces=[],pi=Math.PI
  function save(name,level,side,anchorZ=level===114?108.5:null){
    const {p,c}=finish(),g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3))
    g.setAttribute('color',new THREE.Float32BufferAttribute(c,3))
    g.computeVertexNormals();g.computeBoundingSphere()
    const mesh=new THREE.Mesh(g,material)
    if(anchorZ!==null){
      mesh.scale.set(.5,1,.5)
      mesh.position.z=(98-anchorZ)*.5
    }
    mesh.name=name;mesh.receiveShadow=true
    root.add(mesh);pieces.push({mesh,level,side})
  }
  const local=(x,z,a=0)=>frame(-x,98-z,pi+a)
  // Flush bronze inlay. Double arrows mark Skywatch, singles the roof.
  function liftSeal(x,y,r,up,sky){
    const d=up?1:-1,h=y+.078
    ring(0x563722,x,0,.002,r,h,36)
    ring(0x926136,x,0,.036,r*.94,h+.007,36)
    ring(0x382f32,x,0,.002,r*.79,h+.015,36)
    ring(0xe7b457,x,0,r*.932,r*.968,h+.017,36)
    ring(0xfad07a,x,0,r*.765,r*.798,h+.02,36)
    for(let i=0;i<16;i++){
      const a=i*pi/8
      tile(i%4?bronze:ivory,x+Math.sin(a)*r*.864,Math.cos(a)*r*.864,.052*r,.052*r,h+.027)
    }
    for(const z of sky?[-.205,.175]:[0])for(const s of [-1,1]){
      const pt=(u,v)=>[x+s*u*r,h+.031,d*(z+v)*r]
      quad(0xffdb89,pt(0,.254),pt(.46,-.031),pt(.46,-.19),pt(0,.095))
    }
  }
  // Floor ends meet at butt joints. Each side cuts away independently.
  const sides=[[0,81,0,62.6],[27.1,103.55,pi/2,36.7],[0,126.1,pi,62.6],[-27.1,103.55,-pi/2,36.7]]
  for(const y of [5,10])for(const [side,[x,z,a,len]] of sides.entries()){
    begin();local(x,z,a)
    const tint=y===5?0x213d6d:0x85253b
    const slab=(c,h,w,d,offset=0)=>block(c,0,y+h,offset,len,w,d)
    slab(shadow,-.54,.32,8.28)
    slab(gold,-.26,.09,8.44)
    slab(stone,-.17,.16,8.4)
    tile(shadow,0,0,len,8.28,y-.008)
    const count=side%2?18:24,step=len/count
    for(let i=0;i<count;i++){
      const u=(i+.5)*step-len/2
      const masonry=[0xc7ad90,0xdac4a6,0xd3b897,0xbfa58c]
      for(let j=-2;j<=2;j++)tile(masonry[(i*3+j+4)%4],u,j*1.646,step-.025,1.623,y)
      tile(tint,u,0,step,2.88,y+.008)
      if(i%6===3)star(0xe3b669,u,0,.46,.158,y+.016,12)
      for(const sign of [-1,1]){
        tile(bronze,u,sign*1.52,step,.105,y+.012)
        tile(ivory,u,sign*1.347,step,.025,y+.015)
        // Leave the corner joints and staircase landings open.
        if(i===0||i===count-1||sign<0&&y===10||!side&&Math.abs(Math.abs(u)-20)<4||side%2===0&&Math.abs(u)>21)continue
        const v=sign*4.08
        block(0x86715e,u,y,v,step,.158,.18)
        block(ivory,u,y+.61,v,step,.087,.19)
        block(bronze,u,y+.564,v,step,.052,.16)
        for(const dx of [-.5,0]){
          const px=u+step*dx
          block(stone,px,y+.135,v,.11,.46,.125)
          block(ivory,px,y+.15,v,.195,.082,.175)
          block(0xdebf93,px,y+.495,v,.175,.071,.175)
          if(dx===0&&i%3===1)drum(gold,px,y+.697,v,.092,0,.14,6)
        }
      }
    }
    // Open arcades support the balconies without occupying the sand.
    for(let j=0;j<=count;j+=3){
      const u=j*step-len/2
      if(side%2&&z+Math.sin(a)*u<99)continue
      const v=-3.82
      block(shadow,u,y-5,v,.64,.4,.62)
      block(0xb3967b,u,y-4.6,v,.4,3.54,.4)
      block(0xe0c5a2,u,y-4.58,v,.53,.23,.52)
      block(0x856042,u,y-1.29,v,.48,.11,.47)
      block(0xe4c59a,u,y-1.18,v,.53,.13,.54)
      block(ivory,u,y-1.06,v,.64,.24,.61)
      block(bronze,u,y-.82,v,.85,.28,.74)
      // Tie the existing piers together above player clearance. No new posts.
      if(y===5&&j<count){
        const r=step*1.5,mid=u+r
        const stonePoint=(angle,radius,depth)=>[mid+Math.cos(angle)*(r-.18)*radius,
          2.34+1.72*Math.sin(angle)*radius,v+depth]
        for(let k=0;k<13;k++){
          const a=k*pi/13,b=(k+1)*pi/13
          const arch=(angle,t,d)=>stonePoint(angle,t,d)
          const key=k===6
          const front=key?.318:.254
          const low=key?.927:1
          const high=key?1.206:1.158
          quad(shadow,arch(a,low,-front),arch(a,low,front),arch(b,low,front),arch(b,low,-front))
          for(const sign of [-1,1]){
            const d=sign*front
            const wedge=(lo,hi,c,depth)=>quad(c,arch(a,lo,depth),arch(b,lo,depth),
              arch(b,hi,depth),arch(a,hi,depth))
            wedge(low,1.036,key?gold:bronze,d)
            wedge(1.036,high,key?gold:k%3===1?stone:ivory,d)
            const p=arch(a,high,d),q=arch(b,high,d)
            quad(stone,p,q,[q[0],4.46,d+v],[p[0],4.46,d+v])
          }
        }
        // Dual-sided inset capitals and lamps sit against existing piers.
        for(const sign of [-1,1]){
          const d=v+sign*.289
          block(bronze,u,2.31,d,.44,.12,.106)
          block(blue,u,2.45,d,.32,.85,.078)
          block(gold,u,2.58,d+sign*.054,.082,.61,.034)
          drum(bronze,u,2.29,d+sign*.12,.091,.158,.172,6)
          drum(0xffbb50,u,2.462,d+sign*.12,.136,.108,.273,6)
          drum(0xffe8a4,u,2.735,d+sign*.12,.108,0,.138,6)
        }
      }
      // Stepped stone haunches carry each arcade, with an inset team-color stripe.
      for(const s of [-1,1]){
        const pt=(x,h)=>[u+s*x,y+h,v]
        quad(ivory,pt(.2,-1.92),pt(.71,-1.12),pt(.71,-.54),pt(.2,-.54))
        quad(ivory,pt(.71,-1.12),pt(1.56,-.68),pt(1.56,-.54),pt(.71,-.54))
        for(const face of [-1,1]){
          const f=(x,h)=>[u+s*x,y+h,v+face*.02]
          quad(tint,f(.47,-1.32),f(.98,-.87),f(.98,-.75),f(.47,-1.2))
        }
      }
    }
    save('Royal balcony '+y+' • '+side,y,side)
  }
  for(const sign of [-1,1])for(const [x,z,end,y] of [[sign*20,80,83.8,0],[sign*24.3,90,96,5]]){
    local(x,z)
    const n=20,d=(end-z)/n
    for(let i=0;i<n;i++){
      if(i%4===0)begin()
      const h=y+(i+1)*5/n,v=(i+.5)*d
      block(stone,0,h-.46,v,6.12,.455,d+.01)
      tile(y?0x832439:0x213d6d,0,v,4.26,d,h)
      for(const s of [-1,1])tile(0xe8bd72,s*1.979,v,.044,d,h+.008)
      block(gold,0,h-.063,v-d/2,6.24,.063,.045)
      for(const s of [-1,1])block(ivory,s*2.88,h-.36,v,.16,.56,d+.01)
      if(i%4===3)save('Gallery staircase',h,-1)
    }
  }
  const tau=2*pi,cz=108.5
  const polar=(t,r,h)=>[Math.sin(t)*r,h,Math.cos(t)*r]
  const at=(t,r)=>local(Math.sin(t)*r,cz+Math.cos(t)*r,-t)
  function band(r1,r2,y1,y2,c){
    for(let i=0;i<96;i++){
      const a=i*tau/96,b=(i+1)*tau/96
      quad(c,polar(a,r1,y1),polar(b,r1,y1),polar(b,r2,y2),polar(a,r2,y2))
    }
  }
  // Build spectators into their side's existing cutaway mesh. The arena
  // doubles X/Z only. A seated adult therefore occupies about .34 x 1.26.
  function spectator(x,h,z,id,team){
    const skin=[0xc58a66,0x8a5041,0xedb286,0x693c33,0xe4a26f][id%5]
    const coat=[team,0x34304a,0x755240,blue,0x986a45,team,0x57435b,0x465369][id%8]
    const hair=[0x382332,0x654232,0xb37840,0x211e2e,0x847679][(id>>4)%5]
    const height=.41+(id%4)*.035,lean=(id%3-1)*.039
    const hip=h+.365,neck=hip+height
    // Folded legs and boots carry a deliberate gap between the knees.
    for(const s of [-1,1]){
      const u=x+s*.068
      block(shadow,u,h+.035,z+.193,.104,.344,.129)
      block(coat,u,hip-.084,z+.083,.121,.157,.248)
      const hand=[x+s*.097,hip+.048,z+.196]
      const elbow=[x+s*.174,hip+.145,z+.053]
      const shoulder=[x+s*.126+lean,neck-.036,z-.04]
      quad(coat,shoulder,[shoulder[0]+s*.058,neck-.033,z-.037],elbow,
        [elbow[0]-s*.052,hip+.11,z+.078])
      tri(skin,elbow,hand,[x+s*.103,hip+.124,z+.18])
    }
    drum(coat,x+lean*.5,hip,z-.024,.115,.156,height,5)
    drum(id%3?team:gold,x+lean*.5,neck-.081,z-.024,.158,.15,.069,5)
    drum(skin,x+lean,neck,z+.003,.084,.099,.219,5)
    drum(id%7?hair:team,x+lean,neck+.163,z-.013,.108,.066,.122,5)
    if(id%6===0)block(hair,x+lean,neck+.025,z-.084,.141,.215,.057)
  }
  // Five continuous stone steps meet the gallery on three sides.
  for(const side of [1,2,3]){
    begin()
    for(let j=1;j<=5;j++){
      const outer=31.3+1.2*j,end=130.3+1.2*j,h=10+j*.4
      const length=side===2?outer*2:end-1.2-76.8
      if(side===2)local(0,end-.6,pi)
      else local((side===1?1:-1)*(outer-.6),76.8+length/2,side===1?pi/2:-pi/2)
      block(shadow,0,h-.455,0,length,.37,1.197)
      block(bronze,0,h-.15,.604,length,.095,.04)
      const count=Math.ceil(length/2)
      for(let i=0;i<count;i++){
        const x=(i+.5)*length/count-length/2
        block((i+j)%3?stone:ivory,x,h-.075,0,length/count,.075,1.19)
        // Shallow timber seat boards leave each flight of stone steps clear.
        if(i%6!==2){
          tile((i+j)%2?0x835336:0x986543,x,-.18,length/count-.055,.534,h+.012)
          tile(0x50372b,x,.072,length/count-.055,.052,h+.016)
        }
      }
      // Keep each gangway aligned through all five rows. Split long runs
      // into stone-backed benches with dark timber seats and bronze nosings.
      const bays=Math.max(3,Math.floor(length/8)),pitch=length/bays
      for(let bay=0;bay<bays;bay++){
        const center=(bay+.5)*pitch-length/2,width=pitch-1.36
        const team=side===1?red:side===3?blue:bay%2?blue:red
        block(shadow,center,h+.016,-.12,width,.241,.403)
        block(0x714234,center,h+.257,-.12,width+.044,.105,.444)
        block(bronze,center,h+.316,.105,width,.047,.024)
        for(const s of [-1,1]){
          const x=center+s*width*.5
          block(stone,x,h+.018,-.115,.163,.393,.51)
          block(ivory,x,h+.411,-.115,.19,.072,.535)
        }
        const seats=Math.floor((width-.45)/.648)
        for(let q=0;q<seats;q++){
          const id=((bay+11)*3011+(j+1)*727+q*1783+side*1999)^((q+1)*197)
          if(id%11>=4||q===0&&j%2===0)continue
          spectator(center+(q-(seats-1)/2)*.648,h,-.088,id,team)
        }
      }
      // A glazed arcade backs the upper seats. Leave the concourse beneath open.
      if(j===5){
        const bays=Math.round(length/4.2),pitch=length/bays
        for(let bay=0;bay<bays;bay++){
          const x=(bay+.5)*pitch-length/2,l=x-pitch/2
          block(stone,l,0,-.32,.52,h-.36,.54)
          block(ivory,l,h-.86,-.32,.84,.4,.75)
          block(gold,l,h-.48,-.32,.92,.12,.8)
          block(0x94795e,x,h,-.67,pitch+.002,24.88,.18)
          block(shadow,x,h+.1,-.54,pitch,.58,.24)
          block(ivory,x,h+.68,-.53,pitch,.15,.32)
          block(stone,l,h+.82,-.47,.45,17.95,.52)
          for(const y of [h+.84,17.3,29.6,30.1,35.6]){
            block(ivory,l,y,-.45,.68,.38,.63)
            block(gold,l,y+.38,-.45,.72,.1,.68)
          }
          for(const [y,top] of [[13.1,15.85],[18,27]]){
            const radius=pitch*.5-.36
            const arc=(i,r,d)=>[x+Math.cos(i*pi/12)*r,top+Math.sin(i*pi/12)*r*1.73,d]
            const pane=bay%2?0x345a86:0x396f96
            block(blue,x,y,-.53,2*radius,top-y,.14)
            for(const k of [-1,1]){
              block(pane,x+k*radius*.47,y+.16,-.44,radius*.84,top-y-.16,.04)
              block(0x76a6bf,x+k*radius*.84,y+.16,-.402,.048,top-y-.16,.045)
            }
            block(bronze,x,y,-.4,.06,top-y,.11)
            for(let i=0;i<12;i++){
              tri(i%2?pane:0x527e9d,arc(i,radius,-.43),arc(i+1,radius,-.43),[x,top,-.37])
              quad(i%2?ivory:stone,arc(i,radius,-.31),arc(i+1,radius,-.31),arc(i+1,radius+.21,-.31),arc(i,radius+.21,-.31))
            }
            block(gold,x,top,-.36,radius*2,.084,.09)
          }
          for(const y of [17.57,30.65,35.92]){
            block(shadow,x,y,-.45,pitch,.24,.28)
            block(ivory,x,y+.24,-.42,pitch,.18,.38)
            block(gold,x,y+.42,-.43,pitch,.08,.39)
          }
        }
      }
    }
    save('Limestone seating tiers',10,side)
  }
  begin();local(0,cz)
  // The royal vault has separate inner and outer ribs and a glazed clerestory.
  const n=96,profile=[[56.5,27],[57.5,31],[58.5,33],[60,33],[73,33],[76,33],[77,34.2],[78,34],
    ...Array.from({length:14},(_,k)=>{
      const theta=(k+1)*Math.acos(7/34)/14
      return [78+34*Math.sin(theta),34*Math.cos(theta)]
    })]
  const point=(i,j,offset=0)=>polar(tau*i/n,profile[j][1]+offset,profile[j][0])
  for(let i=0;i<n;i++)for(let j=0;j<profile.length-1;j++){
    // Lapis courses continue across the apex. Alternate the glaze between bays.
    const glaze=[0x173473,0x1a428d,0x1a3c82,0x204d9d,0x183977,0x153573]
    const c=j===0||j===5||j===6?gold:j<5?((i+j)%3===0?0xd2b188:ivory):
      glaze[(i+(j%2===0?1:0))%6]
    quad(c,point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1))
    if(i%6===0)for(const offset of [-.42,.42]){
      // Bronze returns, gold shoulders and a narrow polished ridge.
      const rib=(u,r,k)=>point(i+u,k,r*offset)
      for(const s of [-1,1]){
        quad(bronze,rib(.21*s,0,j),rib(.21*s,1,j),rib(.21*s,1,j+1),rib(.21*s,0,j+1))
        quad(s>0?gold:0xffdf8e,rib(.21*s,1,j),rib(0,1.56,j),rib(0,1.56,j+1),rib(.21*s,1,j+1))
      }
    }
  }
  // One arched sun window per structural bay. Both faces belong to the vault
  // batch so the entire drum fades with the dome on the glass observation deck.
  for(let i=0;i<16;i++){
    const a=tau*(i+.5)/16
    at(a,33)
    for(const sign of [-1,1]){
      // Inside panels clear the chord even at the springing stones.
      const plane=sign>0?.09:-.74
      const p=(x,y,d=0)=>[x,y,plane+sign*d]
      const arc=(k,r,d)=>p(Math.cos(pi*k/12)*r,69.02+Math.sin(pi*k/12)*r,d)
      const strip=(x1,y1,x2,y2,d,c)=>quad(c,p(x1,y1,d),p(x2,y1,d),p(x2,y2,d),p(x1,y2,d))
      strip(-4.91,60.02,4.91,69.04,0,shadow)
      strip(-4.39,60.39,4.39,69.03,.055,0x143463)
      for(let k=0;k<12;k++){
        const tint=[0x358cd0,0x84cced,0x3274af,0x84b8ea][k%4]
        tri(tint,p(0,69.02,.08),arc(k,4.31,.08),arc(k+1,4.31,.08))
        quad(gold,arc(k,4.3,.1),arc(k,4.48,.1),arc(k+1,4.48,.1),arc(k+1,4.3,.1))
        quad(k%3?ivory:0xd7b88b,arc(k+.02,4.48,.13),arc(k+.02,5.23,.13),
          arc(k+.98,5.23,.13),arc(k+.98,4.48,.13))
        quad(bronze,arc(k,4.48,.13),arc(k,4.48,.01),arc(k+1,4.48,.01),arc(k+1,4.48,.13))
      }
      for(let k=0;k<6;k++){
        const x=(k-3)*1.42
        strip(x+.06,60.55,x+1.36,69.03,.081,k%2?0x548cca:0x70bce6)
        const m=x+.71
        quad(0xa6e0ff,p(m,60.71,.1),p(x+.1,63.42,.1),p(m,66.18,.1),p(x+1.32,63.42,.1))
      }
      for(const side of [-1,1]){
        strip(side*4.32,60.23,side*4.51,69.05,.13,gold)
        strip(side*4.53,60.23,side*5.22,69.04,.14,ivory)
        strip(side*4.33,68.66,side*5.46,69.09,.19,bronze)
        strip(side*4.31,69.09,side*5.49,69.32,.21,gold)
      }
      strip(-5.44,59.61,5.44,60.21,.22,ivory)
      strip(-5.53,60.21,5.53,60.48,.27,gold)
      // Gold sun with long cardinal rays on a dark lead outline.
      const ray=(k,r,d)=>p(r*Math.cos(k*pi/6),68.05+r*Math.sin(k*pi/6),d)
      for(let k=0;k<12;k++){
        const tip=k%3===0?4.21:3.21
        tri(0x754124,ray(k-.48,1.08,.16),ray(k,tip+.25,.16),ray(k+.48,1.08,.16))
        tri(0xffda6d,ray(k-.33,1,.18),ray(k,tip,.18),ray(k+.33,1,.18))
        tri(k<6?0xffed9d:gold,p(0,68.05,.42),ray(k,1.2,.22),ray(k+1,1.2,.22))
      }
    }
    at(tau*i/16,33)
    block(0xc49e70,0,59,0,1.68,16.9,2.13)
    for(const y of [59.04,68.72,74.83]){
      block(ivory,0,y,0,2.04,.55,2.47)
      block(gold,0,y+.55,0,2.19,.19,2.62)
    }
    drum(bronze,0,76.04,0,.94,.82,1.88,8)
    drum(gold,0,77.92,0,.83,0,2.31,8)
  }
  local(0,cz)
  const cap=profile.at(-1)[0]
  band(7,0,cap,cap,blue);ring(gold,0,0,6.3,6.95,cap-.08,64)
  star(gold,0,0,6.2,2.4,cap-.13,16);star(red,0,0,2,1.38,cap-.2,4)
  drum(gold,0,cap,0,7.3,7.1,.83,48)
  save('Sunstone vault',56.5,4)
  const dome=pieces.at(-1).mesh,clearDome=material.clone()
  clearDome.transparent=true;clearDome.opacity=.075;clearDome.depthWrite=false
  clearDome.side=THREE.FrontSide
  begin();local(0,cz)
  // A broad gilded dais caps the last dome ring, leaving an open horizon.
  // A narrow central support leaves the glass clear between the radial ribs.
  drum(bronze,0,cap+.83,0,4.5,2.9,1.18,64)
  drum(blue,0,cap+2.01,0,2.9,3,113.73-cap-2.01,64)
  drum(gold,0,113.73,0,3,3,.27,64)
  ring(gold,0,0,9.95,10.58,114,96)
  for(let i=0;i<16;i++){
    at(tau*i/16,6.49)
    block(bronze,0,113.81,0,.11,.18,7.1)
  }
  local(0,cz)
  ring(blue,0,0,8.97,9.72,114.01,96)
  ring(gold,0,0,8.76,8.95,114.02,96)
  ring(bronze,0,0,4.47,4.78,114.02,96)
  star(gold,0,0,2.93,1.8,114.03,24)
  star(blue,0,0,2.54,1.42,114.04,24)
  for(let i=0;i<48;i++){
    const a=tau*i/48
    if(Math.sin(a)>.96||Math.cos(a)<0&&Math.abs(Math.sin(a))<.86)continue
    at(a,10.21)
    block(blue,0,114,0,1.35,.29,.38)
    block(gold,0,114.29,0,1.35,.08,.43)
    if(i%3===0){
      block(ivory,0,114.37,0,.48,.47,.48)
      drum(gold,0,114.84,0,.32,0,.46,6)
    }
  }
  local(0,cz)
  save('Skywatch • lookout',114,-1)
  begin();local(0,cz)
  ring(0xffffff,0,0,2.98,10.04,114,96)
  save('Skywatch glass floor',114,-1)
  const glass=pieces.at(-1).mesh
  glass.material=new THREE.MeshPhongMaterial({color:0x8bdcff,transparent:true,opacity:.18,
    specular:0xcff7ff,shininess:95,side:THREE.DoubleSide,depthWrite:false})
  glass.receiveShadow=false
  begin();local(0,cz-21)
  block(0xffffff,0,113.89,0,17.6,.1,35)
  save('Skywatch crystal terrace',114,-1)
  pieces.at(-1).mesh.material=glass.material
  // Keep both panes translucent when the landscape surface is reapplied.
  const glazing=glass.material
  glass.userData.arenaSurface=pieces.at(-1).mesh.userData.arenaSurface=()=>glazing
  begin()
  for(const side of [-1,1]){
    local(side*8.75,cz-21)
    block(blue,0,113.59,0,.46,.38,35)
    block(gold,0,113.97,0,.54,.08,35)
    block(gold,0,114.85,0,.13,.1,35)
    for(let j=-17;j<=17;j+=3.4){
      block(bronze,0,114,j,.15,.85,.15)
      drum(gold,0,114.9,j,.18,.04,.18,8)
    }
  }
  for(let j=0;j<=10;j++){
    local(0,cz-38.5+j*3.5)
    block(j===0?gold:bronze,0,113.74,0,17.6,.14,j===0?.42:.09)
  }
  // Brass glazing bars with a clear central view straight down to the arena.
  local(0,cz-21)
  for(const side of [-1,1]){
    const x=side*5.8
    block(blue,x,113.8,0,.17,.105,35)
    block(gold,x,113.902,0,.046,.042,35)
    for(let j=-14;j<=14;j+=7){
      drum(bronze,x,113.91,j,.31,.26,.052,8)
      star(gold,x,j,.32,.16,113.97,8)
      drum(azure,x,113.975,j,.087,.064,.042,8)
    }
    for(let j=-17;j<=17;j+=3.4){
      const u=side*8.75
      drum(blue,u,114.03,j,.19,.091,.31,8)
      drum(gold,u,114.3,j,.13,.09,.08,8)
      drum(gold,u,114.76,j,.1,.16,.1,8)
    }
  }
  save('Skywatch terrace frame',114,-1)
  for(const [x,z,y] of [[29,103,45],[8,cz,114]]){
    begin();local(0,z)
    liftSeal(x,y,1.3,y===45,true)
    save('Skywatch • sun lift',y,-1)
  }
  begin();local(0,cz+skyOrb.z-177)
  drum(blue,0,114,0,.68,.45,.22,12)
  drum(gold,0,114.22,0,.48,.23,.56,12)
  drum(bronze,0,114.78,0,.28,.63,.21,12)
  ring(gold,0,0,.45,.66,115,32)
  save('Skywatch orb cradle',114,-1)
  for(const [radius,color,opacity] of [[.43,0xafffff,1],[.51,0x399fff,.44],[.65,0x6666ff,.23],[.83,0x488bff,.1]]){
    begin();local(0,cz+skyOrb.z-177)
    for(let k=0;k<16;k++){
      const a=pi*(k/16-.5),b=a+pi/16
      drum(color,0,115.65+radius*Math.sin(a),0,radius*Math.cos(a),radius*Math.cos(b),radius*(Math.sin(b)-Math.sin(a)),24)
    }
    save('Skywatch magic orb '+radius,114,-1)
    const orb=pieces.at(-1).mesh
    orb.material=new THREE.MeshBasicMaterial({color,opacity,transparent:opacity<1,depthWrite:opacity===1,
      blending:opacity===1?THREE.NormalBlending:THREE.AdditiveBlending})
    orb.receiveShadow=false
  }
  // Each instrument faces outward. The eyepiece is on the plaza side.
  for(const [i,site] of skyScopes.entries()){
    begin();local(site.x,cz+site.z-177,-site.angle)
    drum(blue,0,114.05,0,.58,.52,.13,12)
    drum(gold,0,114.18,0,.51,.39,.11,12)
    drum(bronze,0,114.29,0,.28,.16,.77,10)
    for(const h of [114.35,114.83,115.02])drum(gold,0,h,0,.27,.27,.065,10)
    drum(blue,0,115.09,0,.36,.34,.12,12)
    for(const sign of [-1,1]){
      block(gold,sign*.29,115.2,0,.1,.53,.21)
      drum(bronze,sign*.29,115.73,0,.12,0,.17,8)
    }
    const tilt=.21,sn=Math.sin(tilt),cs=Math.cos(tilt)
    const point=(j,z,r)=>{
      const v=r*Math.sin(tau*j/16)
      return [r*Math.cos(tau*j/16),115.66+sn*z+cs*v,cs*z-sn*v]
    }
    const tube=(c,z,r,end,r2)=>{
      for(let j=0;j<16;j++)quad(c,point(j,z,r),point(j+1,z,r),point(j+1,end,r2),point(j,end,r2))
    }
    // Fluted brass pedestal and a focus collar on the eyepiece.
    for(let k=0;k<8;k++){
      const a=k*tau/8
      drum(gold,.205*Math.cos(a),114.42,.205*Math.sin(a),.047,.027,.42,5)
    }
    tube(bronze,-.76,.133,-.63,.155)
    tube(gold,-.68,.165,-.64,.165)
    tube(blue,-.88,.115,-.56,.14)
    tube(gold,-.89,.14,-.82,.14)
    tube(0x6acfff,-.89,.13,-.9,0)
    tube(bronze,-.56,.16,.26,.23)
    tube(0xae6929,.26,.24,1.03,.31)
    tube(0xffda83,.51,.272,.83,.303)
    tube(blue,.84,.317,.925,.324)
    for(const [z,r] of [[-.57,.19],[-.16,.22],[.24,.27],[.4,.275],[.93,.345]])
      tube(gold,z,r,z+.08,r)
    tube(gold,1,.35,1.15,.37)
    tube(bronze,1.15,.37,1.15,.305)
    tube(0x197aab,1.15,.305,1.18,.24)
    tube(0x88e5ff,1.18,.24,1.21,0)
    save('Skywatch - brass telescope '+(i+1),114,-1)
  }
  begin();local(0,112.5,pi)
  const purple=0x142547,velvet=0x81213a,skin=0xc58458,ermine=0xfff4dc
  block(velvet,0,114.05,4.15,3.25,.016,8.22)
  for(const s of [-1,1])block(gold,s*1.49,114.07,4.15,.09,.014,8.22)
  for(let i=0;i<7;i++)for(const side of [-1,1])
    star(gold,side*1.31,2.55+i*.84,.13,.056,114.084,6)
  save('Skywatch royal runner',114,-1)
  begin();local(0,112.5,pi)
  for(let i=0;i<3;i++){
    block(i%2?0xad8b69:0xdcc19b,0,114+i*.17,0,5.45-i*.53,.16,4.1-i*.51)
    block(gold,0,114.16+i*.17,0,5.47-i*.53,.025,4.12-i*.51)
  }
  for(let i=0;i<3;i++){
    block(velvet,0,114.19+i*.17,1.92-i*.255,2.12,.024,.26)
    block(velvet,0,114.02+i*.17,2.068-i*.255,2.12,.17,.025)
  }
  block(bronze,0,114.52,0,2.62,.73,1.74)
  block(velvet,0,115.25,0,2.35,.21,1.69)
  block(gold,0,115,-.79,2.67,3.83,.36)
  block(purple,0,115.1,-.56,2.3,3.55,.16)
  for(let i=0;i<17;i++){
    const t=pi*i/16,p=(a,r)=>[Math.cos(a)*r,118.25+Math.sin(a)*r,-.78]
    tri(gold,p(t-.157,1.31),p(t,i%2?1.82:2.43),p(t+.157,1.31))
    tri(bronze,p(t-.161,1.42),p(t+.161,1.42),[0,118.25,-.78])
  }
  for(const s of [-1,1]){
    block(gold,s*1.19,114.55,0,.34,1.63,1.99)
    drum(gold,s*1.19,116.18,.85,.27,.14,.29,8)
    block(gold,s*1.28,116.15,-.74,.22,2.77,.26)
    drum(gold,s*1.28,118.92,-.74,.24,0,.77,6)
    const bx=s*2.5
    drum(bronze,bx,114,-1.18,.049,.049,4.32,8)
    block(gold,bx,118.09,-1.13,2.02,.11,.1)
    for(let j=0;j<12;j++){
      const f=(k,h)=>[bx+(k-6)*.143,h,-1.12+.048*Math.sin(k*pi/2)]
      const hem=k=>f(k,115.17+Math.abs(k-6)*.129)
      quad(j===0||j===11?gold:j%2?0x153375:0x193f85,f(j,118.09),f(j+1,118.09),hem(j+1),hem(j))
    }
    solarBadge(bx,116.93,-1.038,.65)
  }
  function solarBadge(x,y,z,r){
    const pt=(a,d)=>[x+r*d*Math.cos(a),y+r*d*Math.sin(a),z]
    for(let i=0;i<16;i++){
      const a=i*pi/8
      tri(gold,pt(a-.18,.42),pt(a,.99-i%2*.29),pt(a+.18,.42))
      tri(ivory,pt(a,.41),pt(a+pi/8,.41),[x,y,z+.07])
    }
  }
  // Cross sections follow the bend of the cloth and the seated limbs.
  function royalForm(color,rows,n=9){
    let prev
    for(const [x,y,z,w,d] of rows){
      const ring=Array.from({length:n},(_,j)=>[x+w*Math.sin(tau*j/n),y,z+d*Math.cos(tau*j/n)])
      if(prev)for(let j=0;j<n;j++){
        const k=(j+1)%n
        quad(color,prev[j],prev[k],ring[k],ring[j])
      }
      prev=ring
    }
  }
  // Seated monarch with a fur mantle, jewelled coronet, boots and sceptre.
  drum(purple,0,115.4,0,.86,.71,1.45,12)
  drum(ermine,0,116.54,0,.96,.59,.38,12)
  drum(gold,0,116.85,0,.63,.56,.1,12)
  drum(skin,0,116.92,0,.4,.46,.88,10)
  drum(0xe2cead,0,117.64,0,.51,.45,.24,12)
  drum(gold,0,117.82,0,.56,.59,.25,12)
  for(let i=0;i<12;i++){
    const a=tau*i/12
    drum(gold,.48*Math.sin(a),118.07,.48*Math.cos(a),.145,0,i%2?.28:.49,5)
  }
  block(red,0,117.88,.59,.17,.16,.07)
  // Faceted beard locks, high cheekbones and swept silver brows.
  const nose=[0,117.27,.585]
  tri(0xdd9563,[-.091,117.29,.44],[0,117.55,.45],nose)
  tri(0xa05e45,[0,117.55,.45],[.091,117.29,.44],nose)
  royalForm(0xd9c6ac,[[0,116.58,.73,.027,.03],[0,116.87,.581,.289,.184],
    [0,117.13,.32,.416,.287],[0,117.235,.277,.37,.17]],12)
  for(const side of [-1,1]){
    const form=(color,rows)=>royalForm(color,rows.map(([x,...q])=>[side*x,...q]))
    form(ermine,[[.34,117.075,.53,.025,.018],[.178,117.185,.556,.183,.096],[.085,117.256,.527,.092,.064]])
    tri(ermine,[side*.064,117.51,.473],[side*.32,117.595,.36],[side*.276,117.51,.406])
    drum(0xddcbaa,side*.395,117.04,0,.137,.088,.62,7)
    const seams=[[116.81,.32,.81,.31],[116.59,.67,1.16,.39],[116.01,.91,1.42,.09],
      [115.36,1.03,1.58,.39],[114.84,1.13,1.79,.95],[114.548,1.24,2.09,1.36],
      [114.54,1.46,2.21,1.7]]
    for(let j=0;j<12;j++){
      const at=([y,a,b,z],k)=>[side*(a+(b-a)*k/12),y,z+.093*Math.sin(k*1.57+y*1.6)-k*.015]
      for(let m=1;m<seams.length;m++){
        const a=seams[m-1],b=seams[m]
        quad(j===0||m===6?gold:j%3?0x193878:0x254c95,at(a,j),at(a,j+1),at(b,j+1),at(b,j))
      }
    }
    for(let j=0;j<7;j++){
      const h=116.74-.013*j*j,x=.27+.13*j,z=.6-.043*j
      form(j%2?ermine:0xe3d3bb,[[x,h-.147,z,.054,.075],[x,h,z,.18,.176],[x,h+.137,z,.119,.126]])
      if(j%2)drum(purple,side*x,h-.052,z+.17,.033,.014,.086,5)
      drum(gold,side*(.1+j*.105),116.2+.062*j,.814-j*.038,.071,.069,.1,6)
    }
    form(purple,[[.44,115.38,.62,.24,.52],[.44,115.58,.7,.347,.68],[.42,115.88,.62,.31,.59],[.39,115.95,.54,.13,.47]])
    form(0x302039,[[.46,114.54,1.28,.264,.42],[.46,114.72,1.31,.256,.414],
      [.45,114.88,1.12,.191,.197],[.44,115.23,1.077,.248,.246],[.44,115.49,1.065,.22,.24]])
    drum(gold,.44*side,115.27,1.08,.269,.283,.096,10)
    form(blue,[[.78,115.87,.84,.156,.145],[.93,116.025,.521,.232,.34],
      [.838,116.302,.319,.253,.311],[.72,116.592,.127,.246,.296]])
    form(0x264881,[[.75,115.884,1.044,.155,.128],[.84,116.053,.815,.222,.37],[.903,116.24,.52,.203,.176]])
    drum(gold,side*.792,115.981,.942,.202,.213,.121,10)
    form(skin,[[.664,115.823,1.203,.129,.131],[.713,115.976,1.137,.205,.22],[.78,116.067,1.019,.129,.111]])
    for(let j=0;j<3;j++)drum(skin,side*(.57+j*.094),115.788,1.314,.047,.063,.156,6)
  }
  drum(gold,0,116.02,.825,.162,.192,.259,8)
  drum(teal,0,116.065,.91,.122,.118,.175,7)
  for(const s of [-1,1]){
    block(blue,s*.17,117.46,.425,.095,.08,.055)
  }
  drum(gold,.85,115.23,1,.061,.061,2.12,8)
  drum(gold,.85,117.35,1,.11,.26,.25,8)
  drum(teal,.85,117.6,1,.23,0,.44,6)
  save('King of Skywatch • solar throne',114,-1)
  for(const s of [-1,1]){
    begin();local(s*4.2,111,pi)
    for(const k of [-1,1]){
      const x=k*.21
      royalForm(0x232439,[[x,114,.09,.178,.281],[x,114.16,.09,.167,.27],
        [x,114.25,0,.136,.15],[x,114.63,0,.16,.17],[x,114.99,0,.18,.191]])
      drum(gold,x,114.58,0,.178,.18,.067,8)
      royalForm(0x65778b,[[k*.639,115.07,.313,.121,.134],[k*.568,115.26,.132,.148,.183],
        [k*.436,115.54,0,.172,.205]])
      drum(gold,k*.446,115.441,0,.223,.13,.196,9)
      drum(0x33435a,k*.645,115.078,.34,.125,.102,.198,8)
    }
    drum(blue,0,114.79,0,.485,.338,.39,10)
    drum(gold,0,114.78,0,.493,.483,.061,10)
    royalForm(0x899cb2,[[0,115.112,0,.33,.239],[0,115.399,0,.448,.31],[0,115.581,0,.402,.265],[0,115.652,0,.214,.201]])
    drum(gold,0,115.05,0,.374,.366,.102,10)
    drum(0x172038,0,115.62,0,.247,.286,.431,10)
    drum(gold,0,115.952,0,.319,.286,.066,10)
    drum(0x6a829b,0,116.017,0,.287,.105,.235,10)
    block(gold,0,115.737,.279,.067,.267,.056)
    royalForm(blue,[[0,116.15,0,.091,.123],[0,116.408,-.163,.099,.237],[0,116.33,-.419,.064,.16],[0,116.062,-.582,.032,.036]])
    drum(bronze,s*.67,114,.36,.045,.045,2.88,6)
    drum(ivory,s*.67,116.88,.36,.16,0,.62,6)
    const cx=-s*.518
    for(const [c,w,z] of [[gold,.373,.481],[blue,.317,.505]]){
      quad(c,[cx-w,115.621,z],[cx+w,115.621,z],[cx+w*.864,114.99,z],[cx-w*.864,114.99,z])
      tri(c,[cx-w*.864,114.99,z],[cx+w*.864,114.99,z],[cx,114.99-w,z])
    }
    solarBadge(cx,115.281,.518,.267)
    save('Skywatch honour guard',114,-1)
  }
  // Split the terrace at the exact corner bearings so no triangular gaps
  // remain between the circular promenade and the rectangular curtain.
  // Convert the expanded wall boundary to the half-size drawing plane.
  const wallX=WALL_X/2,wallEnd=(WALL_END+40)/2,wallStart=(72+40)/2
  const bearings=[0,tau]
  for(const x of [-wallX,wallX])for(const z of [wallStart,wallEnd])
    bearings.push((Math.atan2(x,z-cz)+tau)%tau)
  const edge=t=>Math.min(wallX/Math.abs(Math.sin(t)),(Math.cos(t)>0?wallEnd-cz:cz-wallStart)/Math.abs(Math.cos(t)))
  // Cut the two roof promenades and their supporting arcades into sectors.
  for(let section=0;section<8;section++){
    for(const [r,h,inner] of [[34,37,29.2],[29,45,21]]){
    begin()
    for(let i=0;i<8;i++){
      const k=section*8+i,a=tau*k/64,b=tau*(k+1)/64,t=(a+b)/2
      local(0,cz)
      {
        const strip=(r0,r1,y0,y1,c)=>quad(c,polar(a,r0,y0),polar(b,r0,y0),polar(b,r1,y1),polar(a,r1,y1))
        if(h===37){
          const cuts=[a,...bearings.filter(t=>t>a&&t<b),b].sort((x,y)=>x-y)
          for(let m=1;m<cuts.length;m++){
            const u=cuts[m-1],v=cuts[m]
            const pos=(t,f,y)=>polar(t,inner+(edge(t)-inner)*f,y)
            for(let j=0;j<12;j++){
              const f=j/12,g=(j+1)/12
              quad((k+j)%2?0xd4bfa0:0xdec8a9,pos(u,f,h),pos(v,f,h),pos(v,g,h),pos(u,g,h))
            }
            quad(shadow,pos(u,0,h-1.1),pos(v,0,h-1.1),pos(v,1,h-1.1),pos(u,1,h-1.1))
            quad(stone,pos(u,1,h-1.1),pos(v,1,h-1.1),pos(v,1,h),pos(u,1,h))
          }
        }else strip(inner,r+8,h,h,ivory)
        const pavement=[0xbca58d,0xd2baa1,0xc6ae92,0xdac5ac]
        for(let j=0;j<5;j++){
          const rr=r-3+j*1.2
          strip(rr,rr+1.18,h+.02,h+.02,pavement[(k*3+j)%4])
        }
        for(const s of [-1,1]){
          strip(r+s*2.74,r+s*2.79,h+.031,h+.031,bronze)
          strip(r+s*3.16,r+s*3.25,h+.03,h+.03,shadow)
        }
        for(const s of [-1,1])strip(r+s*3.05,r+s*3.15,h+.04,h+.04,gold)
        if(h===45)strip(r+8,r+8,h,h-.42,bronze)
        if(h===45)strip(r+8,r+8,h-.42,h-1.1,stone)
        if(h===45)strip(r+8,inner,h-1.1,h-1.1,shadow)
        strip(inner,inner,h-1.1,h,ivory)
        if(h===45){
          // Gold inlay follows both edges of the sixteen-unit-wide deck.
          strip(21.15,21.34,h+.025,h+.025,gold)
          strip(36.25,36.44,h+.025,h+.025,gold)
          strip(21.02,21.24,h-1.12,h-1.12,bronze)
          strip(36.62,36.98,h-1.12,h-1.12,bronze)
        }
        at(t,r+7.78)
        if(h===45&&Math.abs(Math.cos(t))>.05&&Math.abs(Math.cos(t)+.29)>.06){
          block(stone,0,h,0,2*(r+7.78)*Math.tan(pi/64)-.018,.46,.39)
          block(ivory,0,h+.46,0,1.16,.52,.48)
          block(gold,0,h+.98,0,1.21,.08,.53)
        }
        local(0,cz)
      }
    }
    save('Roof promenades',h,20+section)
    }
    begin()
    for(let i=0;i<8;i++){
      const k=section*8+i,t=tau*(k+.5)/64
      // Tall interior bays terminate at an open arcade below the roof.
      for(const [r,floor,top] of [[32.1,15,37],[28.72,37,45],[20.55,45,57.5]]){
        if(floor===15&&Math.abs(Math.cos(t))<.15)continue
        // Widen the crown of the inner arcade to carry the vault above.
        if(floor===45){
          local(0,cz)
          const left=tau*k/64,right=tau*(k+1)/64
          quad(ivory,polar(left,r,56.7),polar(right,r,56.7),polar(right,27,56.5),polar(left,27,56.5))
          quad(gold,polar(left,r,56.7),polar(right,r,56.7),polar(right,r,57.05),polar(left,r,57.05))
        }
        at(t,r)
        const w=r*Math.tan(pi/64),spring=top-2.7
        const base=floor===15&&Math.cos(t)<-.72&&Math.abs(Math.sin(t))>.23?0:floor
        block(stone,-w,base,0,.45,spring-base,.59)
        block(gold,-w,spring-.39,0,.71,.38,.81)
        block(ivory,-w,floor,0,.68,.58,.73)
        const arch=(j,d)=>[Math.cos(j*pi/8)*(w-.2),spring+Math.sin(j*pi/8)*1.65,d]
        for(let j=0;j<8;j++){
          for(const d of [-.28,.28]){
            const u=arch(j,d),v=arch(j+1,d)
            quad(j%2?ivory:stone,u,v,[v[0],top,d],[u[0],top,d])
          }
          quad(bronze,arch(j,-.28),arch(j+1,-.28),arch(j+1,.28),arch(j,.28))
        }
        if(floor===15&&k%3===0)pennant(-w,top-2,-.52,k%2?0x97273e:0x143d78,4.3)
      }
    }
    save('Vaulted arches',57.5,30+section)
  }
  for(const s of [-1,1]){
    begin()
    const flight=(x,z,y,dx,dz,dh,n)=>{
      local(x,z,Math.atan2(-dx,dz))
      const d=Math.hypot(dx,dz)/n
      for(let i=0;i<n;i++){
        const h=y+dh*(i+1)/n,v=d*(i+.5)
        block(stone,0,h-dh/n-.23,v,7.44,dh/n+.23,d+.006)
        tile(0x79213a,0,v,5.04,d,h+.01)
        for(const sign of [-1,1])block(gold,sign*3.21,h,v,.22,.16,d)
      }
    }
    flight(s*32.54,98.64,37,s*(29-32.54),9.86,8,32)
    for(const [x,z,h] of [[s*24.3,103.55,10],[s*34,cz,37]]){
      local(x,z)
      liftSeal(0,h,1.18,h===10,false)
    }
    save('Sun lifts and summit stairs',45,-1)
  }
  // Gem and weapon merchants face the centre of their respective roof walks.
  for(const [z,y,a,silk] of [[144.5,37,pi,teal],[77.5,45,0,red]]){
    begin();local(0,z,a)
    block(blue,0,y,-.85,4.8,.11,3.1)
    for(const x of [-2.12,2.12])for(const v of [-2,.27]){
      block(bronze,x,y,v,.17,3.13,.17)
      drum(gold,x,y+3.13,v,.22,0,.55,6)
    }
    block(blue,0,y+.1,0,4.3,.87,.66)
    block(gold,0,y+.97,0,4.55,.12,.81)
    block(silk,0,y+.19,.34,4.16,.66,.05)
    for(let j=0;j<10;j++){
      const x=(j-5)*.5,c=j%2?ivory:silk
      for(const v of [-2.52,.76]){
        quad(c,[x,y+3.92,-.88],[x+.5,y+3.92,-.88],[x+.5,y+3.08,v],[x,y+3.08,v])
        tri(c,[x,y+3.08,v],[x+.5,y+3.08,v],[x+.25,y+2.71,v])
      }
    }
    block(gold,0,y+3.89,-.88,5.2,.11,.13)
    for(const x of [-1.5,-.94,.94,1.5]){
      drum(bronze,x,y+1.09,0,.24,.26,.1,8)
      if(y===37){
        drum(azure,x,y+1.19,0,.09,.25,.21,5)
        drum(0x78e4fe,x,y+1.4,0,.25,.12,.12,5)
      }else{
        block(gold,x,y+1.19,0,.095,.34,.1)
        block(gold,x,y+1.49,0,.48,.08,.09)
        tri(ivory,[x-.09,y+1.57,0],[x+.09,y+1.57,0],[x,y+2.29,0])
      }
    }
    save(y===37?'Azure gem pavilion':'Crimson blade pavilion',y,-1,z)
  }
  // Test the actual view segment. A roof across the arena should stay visible
  // even when the camera rises above it. Precomputed bounds reject distant bays.
  root.updateMatrixWorld(true)
  for(const piece of pieces){
    piece.mesh.geometry.computeBoundingBox()
    piece.bounds=piece.mesh.geometry.boundingBox.clone().applyMatrix4(piece.mesh.matrixWorld)
  }
  const sight=new THREE.Raycaster(),target=new THREE.Vector3(),hits=[]
  const outward=new THREE.Ray(),contact=new THREE.Vector3()
  const orbBounds=new THREE.Sphere(new THREE.Vector3(skyOrb.x,115.65,skyOrb.z),.65)
  root.userData.cutaway=(x,z,camera,height=0,scoped=false)=>{
    dome.material=height===114?clearDome:material
    const eye=camera.position
    target.set(x,height+1.12,z).sub(eye)
    sight.far=Math.max(0,target.length()-.12)
    sight.set(eye,target.normalize())
    if(height===114){
      outward.origin.set(x,height+1.12,z)
      outward.direction.copy(target).negate()
    }
    let obstruction=Infinity
    for(const {mesh,bounds,level} of pieces){
      mesh.visible=true
      // A parapet shares its deck mesh. Never hide the supporting floor
      // when a low orbit crosses the parapet or the camera dips below it.
      if(mesh.name==='Gallery staircase'&&height>=level-1.02&&height<=level+.25&&
         x>=bounds.min.x&&x<=bounds.max.x&&z>=bounds.min.z-.03&&z<=bounds.max.z+.03)continue
      if(mesh.name==='Roof promenades'&&height>=level-.35)continue
      if(level<=height+.1&&bounds.max.y<=height+.95)continue
      // Transparent panes never block the lens. Only test fixtures above the deck.
      if(height===114&&(mesh===dome||mesh===glass||mesh.material===glass.material||bounds.max.y<=114.99))continue
      if(bounds.distanceToPoint(eye)>sight.far||!sight.ray.intersectsBox(bounds))continue
      if(height===114&&level===114){
        // The stacked glow shells share one sphere. Thin rails and glass are below eye height.
        if(mesh.name.startsWith('Skywatch magic orb')){
          if(!outward.intersectSphere(orbBounds,contact))continue
        }else if(!outward.intersectBox(bounds,contact))continue
        const distance=outward.origin.distanceTo(contact)
        if(distance<sight.far){
          if(distance>1.55)obstruction=Math.min(obstruction,distance-.35)
          else mesh.visible=false
        }
        continue
      }
      hits.length=0
      mesh.raycast(sight,hits)
      if(!hits.length)continue
      // Keep solid walls in the scene. Pull the lens to the player side of the wall.
      let closest=Infinity
      for(const hit of hits)closest=Math.min(closest,sight.far+.12-hit.distance)
      if(closest>1.55)obstruction=Math.min(obstruction,closest-.35)
      else mesh.visible=false
    }
    if(!scoped&&Number.isFinite(obstruction)){
      eye.set(x,height+1.12,z).addScaledVector(sight.ray.direction,-obstruction)
      camera.updateMatrixWorld()
    }
  }
}
