import {buildMountainArt} from './district-mountain-art.js'

// Summit works and ordinary detours only. The water kit owns the crossings.
// Survey points are X,Z,travel Y,original ground Y. Kit vertices are X,Y,Z.
const stone = {
  'Briar Vale':[0xa99779,0xaf9d80,0x9e8e75,0x766a5b,0xc5b395],
  'Tusk Run':[0xad926d,0xb49b77,0xa58c6e,0x756451,0xd2bb90],
  Thornwood:[0x897c64,0x91876c,0x83765f,0x5d5449,0xb2a38a],
  'Copper Rise':[0xb27851,0xb8815d,0xa8724c,0x715044,0xd8a477],
  Stoneford:[0x898681,0x938f87,0x86837e,0x555456,0xbcb5a6],
  'Bone Hollow':[0xb4a68c,0xc2b398,0xab987e,0x6a594a,0xdecba2],
  'Flint Ridge':[0x736361,0x88706b,0x65595b,0x423b40,0xd28a5c],
  'Old Cairns':[0x8c8d83,0x939689,0x75796e,0x51544e,0xb5bda6],
  'Crag Pass':[0xb66e4c,0xc58057,0xaa6349,0x704334,0xe6b47e],
  // Tread, light flags, weathered edges, retaining faces, dressed trim.
  'Dusk Fen':[0x82788a,0x998c9c,0x756c80,0x494259,0xc9b5d7],
  'Broken Tor':[0xaa917a,0xbfa68e,0x99836e,0x6a5548,0xe2bd83],
  'Iron Reach':[0x8d8278,0x9e9489,0x776e67,0x4c4544,0xcdb799],
  'Cinder Gulch':[0x936d60,0xa97e6a,0x79594f,0x493b3d,0xe0a071],
  'Grave March':[0x74727d,0x898895,0x646470,0x434352,0xb4acbc],
  'High Scar':[0x635b66,0x786d77,0x544e59,0x37333d,0xd58a66],
  'Pale Watch':[0x8b9dad,0xa3b4c0,0x758999,0x45556a,0xdcecf5],
  'Cold Barrow':[0x85899f,0xa1a7bd,0x747993,0x494e68,0xc3d5f4],
  Icefall:[0x829bad,0xa2bbc9,0x6e889d,0x3e5267,0xd5f3ff],
  'Rime Peaks':[0x9597a5,0xb6bbc7,0x797e8c,0x474859,0xe4e6f3]
}
const mix=(a,b,t)=>a+(b-a)*t
const lift=([x,y,z],h)=>[x,y+h,z]
const lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]

export function buildTrails(d,kit){
  const {climbs,construction,ground_shortcuts}=d.survey
  const colors=stone[d.district]
  if(!colors)throw Error('Missing trail stone for '+d.district)
  const {triangle,beam,ground}=kit
  function quad(a,b,c,f,color){
    triangle(a,b,c,color)
    triangle(a,c,f,color)
  }
  // Carry the cut to the exposed lip. Limit the segment length to half a
  // unit so a hollow between the two support bays cannot expose daylight.
  function skirt(edge,side,len,bridge){
    const count=Math.ceil(len/.5)
    function sample(t){
      const top=edge(side,t), opposite=edge(1-side,t)
      const span=Math.hypot(top[0]-opposite[0],top[2]-opposite[2])
      const out=lerp(top,opposite,-.14/span)
      const terrain=ground(out[0],out[2])??top[1]
      const h=terrain-top[1]
      return {top,h,bottom:[out[0],terrain-.12,out[2]],cap:[out[0],Math.max(terrain+.06,top[1]),out[2]]}
    }
    let a=sample(0)
    for(let i=1;i<=count;i++){
      const b=sample(i/count)
      if(!bridge && Math.min(a.h,b.h)<-.1)
        quad(a.top,b.top,b.bottom,a.bottom,colors[3])
      if(Math.max(a.h,b.h)>.12){
        const tiers=Math.ceil(Math.max(a.h,b.h)/.65)
        for(let k=0;k<tiers;k++){
          const lo=k/tiers,hi=(k+1)/tiers
          quad(lerp(a.top,a.cap,lo),lerp(b.top,b.cap,lo),lerp(b.top,b.cap,hi),
            lerp(a.top,a.cap,hi),colors[(i+k)%2?2:3])
        }
        beam(a.cap,b.cap,.053,colors[1])
      }
      a=b
    }
  }

  // The ascent checks use the actual gate waypoints. No horizontal
  // beam spans the trail. Players can see and descend the entire incline.
  function marker(left,right,upL,upR){
    const span=Math.hypot(right[0]-left[0],right[2]-left[2])
    for(const side of [0,1]){
      const base=lerp(left,right,side===0?-.38/span:1+.38/span)
      const [x,y,z]=base, bottom=Math.min(ground(x,z)??y,y)-.23
      const yaw=Math.atan2(left[2]-right[2],right[0]-left[0])
      kit.box(x,(bottom+y+1.86)/2,z,.44,y+1.86-bottom,.45,0x40383d,yaw)
      for(const [h,w,c] of [[.13,.65,0x66555b],[.39,.54,0xb96334],[1.49,.5,0xe4a45e],[1.84,.57,0x76636a]])
        kit.box(x,y+h,z,w,.16,w,c,yaw)
      kit.rock(x,y+2.04,z,.19,.31,.19,0xe57c37)
      const offset=side===0 ? .095 : .905
      const u=lerp(left,right,offset), v=lerp(upL,upR,offset)
      const a=lerp(u,v,.022), b=lerp(u,v,.17)
      beam(lift(a,.015),lift(b,.015),.028,0xeab15d)
    }
    // A narrow flush band follows the exact inclined surface.
    quad(lift(left,.008),lift(right,.008),lift(lerp(right,upR,.024),.008),
      lift(lerp(left,upL,.024),.008),0xcb7d43)
  }

  function path(points,width,works,gate){
    const sections=works?.filter(w=>w.method==='Stone steps'||w.method==='Bench')
    const turns=works?.filter(w=>w.method.endsWith('shelf')) || []
    const segments=[]
    let distance=0
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1], dx=points[i][0]-x, dz=points[i][1]-z
      const len=Math.hypot(dx,dz)
      segments.push({nx:-dz/len,nz:dx/len,len,distance})
      distance+=len
    }
    // Both adjoining segments use identical edge vertices at a bend.
    const joints=points.map(([x,z,y],i)=>{
      const prev=segments[i-1]||segments[0], next=segments[i]||prev
      const dot=prev.nx*next.nx+prev.nz*next.nz
      const bend=prev.nx*next.nz-prev.nz*next.nx
      const shelf=turns.some(t=>t.start_u<=next.distance && next.distance<=t.end_u)
      const normalScale=1/Math.max(.56,1+dot)
      return [-1,1].map(side=>{
        const radius=width/2+(shelf && bend*side<0 ? 1 : 0)
        const scale=side*radius*normalScale
        return [x+(prev.nx+next.nx)*scale,y+.025,z+(prev.nz+next.nz)*scale]
      })
    })
    // Fray the last course into the ground. Keep both shoulders within
    // the surveyed width and stop at a drop, stair or water crossing.
    if(!works&&segments.length){
      const [l,r]=joints.at(-1),{nx,nz}=segments.at(-1)
      const toe=[]
      for(let j=0;j<=8;j++){
        const p=lerp(l,r,j/8)
        const d=.32+.53*Math.sin(Math.PI*j/8)**2+.12*Math.cos(p[0]*2+p[2])
        const x=p[0]+nz*d,z=p[2]-nx*d,y=ground(x,z)
        if(!Number.isFinite(y)||Math.abs(p[1]-y)>.34){toe.length=0;break}
        toe.push([x,y-.035,z])
      }
      for(let j=1;j<toe.length;j++){
        const a=lerp(l,r,(j-1)/8),b=lerp(l,r,j/8)
        quad(a,b,toe[j],toe[j-1],colors[[3,2,1,0,0,1,2,3][j-1]])
      }
    }
    for(let i=0;i<segments.length;i++){
      const {len}=segments[i], spec=sections?.[i]
      const steps=spec?.method==='Stone steps'
      const count=steps ? Number(spec.detail.match(/(\d+) equal rises/)[1]) : Math.ceil(len/1.24)
      const [left,right]=joints[i], [endL,endR]=joints[i+1]
      if(i===gate) marker(left,right,endL,endR)
      const edge=(side,t)=>side?lerp(right,endR,t):lerp(left,endL,t)
      for(let k=0;k<count;k++){
        const t=k/count, f=(k+1)/count
        const a=edge(0,t), b=edge(1,t), c=edge(1,f), h=edge(0,f)
        if(steps){
          quad(a,b,[b[0],c[1],b[2]],[a[0],h[1],a[2]],colors[3])
          a[1]=h[1]; b[1]=c[1]
        }
        const shade=colors[(i*11+k*7+Math.floor(k/3))%3]
        const inset=works ? .055 : .088
        if(!works){
          // Continuous worn tracks. Match the next section at every joint.
          const row=(u,v,q)=>{
            const jitter=Math.sin(q*1.7)*.033+Math.sin(q*.53)*.029
            return [0,.12+jitter,.28+jitter,.42+jitter,.61+jitter,.74+jitter,.89+jitter,1].map(w=>lerp(u,v,w))
          }
          const front=row(a,b,segments[i].distance+t*len),back=row(h,c,segments[i].distance+f*len)
          for(let j=0;j<7;j++){
            const tone=[3,2,1,0,1,2,3][j]
            quad(front[j],front[j+1],back[j+1],back[j],colors[tone])
          }
          for(const [u,v] of [[a,h],[c,b]])quad(u,v,lift(v,-.28),lift(u,-.28),colors[3])
          continue
        }
        const l=lerp(a,b,inset),r=lerp(b,a,inset),L=lerp(h,c,inset),R=lerp(c,h,inset)
        quad(a,l,L,h,colors[(i+k)%4===0?4:2])
        quad(r,b,c,R,colors[(i+k)%5===0?4:2])
        if(steps){
          const seam=.39+.22*Math.sin(7*i+k*3)
          const m=lerp(l,r,seam), M=lerp(L,R,seam)
          quad(l,m,M,L,shade)
          quad(m,r,R,M,colors[(i+k+1)%3])
        }else if(works && (i+k)%3===0){
          const split=.37+.18*Math.sin(3*i+k)
          const m=lerp(l,r,split), M=lerp(L,R,split+.08)
          quad(l,m,M,L,shade)
          quad(m,r,R,M,colors[(i+k+1)%3])
        }else quad(l,r,R,L,shade)
        for(const [u,v] of [[a,h],[c,b]]){
          quad(u,v,lift(v,-.28),lift(u,-.28),colors[3])
        }
      }
      // Retaining courses follow cuts. Open bays carry the high edges.
      const bays=Number(spec?.detail.match(/(\d+) equal open bays/)?.[1]||2)
      const bridge=spec?.detail.includes('open bays')
      for(const side of [0,1]){
        skirt(edge,side,len,bridge)
        const sample=t=>{
          const pt=edge(side,t), opposite=edge(1-side,t)
          const foot=lerp(pt,opposite,-.11/width)
          const y=ground(foot[0],foot[2])??pt[1]
          return {pt,foot,bottom:[foot[0],y-.24,foot[2]],delta:pt[1]-y}
        }
        let a=sample(0)
        for(let j=1;j<=bays;j++){
          const b=sample(j/bays)
          const high=Math.max(a.delta,b.delta)
          if(bridge && high>.45){
            beam(lift(a.pt,-.19),lift(b.pt,-.19),.155,0x644633)
            for(const point of j===1?[a,b]:[b]){
              if(point.delta>.18) beam(point.bottom,point.foot,.125,0x684b36)
            }
            if(high>1.15){
              const lower=a.delta>b.delta?a:b, upper=lower===a?b:a
              beam(lower.bottom,lift(upper.foot,-.21),.085,0x8b6846)
            }
          }
          if(works && high>1.05 && !(i===segments.length-1 && j===bays)){
            const rail=q=>lift(q.foot,.98)
            for(const q of j===1?[a,b]:[b]) beam(lift(q.foot,-.14),rail(q),.073,0x624430)
            beam(rail(a),rail(b),.065,0x927253)
          }
          a=b
        }
      }
    }
  }
  for(const climb of climbs)buildMountainArt(kit,climb)
  for(const p of construction.paths??[])if(p.points_XZY)path(p.points_XZY,p.width)
  for(const g of ground_shortcuts) path(g.ordinary_XZY,g.ordinary_width_u)
}



