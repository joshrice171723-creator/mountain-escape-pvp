import {threshold} from './mine-threshold.js'
import {westernYard} from './wheelshaft-yard.js'
// Survey marks stay below a boot sole. Keep every work tile and portal approach open.
import {mineComponent,mineClearance,MINE_GATES,CABLE} from './mines.js'
import {floors} from './mine-floor.js'
import {mineZones} from './mine-cards.js'

const stone=[
  [0x493831,0x59453e,0x765d4b,0x826958,0xb89669],
  [0x303944,0x3c4752,0x52606a,0x62727e,0x8a99a0],
  [0x393731,0x48483f,0x675f4f,0x736c5c,0xa59b7e],
  [0x302633,0x423445,0x5e4a5e,0x6a5364,0xa3869d]
]
const chips=[
  [0x78513a,0x986e4f,0xb58961,0xd8ab73],
  [0x485b65,0x637985,0x7b96a1,0xadc5bf],
  [0x695a45,0x8c7e60,0xa39678,0xceb885],
  [0x593f58,0x795978,0x916f8b,0xbe98a8]
]
const lamps=[0xffc263,0x78eaff,0xff982d,0xd69aff]
export function dressMines({tri,quad,box,beam,layer}){
  let seed=12983
  const roll=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  function disc(x,z,y,r,d,tint,n=9){
    const at=i=>[x+r*Math.cos(i*Math.PI*2/n),y,z+d*Math.sin(i*Math.PI*2/n)]
    for(let i=0;i<n;i++)tri(tint,[x,y,z],at(i+1),at(i))
  }
  function rubble(x,z,r,h,t){
    const a=[x-r,.026,z],b=[x+.14*r,.026,z+r*.57],c=[x+r,.026,z],d=[x+r*.14,.026,z-r*.68]
    const top=[x-r*.22,h,z+r*.11]
    tri(t[1],a,b,top);tri(t[2],b,c,top);tri(t[3],c,d,top);tri(t[0],d,a,top)
  }
  function wheel(x,z,r,y,tint){
    const at=(i,k)=>[x+Math.cos(i*Math.PI/8)*r*k,y+Math.sin(i*Math.PI/8)*r*k,z]
    for(let i=0;i<16;i++){
      beam(tint,at(i,1),at(i+1,1),.16,.28)
      if(i%2===0)beam(0x634132,[x,y,z],at(i,.96),.095)
      if(i%2)box(0xb17b46,...at(i,1.03),.18,.24,.27)
    }
    box(0x453237,x,y,z,.43,.43,.51)
  }
  for(const [index,floor] of floors.entries()){
    const t=stone[index],accent=lamps[index]
    const xs=floor.rings[0].map(p=>p[0]),zs=floor.rings[0].map(p=>p[1])
    const xmax=Math.max(...xs),zmax=Math.max(...zs)
    const exits=MINE_GATES.filter(g=>g.id.startsWith('mine-out')&&mineComponent(g.x,g.z)===index)
    // Concentrate larger splits and chips along gallery edges and worn work areas.
    const jobs=mineZones[index].groups.map(g=>g.pts[0])
    // Fractures, chips and sediment lenses break up the long survey triangles.
    for(let x0=Math.min(...xs);x0<xmax;x0+=4.2)for(let z0=Math.min(...zs);z0<zmax;z0+=3.6){
      const x=x0+roll()*3.7,z=z0+roll()*3.2
      if(mineComponent(x,z)!==index)continue
      const worked=!mineClearance(x,z,2.48)||jobs.some(([u,v])=>(x-u)**2+(z-v)**2<30)
      const seam=Math.sin(x*.64+z*.33)+Math.cos(z*.61-x*.24)
      if(!worked&&seam<.28&&roll()<.83)continue
      const size=worked?.85:seam>1.1?.71:.47
      const w=(.45+roll()*1.98)*size,d=(.17+roll()*.91)*size
      if(mineClearance(x,z,Math.max(w,d))){
        const y=.009+roll()*.01,k=roll()>.61?0:1,slate=chips[index]
        const angle=roll()*Math.PI,cs=Math.cos(angle),sn=Math.sin(angle)
        const at=(u,v)=>[x+w*u*cs-d*v*sn,y,z+w*u*sn+d*v*cs]
        const a=at(-1,.17),b=at(-.18-roll()*.52,1),c=at(.73,.19+roll()*.51)
        const e=at(1,-.3),f=at(.32,-1),g=at(-.72,-.19-roll()*.5)
        const haul=index===1
        if(!haul){quad(slate[k],a,b,c,e);quad(slate[k],e,f,g,a)}
        const lip=at(-.24,.17)
        if(!haul)tri(slate[k+1],a,b,[lip[0],y+.024,lip[2]])
        if(roll()<.42){
          const p=at(.77,-.18)
          if(!haul)tri(slate[k+2],e,f,[p[0],y+.016,p[2]])
        }
      }
      const r=.07+roll()*.32
      rubble(x,z,r,.035+r*.24,t)
      if(roll()<.4)rubble(x+.27,z+.28,r*.49,.03+r*.15,t)
    }
    if(index===0){
      // Split pit props and sandstone spalls below the dark west bay of the Stag cut.
      // All edges lie below the rail head. The center of the tram approach stays bare.
      for(let j=0;j<3;j++){
        const x=1181.45+j*.34,z=-313.37+j*.31
        const w=1.39-j*.26,tip=.13-j*.09
        if(!mineClearance(x,z,w+.2))continue
        const p=(u,v,h)=>[x+u,h,z+v+tip*u]
        quad(0x49312b,p(-w,-.15,.027),p(-w,.17,.027),p(w,.17,.027),p(w,-.15,.027))
        quad(j===1?0x94603c:0x76442b,p(-w,-.1,.045),p(-w,.12,.049),p(w-.26,.12,.052),p(w,-.1,.047))
        tri(0xc48951,p(w-.36,-.09,.052),p(w-.25,.1,.055),p(w,-.1,.055))
        for(const u of [-.57,.46])quad(0x453941,p(u,-.115,.055),p(u,.13,.055),p(u+.095,.13,.055),p(u+.095,-.115,.055))
      }
      for(let j=0;j<26;j++){
        const x=1181.55+Math.sin(j*2.4)*(1.65+j*.074),z=-313.1+Math.cos(j*2.4)*(.59+j*.041)
        if(mineClearance(x,z,.47))rubble(x,z,.092+.23*Math.abs(Math.sin(j*1.7)),.049+.043*Math.cos(j*.65)**2,j%3?t:chips[0])
      }
      // Independent seed keeps the other galleries unchanged. Keep chips below the rail head.
      let ballastSeed=1873
      const next=()=>((ballastSeed=Math.imul(ballastSeed,1664525)+1013904223>>>0)/4294967296)
      for(let k=0;k<24;k++)for(const side of [-1,1]){
        const u=.88+next()*.48
        for(let j=0;j<6;j++){
          const run=(k+.09+next()*.82)*.68
          const x=1187.3+Math.sin(run*.21)*1.3+side*(u+next()*.53-.22)
          const r=.048+next()*.119
          rubble(x,-312+run,r,.035+r*.29,j%3?t:chips[0])
        }
      }
    }
    // Retired equipment stands beyond the surveyed north walls. Silhouettes
    // mark the return direction from the four broad central chambers.
    const [gx,gz]=[[1034,-169],[1259,-298],[1274,-620],[1001,-841]][index]
    const at=(u,y,v=0)=>[gx+u,y,gz+v]
    const timber=0x9d6b44,iron=0x615664,brass=0xc48c4e
    for(const side of [-1,1]){
      beam(timber,at(side*4.3,0),at(side*3.7,7.3),.62)
      beam(iron,at(side*3.81,4.93),at(side*1.6,7.14),.41)
      box(brass,...at(side*3.8,6.5),.91,.42,.94)
      layer('light');box(accent,...at(side*3.8,6.06,.43),.35,.58,.27);layer('base')
    }
    beam(timber,at(-4.7,7.17),at(4.4,7.17),.52)
    if(index===0){
      beam(timber,at(-3,7.26),at(1.8,10.7),.54)
      beam(timber,at(-1.8,7.32),at(4,10.78),.36)
      for(let j=0;j<4;j++)beam(brass,at(j*.87-1,8.6+j*.54),at(j*.87-.14,7.82+j*.54),.2)
      beam(iron,at(3.68,10.66),at(3.68,8.54),.095)
      box(timber,...at(3.68,8.3),1.16,.75,.78)
    }else if(index===1){
      wheel(gx,gz+.55,3.72,7.6,brass)
      beam(iron,at(-3.51,9,.5),at(-10,5,.5),.11)
      beam(iron,at(3.51,9,.5),at(11,5,.5),.11)
    }else if(index===2){
      beam(iron,at(0,6),at(0,11),.43)
      beam(brass,at(-5.61,9.11),at(5.61,10.73),.39)
      for(const s of [-1,1]){
        for(const j of [-1,1])beam(brass,at(5*s,9.9+s*.7),at(5*s+j,7.5+s*.7),.105)
        box(iron,...at(5*s,7.4+s*.7),2.65,.41,1.36)
      }
    }else{
      for(const s of [-1,1]){
        let prev=at(s*5,4)
        for(let j=0;j<4;j++){
          const next=at(s*(4.5-.32*j*j),6.3+j*1.48)
          beam(0xcfb79d,prev,next,.68-j*.11);prev=next
        }
      }
      for(let j=-2;j<=2;j++)beam(0xbcab91,at(j,7.31),at(j*.9,6.2-.34*Math.abs(j)),.3)
    }
    // Short brightly lit ribs sit inside the existing rock walls.
    for(const ring of floor.rings){
      let travel=0
      for(let i=0;i<ring.length;i++){
        const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length]
        travel+=Math.hypot(x-u,z-v)
        if(travel<6.4)continue
        travel=0
        for(let k=0;k<3;k++)rubble(x+(roll()-.5)*1.4,z+(roll()-.5)*1.4,.38+roll()*.57,.27+roll()*.48,t)
        const h=1+roll()*1.9
        if(index===0){
          for(const s of [-1,1]){
            beam(0x59341e,[x,3.65,z],[x+s*.47,h,z+.2],.2)
            beam(0x996334,[x+s*.47,h,z+.2],[x+s*.76,.24,z+.07],.12)
          }
        }else if(index===1){
          beam(0x8a5035,[x,0,z],[x,3.6,z],.3)
          for(const y of [.31,1.71,3.25])box(0x4d3632,x,y,z,.46,.14,.46)
        }else if(index===2){
          for(let j=0;j<3;j++)box(j===1?0xb29664:t[3],x,.64+j*.5,z,.9,.21,.85)
          beam(0xb9945c,[x,3.93,z],[x,1.86,z],.049)
        }else{
          for(const s of [-1,1])beam(t[1],[x,.14,z],[x+s*.45,h,z+.18],.24)
        }
        layer('light');box(accent,x,h,z,.13,.29,.12);layer('base')
      }
    }
    for(const gate of exits){
      threshold({tri,quad,beam,box,layer},gate,index)
      if(gate.id==='mine-out-D')continue
      const {x,z}=gate
      // A split stone apron with guide arrows, timber sleepers and inset rails.
      disc(x,z,.032,5.4,4.4,t[0],16)
      for(let j=0;j<16;j++){
        const angle=(j+.5)*Math.PI/8
        const at=(offset,r)=>[x+Math.cos(angle+offset)*r,.044,z+Math.sin(angle+offset)*r*.81]
        quad(t[j%3+1],at(-.18,3.33),at(.18,3.33),at(.18,5.23),at(-.18,5.23))
      }
      for(const s of [-1,1]){
        for(let k=0;k<13;k++){
          const v=z-6+.93*k
          if(!mineClearance(x+s*1.52,v,1.15))continue
          box(0x754933,x+s*1.52,.049,v,.87,.068,.27)
          box(0xac9577,x+s*1.52,.11,v,.095,.1,.95)
          for(const pin of [-.14,.14])box(0x4a3a31,x+s*1.52+pin,.104,v,.086,.052,.09)
        }
        const a=x+s*4.08
        box(0x49322d,a,1.8,z,.43,3.6,.51)
        box(t[3],a,.34,z,.94,.68,.94)
        beam(0x916033,[a,2.13,z],[x+s*2.43,4.18,z],.25)
        for(const y of [.74,2.98,3.46])box(0x433b39,a,y,z,.59,.184,.61)
        // Retain an unobstructed travel tile and give each lamp a metal cage.
        for(const side of [-1,1])beam(iron,[a+side*.16,1.93,z+.47],[a+side*.16,2.54,z+.47],.038)
        for(const y of [1.94,2.54])box(brass,a,y,z+.32,.43,.076,.36)
        for(let n=0;n<4;n++)box(0xbb8a54,a,1.14+n*.056,z,.479,.033,.544)
        layer('light');box(accent,a,2.23,z+.32,.28,.53,.23);layer('base')
        if(index===0){
          for(let j=0;j<4;j++){
            const b=[a+s*(.49+.42*j),1.66+.43*j,z-.19*j]
            beam(0x84502b,[a,1.21,z],b,.18)
            beam(0xefd589,b,[b[0]+s*.27,b[1]-.79,b[2]-.22],.118,.04)
          }
        }else if(index===1){
          wheel(a+s*.99,z+.34,1.24,1.46,0xa86637)
          for(let j=0;j<3;j++)box(0x5b4235,a+s*.97,2.95+j*.19,z,.9,.14,.93)
        }else if(index===2){
          const u=a+s*.86
          for(let j=0;j<5;j++){
            box(t[3],u,.56+j*.51,z,1.33,.43,.77)
            for(let k=0;k<3;k++)box(0xddb863,u+s*(.24*k-.23),.56+j*.51,z+.4,.048,.22,.045)
          }
          beam(0xb19564,[a,3.56,z],[a+s*1.73,3.56,z],.14)
        }else{
          for(let j=0;j<4;j++){
            const u=a+s*(.55+j*.73)
            const y=3.55-j*.27
            beam(0xc7b9a7,[u,y,z],[u+s*.6,y-.51,z+.26],.21)
            beam(0xb1a58b,[u+s*.6,y-.51,z+.26],[u+s*.45,y-1.24,z+.47],.15)
            beam(0x847969,[u,y,z],[u+s*.78,y-.27,z],.28)
          }
        }
      }
      for(const j of [1,2,3]){
        const v=z+j*1.21
        for(const s of [-1,1])beam(accent,[x,.067,v-.27],[x+s*.44,.067,v+.22],.065,.12)
      }
    }
    // Reclaimed work yards. The broken fixtures lie flush with the chamber floor.
    // Their spokes, gauges and ribs frame the open fighting space.
    for(const [j,group] of mineZones[index].groups.entries()){
      if(group.rail||group.wanderer||group.kind==='Vein guard')continue
      const [x,z]=group.pts[0]
      const radius=group.kind==='Silver'?3.7:2.85
      const a=j*1.879,at=(u,v,h=.076)=>[x+u*Math.cos(a)-v*Math.sin(a),h,z+u*Math.sin(a)+v*Math.cos(a)]
      const inset=(p,q,color,width)=>{
        if([p,q].every(([u,,v])=>mineComponent(u,v)===index))beam(color,p,q,width,.041)
      }
      const rim=(angle,r)=>at(r*Math.cos(angle),r*Math.sin(angle))
      if(index===0){
        for(let n=0;n<5;n++){
          const dir=n*1.23
          const fork=rim(dir+.34,1.84)
          inset(rim(dir,.87),fork,0x3e2923,.18)
          inset(fork,rim(dir+.19,radius+.65),0x734525,.11)
          inset(fork,rim(dir+.61,radius),0xad7950,.084)
        }
      }else if(index===1){
        if(group.card==='M12X-1-G22'||group.card==='M12X-1-G21'||group.card==='M12X-1-G34'){
          if(group.card==='M12X-1-G22')westernYard({quad,tri,disc,at,rubble})
          // Recessed rotating deck. Nothing rises above the running surface of the rails.
          const r=radius,iron=0x37343a
          const arc=(j,s,y)=>at(s*Math.cos(j*Math.PI/16),s*Math.sin(j*Math.PI/16),y)
          const ring=(j,s,t,y,c)=>quad(c,arc(j,s,y),arc(j+1,s,y),arc(j+1,t,y),arc(j,t,y))
          disc(x,z,.019,r+.44,r+.44,0x27252a,32)
          for(let j=0;j<32;j++){
            ring(j,r-.26,r+.12,.051,j%3?0x574638:0x705943)
            ring(j,r+.15,r+.43+.08*Math.sin(j*4),.033,[0x675b50,0x595352,0x746b60,0x827565][j%4])
            ring(j,r-.25,r-.18,.066,0xa87849)
            ring(j,r+.014,r+.094,.059,iron)
            if(j%2===0){
              const [u,,v]=arc(j+.5,r-.059,0)
              disc(u,v,.068,.058,.058,0xbf905f,6)
            }
          }
          for(let k=-7;k<=7;k++){
            const v=k*.321,d=Math.sqrt((r-.31)**2-(Math.abs(v)+.144)**2)
            const p=(s,t)=>at(s*d,v+.148*t,.052)
            quad([0x855236,0x97633f,0x79452f,0x74503e][(k+7)%4],p(-1,-1),p(-1,1),p(1,1),p(1,-1))
            if(k%2===0)inset(at(-d*.83,v-.038,.063),at(d*.92,v-.032,.063),0x603e2a,.018)
          }
          for(const sign of [-1,1]){
            const p=(u,v,y)=>at(u,.65*sign+v,y)
            quad(iron,p(-3,-.105,.077),p(-3,.105,.077),p(3,.105,.077),p(3,-.105,.077))
            quad(0xbba78a,p(-3,-.033,.091),p(-3,.033,.091),p(3,.033,.091),p(3,-.033,.091))
            for(let j=-2;j<=2;j++)for(const s of [-1,1]){
              const [u,,v]=p(j+.07,.167*s,0)
              disc(u,v,.074,.06,.06,0x343135,5)
            }
          }
          disc(x,z,.065,.49,.49,iron,16)
          disc(x,z,.077,.39,.39,0xbb7943,16)
          disc(x,z,.083,.26,.26,0x443938,12)
          disc(x,z,.089,.114,.114,0x977c5f,8)
        }else if(group.card==='M12X-1-G14'){
          // The Engineer's abandoned turntable. Recessed ashlar, water-dark boards
          // and bronze gear teeth stay below the existing combat markings.
          const point=(k,r,h)=>at(Math.cos(k*Math.PI/16)*r,Math.sin(k*Math.PI/16)*r,h)
          const panel=(start,end,inner,outer,y,color)=>{
            const p=[point(start,inner,y),point(end,inner,y),point(end,outer,y),point(start,outer,y)]
            if(p.every(([u,,v])=>mineComponent(u,v)===index))quad(color,...p)
          }
          for(let k=0;k<32;k++){
            panel(k+.015,k+.985,.56,3.63,.027,k%3?0x344856:0x3d525e)
            panel(k+.03,k+.97,3.36,3.83,.038,k%3?0x253342:0x2c3845)
            if(k===7||k===8||k===21)continue
            panel(k+.025,k+.975,.84,3.04,.045,[0x624237,0x755340,0x68483b,0x845c41][k%4])
            panel(k+.04,k+.96,3,3.32,.051,0x352933)
            panel(k+.02,k+.98,3.13,3.34,.062,k%2?0xb57947:0x90613d)
            panel(k+.24,k+.76,3.32,3.64,.065,k%2?0x875532:0xaa703a)
            if(k%4===0){
              inset(point(k,.64,.079),point(k,3.07,.079),0x302e34,.19)
              inset(point(k,.83,.089),point(k,2.94,.089),0xa17d54,.048)
            }
            if(k%2===0){
              const [u,,v]=point(k+.5,2.81,0)
              disc(u,v,.081,.075,.075,0xd9b571,6)
            }
          }
          disc(x,z,.082,.92,.92,0x292b35,16)
          disc(x,z,.088,.75,.75,0xac7643,16)
          disc(x,z,.092,.52,.52,0x463837,12)
          disc(x,z,.096,.31,.31,0xbb8c58,8)
        }else{
          for(let k=0;k<16;k++){
            if((j+k)%7===0)continue
            const angle=k*Math.PI/8
            inset(rim(angle,radius),rim(angle+Math.PI/8,radius),k%3?0x744230:0xaf7544,.135)
            if(k%2===0)inset(rim(angle,.39),rim(angle,radius-.07),0x303039,.105)
          }
          disc(x,z,.065,.44,.44,0xb17a41)
        }
        // Old cart ruts break off outside the wheel hub. Flush with walkable stone.
        const along=(u,v)=>at(u,v,.034)
        const strip=(u,v,s,d,c)=>quad(c,along(u,v),along(u,v+d),along(u+s,v+d),along(u+s,v))
        for(const sign of [-1,1]){
          for(let n=0;n<7;n++){
            const u=sign*(radius+.55+n*1.16)
            const [px,,pz]=along(u,0)
            if(!mineClearance(px,pz,1.53))break
            if((n+j)%4!==1)strip(u,-1,.19,1.98,0x705649)
            for(const side of [-.65,.65]){
              const v=side+(sign*n*n*.01)
              const rut=(du,dv)=>at(u+sign*du,v+dv,.039)
              quad(0x394753,rut(0,-.11),rut(0,.11),rut(1.12,.11),rut(1.12,-.11))
              quad(0xb49b77,rut(.1,.116),rut(.1,.175),rut(1,.175),rut(1,.116))
            }
          }
        }
      }else if(index===2){
        // Engrave the assay marks in stone. Raised beam gauges crossed over the warning strip.
        const plate=(u,v,w,d,h,c)=>{
          const corners=[at(u,v,h),at(u,v+d,h),at(u+w,v+d,h),at(u+w,v,h)]
          if(corners.every(([a,,b])=>mineComponent(a,b)===index))quad(c,...corners)
        }
        for(const sign of [-1,1])for(let k=0;k<9;k++){
          const v=k*.65-2.91,u=sign*radius
          plate(u-.39,v,.78,.61,.021,k%2?0x775b42:0x634d3c)
          plate(u-.28,v+.06,.56,.49,.025,0x92734f)
          const length=k%3?.29:.5
          plate(u+(sign<0?.24-length:-.24),v+.24,length,.106,.032,0xe1b667)
        }
      }else if(group.card==='M12Z-1-G19'){
        eclipseRelics({tri,quad})
      }else{
        buriedRibs(at,quad,group.card)
      }
      for(let k=0;k<17;k++){
        const r=radius*(.83+.63*roll()),[u,,v]=rim(roll()*6.28,r)
        if(mineClearance(u,v,.6))rubble(u,v,.14+roll()*.52,.08+roll()*.21,t)
      }
    }
    // Distinct wear strips around firing cells keep both flanks legible.
    for(const group of mineZones[index].groups){
      if(!group.rail)continue
      // The themed pieces supply the complete rail and pillar. Keep the
      // wear and stones near the encounter without a second set of posts.
      const [hx,hz]=group.pts[0]
      for(let j=0;j<11;j++){
        const a=roll()*Math.PI*2,r=1.47+roll()*1.48
        const sx=hx+Math.cos(a)*r,sz=hz+Math.sin(a)*r
        if(mineClearance(sx,sz,.45))rubble(sx,sz,.16+roll()*.42,.08+roll()*.16,t)
      }
    }
  }
  for(const {x,z} of CABLE){
    for(const s of [-1,1])beam(0x67492f,[x+s*1.01,0,z],[x+s*.8,3.8,z],.23)
    beam(0x986439,[x-1.31,3.65,z],[x+1.31,3.65,z],.29)
    wheel(x,z,.58,3.48,0xd9a652)
    box(0x7b5631,x,.093,z,2.38,.15,1.72)
    for(const s of [-1,1])box(0xdfb755,x+s*.83,.81,z,.14,1.46,.14)
  }
}

// Cross sections follow the arch in the local lateral/height plane.
function buriedRibs(local,quad,card){
  // Turn away from walls, neighbouring cages and monster home tiles.
  const turn=({
    'M12Z-1-G31':11,'M12Z-1-G42':11,'M12Z-1-G47':11,'M12Z-1-G48':-11,
    'M12Z-1-G49':2,'M12Z-1-G51':15,'M12Z-1-G53':6,'M12Z-1-G55':2
  })[card]??0
  const cos=Math.cos(turn*Math.PI/32),sin=Math.sin(turn*Math.PI/32)
  const at=(u,v,h)=>{
    const x=u*1.5,z=v*1.5-3.66
    return local(x*cos-z*sin,x*sin+z*cos,h*1.5)
  }
  const ivory=[0xb28e74,0xd1ae89,0xf1d1a1,0xffe6be,0xf5d5a5,0xe4be92,0xc69d79,0x997967]
  function join(a,b){
    for(let i=0;i<8;i++){
      const j=(i+1)%8
      quad(ivory[i],a[i],a[j],b[j],b[i])
    }
  }
  const ring=fn=>Array.from({length:8},(_,i)=>fn(Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)))
  for(let k=0;k<8;k++){
    const x=(k-4)*.57,z=.15*Math.sin(k*.72),s=1-.034*(k-3)**2
    const y=.12+.77*s
    const slope=-.77*.068*(k-3)/.57
    let last
    for(const [u,r] of [[-.34,0],[-.3,.2],[-.14,.24],[.08,.17],[.22,.225],[.3,.16],[.34,0]]){
      const radius=r*s*4/3
      const next=ring((c,d)=>at(x+u,z+c*radius,y+d*radius+slope*u))
      if(last)join(last,next)
      last=next
    }
    last=null
    for(const [h,r] of [[0,.25],[.32,.16],[.51,.1],[.53,0]]){
      const next=ring((c,d)=>at(x+(r*c+h*.46)*s,z+r*d*s,y+h*s))
      if(last)join(last,next)
      last=next
    }
    if(k===0||k>6)continue
    for(const side of [-1,1]){
      last=null
      const broken=k===1&&side===1
      for(let i=0;i<=11;i++){
        const t=i*.164-.17,r=(.155-.006*i)*Math.sqrt(s)*4/3
        const next=ring((c,d)=>{
          const angle=t+(broken&&i===4?.09*c+.045*d:0)
          return at(x-.26*i/11+c*r,z+side*(.07+(1.75*s+d*r)*Math.sin(angle)),
            (y+d*r)*Math.cos(angle))
        })
        if(last&&(!broken||i<=4||i>=10))join(last,next)
        if(broken&&(i===4||i===9))join(next,next.map(()=>next[0]))
        last=next
      }
    }
  }
}

// Buried relics flank the north-south patrol. Flat, split faces keep attack warnings clear.
function eclipseRelics({tri,quad}){
  const p=(x,z,y=.036)=>[1196.5+x,y,-836.5+z]
  const band=(a,b,w,d,col,edge)=>{
    const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz)
    const lip=(v,s)=>[v[0]+s*dz/len,.026,v[2]-s*dx/len]
    quad(col,lip(a,-w),lip(b,-d),b,a)
    quad(edge,a,b,lip(b,d),lip(a,w))
  }
  // Two disconnected sections of a great spine. Short, chipped ends face the runner.
  for(let j=0;j<12;j++){
    if(j===4||j===9)continue
    const z=j*.92-.35,x=-4.4+.53*Math.sin(j*.49)
    const spine=p(x,z,.079)
    band(spine,p(x+.19*Math.cos(j*.49),z+.79,.062),.29,.22,0x756477,0xc3a489)
    for(const side of [-1,1]){
      if((j===3||j===8)&&side<0)continue
      const span=1.62+.72*Math.sin(j*.33)
      const bend=p(x+side*span*.61,z+.11,.066)
      const tip=p(x+side*span,z+.66,.051)
      band(spine,bend,.16,.145,0x887375,0xd6bea0)
      band(bend,tip,.145,.046,0x705e6a,0xb5998b)
      if(j%3===1)band(p(x+side*(span+.12),z+.77),p(x+side*span,z+1.15),.078,.018,0x69556b,0xd0b89d)
    }
  }
  // A crescent of amethyst inlaid into fractured black stone beside the ruined shrine.
  for(let k=0;k<25;k++){
    if(k===6||k===17)continue
    const arc=(t,r,h)=>p(2.18+r*Math.cos(t*.101-1.27),5.1+r*Math.sin(t*.101-1.27),h)
    const w=.89*Math.sin((k+.5)*Math.PI/25)
    const a=arc(k,4.3,.029),b=arc(k+.96,4.3,.029),c=arc(k+.96,4.3-w,.029),d=arc(k,4.3-w,.029)
    const tip=arc(k+.43,4.3-w*.4,.081)
    tri(0x896297,a,b,tip);tri(0x432d51,b,c,tip)
    tri(k%4?0xa87cb5:0xd3acd7,c,d,tip);tri(0x63477e,d,a,tip)
  }
}
