import {vaultRooms} from './layout.js'

const pi=Math.PI, sides=[-1,1], ash=0x424b43, bronze=0xa08150, gold=0xd7b677, lime=0xb3ae93, soot=0x161c1b
const cloth={jackals:0xa66436,mimics:0x714064,guards:0x922f26,mages:0x30567a,thieves:0x485535,cache:0x916125,archive:0x33584e,seal:0x492e4e}

// A taper on the inner edge lets the individual arch stones meet at radial joints.
export function masonry(T){
  function prism(points){
    const s=new T.Shape()
    points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y))
    s.closePath()
    return new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false}).translate(0,0,-.5)
  }
  return {
    fan:prism(Array.from({length:14},(_,i)=>[Math.cos(i*pi/13)*.5,Math.sin(i*pi/13)*.5])),
    wedge:prism([[-.425,-.5],[.425,-.5],[.575,.5],[-.575,.5]]),
    stone:prism([[-.5,-.38],[-.44,-.5],[.46,-.5],[.5,-.43],[.5,.34],[.46,.5],[-.46,.5],[-.5,.4]]),
    pennon:prism([[-.5,.5],[.5,.5],[.5,-.32],[.33,-.26],[.28,-.39],[0,-.5],[-.36,-.33],[-.5,-.43]]),
    cup:new T.CylinderGeometry(.5,.19,1,8)
  }
}

export function arcade(T,plan,put,flush,lights,cuts,random,rock){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32)
  for(const [r,a] of [[0,.92],[.19,.42],[.52,.11],[1,0]])gradient.addColorStop(r,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64)
  const glow=new T.SpriteMaterial({map:new T.CanvasTexture(canvas),color:0xff872c,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  function section(vertical,sign,cross,mid,len,key,portal=false){
    const yaw=vertical?pi/2:0
    const fx=(a,b)=>vertical?cross+sign*b:mid+a,fz=(a,b)=>vertical?mid+a:cross+sign*b
    const place=(form,c,a,y,b,w,h,d,roll=0,lit=false)=>put(form,c,fx(a,b),y,fz(a,b),w,h,d,yaw,vertical?-roll:roll,lit)
    const box=(...args)=>place('block',...args)
    const halos=[]
    const wx=fx(0,0),wz=fz(0,0)
    const district=key||vaultRooms.reduce((near,r)=>{
      const dist=q=>Math.hypot(wx-q.x,wz-q.z)
      return dist(r)<dist(near)?r:near
    }).key
    const offset=Math.abs(Math.round(wx*7+wz*11))

    function arch(a,y,r,t,b,d,n,col){
      for(let j=0;j<n;j++){
        const angle=pi*((j+.5)/n-.5),keyStone=j===(n-1)/2
        place('wedge',keyStone?lime:col||rock(),a-r*Math.sin(angle),y+r*Math.cos(angle),b,
          2*r*Math.tan(pi/(2*n))*.988,t*(keyStone?1.38:1),d+(keyStone?.18:0),angle)
      }
    }
    function fire(a){
      box(ash,a,1.95,-.58,.64,1.31,.48)
      box(bronze,a,2.02,-.87,.32,.23,1.43)
      place('cup',0x754527,a,2.32,-1.19,1.35,.57,1.35)
      place('pillar',gold,a,2.62,-1.19,1.48,.14,1.48)
      for(let i=-2;i<=2;i++){
        const h=1.54-Math.abs(i)*.39+random()*.29
        place('gem',i===0?0xfff8b9:i%2?0xffc441:0xff7726,a+i*.2,2.57+h*.38,-1.19+random()*.22,.52,h,.58,-i*.19,true)
      }
      for(let i=0;i<4;i++)place('gem',0xffd480,a+random()-.5,3.5+random()*1.38,-1.26,.05,.16,.05,0,true)
      const halo=new T.Sprite(glow)
      halo.position.set(fx(a,-1.53),3.09,fz(a,-1.53));halo.scale.setScalar(5.4)
      halos.push(halo)
      lights.push([fx(a,-2),3.45,fz(a,-2),0xff9d43])
    }
    function pier(a){
      place('pillar',ash,a,4.2,.02,1.52,8.4,1.52)
      for(const [y,h,w,c] of [[.48,.96,2,lime],[1.15,.36,1.79,bronze],[1.48,.3,1.62,lime],[6.72,.18,1.63,bronze],[7.15,.68,1.86,lime],[7.61,.28,2.12,bronze],[8.02,.54,2.36,ash]])
        place('pillar',c,a,y,0,w,h,w)
      for(const s of sides)box(0x588276,a+s*.36,4.1,-.63,.15,4.95,.17)
    }
    if(portal){
      const r=len/2+.51
      for(const s of sides) pier(s*r)
      // Carry the room's heraldry down both sides of each arch. Stepped
      // bronze shoes face both approaches and stay within the pier footprint.
      for(const s of sides)for(const face of sides){
        const x=s*r
        // Recessed enamel with a stepped toe and paired bright fasteners.
        box(soot,x,.16,face*.98,1.34,.28,.2)
        box(bronze,x,.47,face*.97,1.08,.67,.12)
        for(const edge of sides)box(gold,x+edge*.39,.48,face*1.09,.08,.23,.045)
        box(cloth[key],x,.48,face*1.045,.92,.5,.05)
        place('gem',gold,x,.48,face*1.1,.24,.38,.09)
        box(bronze,x,1.78,face*.77,.62,.11,.11)
        box(cloth[key],x,2.57,face*.765,.47,1.46,.095)
        place('gem',gold,x,2.57,face*.845,.29,.89,.095)
      }
      arch(0,4.35,r,r*.3,0,1.72,19)
      arch(0,4.35,r*.858,.15,0,1.84,19,bronze)
      for(const s of sides){
        place('pennon',cloth[key],s*len*.39,5.93,0,1.25,4.75,1.93)
        for(const b of [-1,1])place('gem',gold,s*len*.39,5.48,b,.69,1.65,.21)
      }
      place('gem',gold,0,4.35+r,0,1.62,2.75,2.12)
      for(const b of [-1,1])place('gem',0x94edd6,0,4.35+r,b,.81,1.6,.56,0,true)
    }else{
      box(0x272e2b,0,4.33,1.21,len+.02,9.14,2.25)
      for(let row=0;row<8;row++){
        const count=Math.ceil(len/2.64),width=len/count
        for(let k=0;k<count+row%2;k++){
          const lo=Math.max(0,(k-row%2*.5)*width),hi=Math.min(len,(k+1-row%2*.5)*width)
          place('stone',row?rock():ash,(lo+hi-len)/2,row*1.1+.55,.47+random()*.1,hi-lo-.026,1.08,1.12)
        }
      }
      for(const [y,h,b,c] of [[.37,.77,2.87,ash],[.89,.26,2.72,lime],[7.52,.16,2.68,bronze],[7.93,.58,2.84,lime],[8.47,.52,3.06,ash],[8.89,.34,3.14,soot]])
        box(c,0,y,1.02,len+.015,h,b)
      const cap=Math.ceil(len/2.29)
      for(let i=0;i<cap;i++)place('stone',i%3?0x262e2b:0x313d36,(i+.5)*len/cap-len/2,9.17,1,len/cap-.025,.46+random()*.3,3.32)
      const bays=Math.floor(len/6.52)
      for(let k=0;k<bays;k++){
        const a=(k+.5)*len/bays-len/2
        if(k>0||len/bays>7.9)pier(a-len/bays/2+.58)
        box(soot,a,2.78,-.16,3.72,3.53,.19)
        place('fan',soot,a,4.53,-.16,3.79,3.79,.19)
        arch(a,4.54,2.12,.64,-.27,.79,13)
        for(const s of sides){
          for(let i=0;i<4;i++)place('stone',rock(),a+s*2.12,1.45+.89*i,-.27,.65,.87,.79)
          box(lime,a+s*2.12,4.47,-.34,.92,.28,1.01)
          box(bronze,a+s*1.74,2.8,-.34,.12,3.55,.26)
        }
        box(lime,a,1.13,-.31,4.8,.29,1.12)
        const motif=(offset+k)%4
        if(key&&motif===0)relief(key,a,box,place)
        else alcove(district,a,motif,box,place)
        if(k===Math.floor(bays/2))fire(a)
      }
      for(let i=0;i<len*.74;i++){
        const r=.13+random()**3*.51
        place('chip',rock(),(random()-.5)*len,.1,-.43-random()*.56,r,r*.84,r*1.26,random()*3)
      }
    }
    const group=flush()
    for(const halo of halos)group.add(halo)
    group.name=portal?'Threshold '+key:'Arcade '+(key||'cloister')
    cuts.push({group,x:fx(0,0),z:fz(0,0),vertical,sign,cross,mid,len,height:portal?12.5:9.8,portal})
  }
  const sidesOfRooms=vaultRooms.flatMap(({key,x,z,w,d})=>[false,true].flatMap(vertical=>sides.map(sign=>({
    key,vertical,sign,cross:vertical?x+sign*w/2:z+sign*d/2,mid:vertical?z:x,len:vertical?d:w
  }))))
  const matches=(e,r)=>e.vertical===r.vertical&&e.sign===r.sign&&e.cross===r.cross&&e.end>r.mid-r.len/2&&e.start<r.mid+r.len/2
  for(const e of plan.edges){
    const room=sidesOfRooms.find(r=>matches(e,r))
    const n=Math.ceil((e.end-e.start)/23),len=(e.end-e.start)/n
    for(let j=0;j<n;j++)section(e.vertical,e.sign,e.cross,e.start+(j+.5)*len,len,room?.key)
  }
  for(const r of sidesOfRooms){
    const edges=plan.edges.filter(e=>matches(e,r)).sort((a,b)=>a.start-b.start)
    for(let i=1;i<edges.length;i++){
      const l=edges[i-1].end,h=edges[i].start
      if(h-l>=7)section(r.vertical,r.sign,r.cross,(l+h)/2,h-l,r.key,true)
    }
  }
}
function relief(key,a,box,place){
  const gem=(x,y,w,h,c=gold)=>place('gem',c,a+x,y,-.64,w,h,.23)
  const bar=(x,y,w,h,r=0,c=gold)=>box(c,a+x,y,-.58,w,h,.13,r)
  const ring=(w,h,r=0)=>place('hoop',bronze,a,4.31,-.54,w,h,.19,r)
  place('pennon',cloth[key],a,3.77,-.33,2.87,4.77,.16)
  for(const s of sides)bar(s*1.28,3.98,.065,4.13)
  switch(key){
    case 'jackals':
      for(const s of sides){
        gem(s*.69,4.93,.61,1.68)
        bar(s*.46,4.18,1.06,.39,s*.55,lime)
        gem(s*.44,4.21,.23,.26,soot)
      }
      gem(0,3.66,.95,1.22,lime)
      break
    case 'mimics':
      for(const s of sides){
        bar(0,4.23+s*.67,2.26,.21)
        for(let i=-2;i<=2;i++)gem(i*.42,4.23+s*.51,.4,.82,lime)
      }
      break
    case 'guards':
      for(const s of sides){
        bar(0,4.3,.16,3.28,s*.63)
        bar(s*.63,3.46,.82,.16,s*.63)
      }
      gem(0,4.29,1.36,1.76)
      break
    case 'mages':
      for(const s of sides)ring(2.58,1.07,s*.78)
      gem(0,4.31,.61,.99,0x7ce1dc)
      break
    case 'archive':
      for(const s of sides){
        bar(s*.53,4.26,.96,1.52,s*.11,lime)
        for(let i=0;i<4;i++)box(ash,a+s*.54,4.68-i*.24,-.68,.63,.07,.07,s*.11)
      }
      break
    case 'cache':
      bar(0,4.71,2.35,.14)
      bar(0,4.26,.19,2.78)
      for(const s of sides){
        bar(s*.88,4.24,.07,1.04)
        place('cup',gold,a+s*.88,3.68,-.61,.93,.46,.41)
      }
      break
    case 'seal':
      ring(2.1,2.1)
      for(let i=0;i<8;i++)bar(Math.sin(i*pi/4)*1.17,4.31+Math.cos(i*pi/4)*1.17,.13,.51,-i*pi/4)
      gem(0,4.31,1.05,1.84,0xd1b3df)
      break
    case 'thieves':
      for(const s of sides)bar(s*.49,4.44,.19,2.92,s*.42)
      gem(0,4.12,.58,.77)
      break
  }
}

// These fittings sit inside the existing blind arches. Keep them in the wall
// batch so that a camera cut removes the contents along with the masonry.
function alcove(key,a,motif,box,place){
  const wood=0x573829,oak=0x91613c,verdigris=0x477670,bone=0xd6c9a3
  const panel=(c,u,y,w,h,r=0,b=-.48)=>box(c,a+u,y,b,w,h,.14,r)
  const stud=(u,y,c=bronze)=>place('stone',c,a+u,y,-.64,.16,.16,.12,.785)
  if(motif===1){
    // A broken lower grille exposes a dark drain. The mineral stains stop at the sill.
    for(let j=-2;j<=2;j++){
      const top=4.55+Math.sqrt(3-(j*.56)**2)
      const bottom=j===-1?2.72:1.32
      panel(j%2?ash:verdigris,j*.56,(top+bottom)/2,.15,top-bottom)
    }
    panel(bronze,0,3.88,3.4,.19)
    for(const s of sides)stud(s*1.12,3.88)
    return
  }
  if(motif===3){
    // Recessed stone shutters, old pry marks and a pair of oxidised straps.
    for(let j=-2;j<=2;j++){
      const top=4.44+Math.sqrt(3-(j*.59)**2)
      panel(j%2?0x504e44:0x464a41,j*.59,(top+1.3)/2,.55,top-1.3,0,-.34)
    }
    for(const y of [2.1,4.46]){
      panel(verdigris,0,y,3.24,.26)
      for(const s of sides)stud(s*1.28,y)
    }
    panel(soot,.88,3.19,.11,1.61,.27)
    panel(lime,1.04,2.66,.07,.61,.27)
    return
  }
  if(key==='archive'||key==='thieves'){
    // Half-emptied shelves of waxed ledgers or folded bolts of stolen cloth.
    for(let j=0;j<3;j++){
      const y=1.54+j*1.23
      panel(wood,0,y,3.3,.22)
      panel(oak,0,y+.09,3.32,.07,0,-.6)
      for(let k=0;k<5;k++){
        if((k+2*j+motif)%6===0)continue
        const x=-1.21+.57*k,h=.64+((j+k)%3)*.12
        const c=[0x893b29,0x535e47,0x654465,0x996f42][(j+k)%4]
        if(key==='archive'){
          panel(c,x,y+.11+h/2,.48,h,k===4?-.16:0)
          panel(bone,x,y+.34,.37,.09,0,-.62)
        }else panel(c,x,y+.37,.53,.46,.08)
      }
    }
  }else if(key==='seal'){
    // The missing sun rays match the broken eclipse monuments.
    place('hoop',bronze,a,3.86,-.45,2.42,2.42,.62)
    for(let i=0;i<16;i++){
      if(i===3||i===4||i===11)continue
      const t=i*pi/8
      panel(i%2?bronze:gold,1.39*Math.sin(t),3.86+1.39*Math.cos(t),.17,i%2?.32:.58,-t)
    }
    for(const s of sides){
      panel(verdigris,s*.52,3.17,.16,2.32,s*.47,-.61)
      stud(s*1.04,2.16)
    }
    place('gem',0x942f37,a,3.86,-.69,1.1,1.82,.49)
    place('gem',0xffa044,a,3.86,-.91,.43,1.04,.18,0,true)
  }else if(key==='mages'){
    // Graduated bronze sights around a dark blue lens.
    panel(0x234258,0,3.81,2.14,2.14,pi/4,-.35)
    for(let i=0;i<12;i++){
      const t=i*pi/6
      panel(i%3?bronze:gold,1.31*Math.sin(t),3.81+1.31*Math.cos(t),.12,i%3?.3:.65,-t)
    }
    panel(0x86c4b8,0,3.81,.79,.79,pi/4,-.55)
    panel(soot,0,3.81,.21,.66,0,-.71)
  }else if(key==='guards'||key==='jackals'){
    for(const s of sides){
      panel(wood,s*.79,3.36,.15,3.92,s*.12)
      place('stone',key==='guards'?lime:bone,a+s*.53,5.19,-.53,.52,.52,.31,pi/4)
    }
    panel(cloth[key],0,3.18,1.68,1.68,pi/4,-.6)
    panel(bronze,0,3.18,1.19,1.19,pi/4,-.76)
    panel(ash,0,3.18,.86,.86,pi/4,-.9)
  }else{
    // A bank of strongboxes. One open slot leaves a dark gap.
    for(let j=0;j<3;j++)for(const side of sides){
      if(j===motif&&side===1)continue
      const x=side*.77,y=1.91+j*1.05
      panel(j%2?wood:0x473127,x,y,1.44,.94)
      panel(verdigris,x,y+.15,1.44,.15,0,-.61)
      if(key==='mimics'&&j===1){
        panel(soot,x,y-.08,1.36,.31,0,-.62)
        for(let i=-2;i<=2;i++)place('gem',bone,a+x+i*.25,y+.03,-.71,.19,.37,.11)
      }else{
        panel(bronze,x,y,.24,.42,0,-.71)
        panel(soot,x,y-.05,.08,.16,0,-.8)
      }
    }
  }
}
