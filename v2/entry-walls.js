// Each side faces local +Z. Keep the openings and the column pivots independent for cutaways.
export function entryWalls(root,T,p) {
  const id=p.index, pi=Math.PI, sides=[-1,1]
  let seed=72941+id*113
  const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const material=(color,k=1,metalness=0,emissive=0)=>new T.MeshStandardMaterial({
    color:new T.Color(color).multiplyScalar(k),metalness,roughness:metalness?.48:.91,emissive
  })
  const stones=[.65,.82,.94,1,1.14,1.28].map(k=>material(p.stone,k))
  const pick=()=>stones[Math.floor(random()*stones.length)]
  const trim=material(p.trim), edge=material(p.trim,.69), dark=material(p.dark)
  const cap=material(p.dark,.44), metal=material(p.metal,1,.48), bright=material(p.metal,1.56,.33)
  const gem=material(p.glow,.68,.12,p.glow), wood=material(id===2?0x695138:0x704833)
  const cube=new T.BoxGeometry(), crystal=new T.OctahedronGeometry()
  const circles=new Map()
  let group
  function section(name,x,z,angle=0) {
    group=new T.Group()
    group.name=name
    group.position.set(x,0,z)
    group.rotation.y=angle
    root.add(group)
  }
  function put(geometry,m,x,y,z,w=1,h=1,d=1) {
    const mesh=new T.Mesh(geometry,m)
    mesh.position.set(x,y,z)
    mesh.scale.set(w,h,d)
    group.add(mesh)
    return mesh
  }
  const box=(m,...args)=>put(cube,m,...args)
  const jewel=(m,...args)=>put(crystal,m,...args)
  function ring(m,x,y,z,r,t,n=18) {
    const key=[r,t,n].join()
    if(!circles.has(key)) circles.set(key,new T.TorusGeometry(r,t,4,n))
    return put(circles.get(key),m,x,y,z)
  }
  function rod(m,x,y,z,X,Y,thick,d=thick) {
    box(m,(x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y)+.025,thick,d).rotation.z=Math.atan2(Y-y,X-x)
  }
  // Convex outlines, counter-clockwise from inside the room. The bevel catches grazing light.
  function relief(m,outline,rear,front,bevel=0) {
    const n=outline.length, data=[]
    const back=outline.map(([x,y])=>[x,y,rear])
    const rim=outline.map(([x,y])=>[x,y,front-bevel])
    const cx=outline.reduce((a,v)=>a+v[0],0)/n, cy=outline.reduce((a,v)=>a+v[1],0)/n
    const face=bevel?outline.map(([x,y])=>[x+Math.sign(cx-x)*bevel,y+Math.sign(cy-y)*bevel,front]):rim
    function quad(a,b,c,d){data.push(...a,...b,...c,...a,...c,...d)}
    for(let i=0;i<n;i++) {
      const j=(i+1)%n
      quad(back[i],back[j],rim[j],rim[i])
      if(bevel) quad(rim[i],rim[j],face[j],face[i])
      if(i&&j) {
        data.push(...face[0],...face[i],...face[j])
        // The wall core hides the rear faces of the inset stones.
        if(rear!==-.35) data.push(...back[0],...back[j],...back[i])
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(data,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(data.length/3*2),2))
    geo.computeVertexNormals()
    return put(geo,m,0,0,0)
  }
  function block(m,x,y,w,h,front,rear=-.35) {
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,c=Math.min(.23,w*.2,h*.24)*(.54+.46*random())
    relief(m,[[l+c,b],[r-c*.7,b],[r,b+c],[r,t-c*.7],[r-c,t],[l+c*.7,t],[l,t-c],[l,b+c*.6]],rear,front,c*.42)
  }
  function vault(x,y,rx,ry,w,n,m,rear,front,key=false) {
    const point=(i,v)=>[x+(rx+v)*Math.cos(i*pi/n),y+(ry+v)*Math.sin(i*pi/n)]
    for(let i=0;i<n;i++) {
      const k=key&&i===(n-1)/2, a=i+.01,b=i+.99,h=k?w+.31:w
      relief(k?trim:m||pick(),[point(a,0),point(a,h),point(b,h),point(b,0)],rear,front+(k?.22:random()*.028))
    }
  }
  function gate(a,b) {
    const x=(a+b)/2,r=(b-a)/2,y=5.4,rise=[4.8,3.35,4.2,3.6,2.9,4.55,4.95,4,3.85][id]
    const point=i=>[x+r*Math.cos(i*pi/21),y+rise*Math.sin(i*pi/21)]
    for(let i=0;i<21;i++){
      const l=point(i+1),u=point(i)
      relief(dark,[l,u,[u[0],12],[l[0],12]],-3,.02)
      relief(i%3?stones[1]:stones[2],[l,u,[u[0],11.84],[l[0],11.84]],-.07,.14)
    }
    vault(x,y,r,rise,1.88,23,stones[0],-.18,.45)
    vault(x,y,r,rise,1.03,21,edge,-.25,1.02,true)
    vault(x,y,r+1.04,rise+1.04,.16,21,bright,.41,.87)
    vault(x,y,r+1.23,rise+1.23,.49,23,null,.38,.69)
    vault(x,y,r+.08,rise+.08,.12,21,metal,1.01,1.09)
    for(const sign of sides) {
      const at=dx=>x+sign*(r+dx)
      for(let i=0;i<6;i++) block(i%2?edge:trim,at(.63),.45+i*.9,1.24,.88,.97)
      for(const [h,w,v] of [[.42,2.13,.84],[1,1.86,.31],[5.13,2.02,.54]]) block(trim,at(w/2+.01),h,w,v,1.39)
      box(metal,at(1.46),3,.62,.31,3.93,.62)
      for(let i=0;i<3;i++) jewel(i===1?gem:metal,at(.63),2.14+i*.91,1,.23,.4,.14)
      for(let i=0;i<5;i++) box(stones[i%3],at(.48),.54+i*1.08,-1.64,.95,1.06,2.7)
    }
    const keyY=y+rise+.71
    jewel(metal,x,keyY,1.32,.68,.96,.21)
    jewel(gem,x,keyY,1.52,.33,.59,.16)
    for(const s of sides)for(let i=1;i<=3;i++) {
      const angle=pi/2+s*i*pi/10.5
      jewel(i===2?bright:metal,x+(r+.56)*Math.cos(angle),y+(rise+.56)*Math.sin(angle),1.06,.16,.29,.095).rotation.z=angle-pi/2
    }
  }
  function bay(x) {
    const y=5.55
    const back=[[x-2.11,1.46],[x+2.11,1.46]]
    for(let i=0;i<=12;i++)back.push([x+2.11*Math.cos(i*pi/12),y+2.48*Math.sin(i*pi/12)])
    relief(cap,back,.18,.42)
    vault(x,y,2.09,2.46,.56,13,null,.2,.85,true)
    vault(x,y,1.91,2.28,.16,13,metal,.35,.62)
    for(const s of sides) {
      for(let i=0;i<4;i++) block(i===3?edge:pick(),x+s*2.37,2.03+i, .56,.97,.84)
      box(metal,x+s*1.99,3.55,.5,.16,4,.27)
      for(let i=0;i<3;i++) box(stones[0],x+s*(.71+i*.43),4.38-i*.12,.45,.11,5.64-i*.3,.12)
    }
    block(edge,x,1.52,5.72,.45,1.05)
    block(trim,x,1.84,3.64,.23,1.15)
    emblem(x,y-.5)
  }
  function emblem(x,y) {
    const z=.88
    if(id===0) {
      ring(metal,x,y,z,1.55,.082)
      ring(bright,x,y,z+.06,1.18,.045).scale.x=.56
      const orbit=ring(bright,x,y,z+.09,1.82,.057)
      orbit.scale.y=.31
      orbit.rotation.z=.48
      for(let i=0;i<8;i++) {
        const a=i*pi/4
        jewel(i%2?metal:gem,x+1.55*Math.sin(a),y+1.55*Math.cos(a),1,.13,i%2?.16:.29,.1).rotation.z=-a
      }
      jewel(trim,x,y,1.02,.52,1.11,.31)
      jewel(gem,x,y,1.25,.26,.78,.21)
      rod(metal,x,2.09,z,x,3.49,.1)
      jewel(bright,x,2.5,z,.36,.56,.2)
    } else if(id===1||id===3) {
      const forge=id===1,n=forge?12:8
      ring(forge?metal:wood,x,y,z,1.38,.21,n*2)
      ring(forge?bright:metal,x,y,1.08,1.3,.058,n*2)
      for(let i=0;i<n;i++) {
        const a=i*2*pi/n,s=Math.sin(a),c=Math.cos(a)
        box(forge?metal:wood,x+s*1.63,y+c*1.63,z,forge?.27:.64,.45,.39).rotation.z=-a
        if(!forge||i%2===0) rod(forge?bright:wood,x,y,z,x+s*1.38,y+c*1.38,.17)
        jewel(bright,x+s*1.47,y+c*1.47,1.1,.1,.1,.08)
      }
      ring(metal,x,y,1.12,.46,.15,8)
      jewel(gem,x,y,1.14,.34,.34,.31)
      for(const s of sides)box(forge?metal:wood,x+s*1.12,2.76,.68,.24,1.64,.32)
    } else if(id===2) {
      for(const s of sides) {
        const path=[[0,2.12],[s*.48,3.18],[-s*.24,4.57],[s*.34,5.67],[s*1.31,6.26],[s*1.52,6.87]]
        path.slice(1).forEach(([u,v],i)=>rod(wood,x+path[i][0],path[i][1],z+i*.025,x+u,v,.43-i*.068))
        for(let i=0;i<3;i++){
          const u=x+s*(.72+i*.37),v=5.55+i*.28
          jewel(i===1?gem:metal,u,v,1.14,.23,.54,.14).rotation.z=s*.67
          rod(wood,x,2.64,z,u,2.03+i*.12,.22)
        }
      }
      jewel(gem,x,6.35,1,.27,.75,.24)
    } else if(id===4||id===6) {
      const court=id===6
      box(bright,x,7.11,z,3.66,.13,.17)
      for(let i=-4;i<=4;i++) {
        const h=4.7-Math.abs(i)*.23
        box(Math.abs(i)===4?metal:stones[i%2?1:3],x+i*.34,7.08-h/2,z+.08*Math.cos(i*2),.345,h,.15)
      }
      for(const s of sides) {
        rod(bright,x,4.08,1.07,x+s*1.08,5.44,.16)
        rod(metal,x+s*1.08,5.44,1.07,x+s*.94,6.17,.17)
        if(court) jewel(gem,x+s*.95,6.32,1.1,.14,.34,.13)
      }
      if(court)ring(bright,x,5.21,1.12,1.26,.05,16)
      jewel(court?gem:bright,x,5.52,1.15,.38,1.04,.22)
    } else {
      for(let i=-2;i<=2;i++) {
        const h=4.83-Math.abs(i)*1.09+random()*.58
        const slant=i*.14
        jewel(i%2?edge:trim,x+i*.56,2.13+h/2,z,.56,h/2,.42).rotation.z=-slant
        jewel(i===0?gem:metal,x+i*.56,2.13+h/2,1.23,.14,h*.29,.09).rotation.z=-slant
      }
      if(id===8) for(let i=-3;i<=3;i++)box(metal,x+i*.51,3.04,1.38,.16,2.18,.21)
    }
  }
  function pier(x) {
    for(let i=0;i<9;i++) block(i%3?stones[1]:pick(),x,1.97+i,1.47,.99,1.1)
    for(const [y,w,h] of [[.46,2.39,.92],[1.11,2.07,.37],[1.47,1.82,.38],[9.48,1.8,.52],[10,2.16,.54],[10.62,2.61,.69]]) {
      block(y===10?trim:edge,x,y,w,h,w*.69)
    }
    for(const s of sides)box(id===3?wood:metal,x+s*.47,5.42,1.13,.16,7.58,.18)
    for(const y of [1.8,8.97])box(metal,x,y,1.05,1.67,.2,.53)
    jewel(metal,x,6,1.18,.65,1.24,.25)
    jewel(bright,x,6,1.38,.36,.83,.14)
    if(id===2||id===5||id===8) {
      for(let i=-2;i<=2;i++) {
        const h=.67+random()*2.6
        const mesh=put(new T.CylinderGeometry(.21,.016,h,5),id===2?wood:edge,x+i*.41,10.34-h/2,1.58)
        mesh.rotation.z=(random()-.5)*.32
      }
    }
  }
  const boulder=new T.DodecahedronGeometry(1,0)
  const pine=material(0x476237),moss=material(0x78944c),ember=material(0xe96b29,.68,.09,0xb72a0e)
  const ice=material(0xbce9ff),slate=material(0x2b2630)
  const tube=(m,x,y,z,h,lo,hi=lo,n=10)=>put(new T.CylinderGeometry(hi,lo,h,n),m,x,y,z)
  function bluff(a,b) {
    a+=1.42; b-=1.42
    const frost=id===5,green=id===2
    const n=Math.ceil((b-a)/3.75), w=(b-a)/n
    for(let i=0;i<n;i++){
      const x=a+w*(i+.5),h=9+random()*6
      if(green) {
        for(let j=0;j<5;j++) {
          const y=(j+.34)*h/4.3
          const rock=put(boulder,j===4&&random()>.3?pine:pick(),x,y,-.27,w*.72,1.99+random(),1.6+random()*.67)
          rock.rotation.z=random()*.52-.26
        }
        // Split roots follow the exposed face down to the floor.
        for(const s of sides){
          let u=x+s*.35,v=h+.45
          for(let j=0;j<6;j++){
            const X=x+s*(.67+random()*.9),Y=(5-j)*h/6
            rod(wood,u,v,1.59,X,Y,.72-j*.094)
            if(j<4) {
              rod(wood,X,Y,1.64,X-s*.86,Y-1.6,.18)
              for(let k=0;k<3;k++)put(boulder,k%2?moss:pine,X-s*k*.37,Y-k*.39,1.82,.54,.36,.36)
            }
            u=X;v=Y
          }
        }
      } else {
        const spike=frost?ice:slate
        tube(frost?pick():dark,x,h*.46,-.32,h*.92,w*.7,w*.52,6)
        tube(frost?edge:stones[0],x,h+.49,-.32,h*.27,w*.59,.015,6).rotation.z=(random()-.5)*.65
        for(let j=-1;j<=1;j++){
          const X=x+j*w*.31,H=h*(.39+.34*random())
          const shard=tube(j===0?spike:pick(),X,H*.5,.93,H,w*.28,.014,5)
          shard.rotation.z=-j*.125
          if(frost) {
            const len=1.87+random()*5.66
            tube(j===0?trim:ice,X,10.88-len*.5,1.18,len,.01,.47,5)
          } else {
            let u=X,v=.14
            for(let k=1;k<5;k++){
              const next=X+(random()-.5)*.86
              rod(k===1?gem:ember,u,v,1.83,next,k*H*.22,.12)
              u=next;v=k*H*.22
            }
          }
        }
      }
    }
  }
  function furnace(a,b) {
    const n=Math.max(1,Math.floor((b-a)/5.3)), w=(b-a)/n
    for(let i=0;i<n;i++){
      const x=a+(i+.5)*w,h=13.6+random()*6.3
      tube(stones[1],x,h*.5,-.49,h,2.55,1.37,12)
      for(let k=0;k<6;k++){
        const y=1+k*(h-1.39)/5,r=2.71-y/h*1.1
        tube(k%2?metal:dark,x,y,-.49,.47,r,r,12)
        tube(bright,x,y+.23,-.49,.08,r+.02,r+.02,12)
      }
      tube(cap,x,h+.05,-.49,.17,1.33)
      for(let j=-2;j<=2;j++) {
        const X=x+j*.47
        box(cap,X,4.18,1.84,.41,4.49,.21)
        box(j%2?ember:gem,X,4.18,1.96,.19,3.8-.42*Math.abs(j),.1)
      }
      for(const y of [1.85,6.46])box(metal,x,y,1.79,3.11,.36,.58)
      for(const s of sides) {
        tube(metal,x+s*2.25,5.43,.75,10.86,.39)
        for(let j=0;j<4;j++)tube(bright,x+s*2.25,1.54+j*2.92,.75,.3,.51)
      }
    }
  }
  function timber(a,b) {
    const n=Math.max(1,Math.round((b-a)/8)),w=(b-a)/n
    for(let i=0;i<n;i++){
      const l=a+i*w,r=l+w,x=l+w/2
      for(let j=0;j<10;j++)box(j%3?wood:metal,l+(j+.5)*w/10,5.22,.04,w/10-.054,10.46,.41)
      for(const y of [1.14,8.94,11.74])box(wood,x,y,.5,w,.82,1.42)
      for(const s of sides){
        const X=x+s*(w*.5-.55)
        box(wood,X,6.35,.75,.73,12.7,1.17)
        for(const y of [1.23,8.8,11.97])box(dark,X,y,.81,.92,.37,1.34)
        rod(wood,X,11.82,1,x,14.59,.67,.91)
        rod(wood,X,1.36,.77,x-s*(w*.5-.38),8.82,.69,.72)
      }
      if(i%2===0){
        ring(wood,x,5.2,1.58,2.84,.26,16)
        ring(bright,x,5.2,1.8,2.67,.075,16)
        for(let k=0;k<12;k++){
          const t=k*pi/6,s=Math.sin(t),c=Math.cos(t)
          rod(wood,x,5.2,1.58,x+2.81*s,5.2+2.81*c,.23)
          box(metal,x+3*s,5.2+3*c,1.58,.75,.23,.83).rotation.z=-t
        }
        jewel(trim,x,5.2,1.78,.64,.64,.44)
      }
    }
  }
  function choir(a,b) {
    const n=Math.max(1,Math.round((b-a)/5.67)),w=(b-a)/n
    for(let i=0;i<n;i++){
      const x=a+w*(i+.5),h=11.6+4*Math.sin((i+.5)*pi/n)
      const lancet=(m,r,y,z)=>relief(m,[[x-r,1.13],[x+r,1.13],[x+r,y-4],[x,y],[x-r,y-4]],-.99,z)
      lancet(edge,w*.498,h,.42)
      lancet(cap,w*.39,h-1,.56)
      for(const s of sides){
        const X=x+s*w*.415
        tube(trim,X,h*.45,.71,h*.9,.37,.23,6)
        tube(metal,X,h*.9+1,.71,2.15,.4,.01,6)
        rod(bright,x+s*w*.36,h-5.1,.76,x,h-1.07,.16)
        for(let j=1;j<=3;j++) {
          const t=x+s*w*j*.091
          tube(j===2?metal:edge,t,(h-2-j)*.5,.72,h-2-j,.148)
          tube(gem,t,h-2-j,.72,.21,.158)
        }
      }
      ring(bright,x,h-4.15,1.1,1.09,.1,12)
      jewel(gem,x,h-4.15,1.1,.34,.97,.16)
    }
  }
  function keep(a,b){
    const n=Math.ceil((b-a)/11.9),w=(b-a)/n
    for(let i=0;i<n;i++) {
      const x=a+w*(i+.5)
      for(let j=0;j<11;j++)tube(j%2?stones[1]:pick(),x,.71+1.39*j,-.79,1.37,2.76-j*.048,2.73-j*.048,8)
      tube(edge,x,15.31,-.79,.74,2.44,2.89,8)
      for(let j=0;j<8;j++){
        const t=j*pi/4
        box(stones[1],x+2.18*Math.sin(t),16.21,-.79+2.18*Math.cos(t),1.01,1.26,1.09).rotation.y=t
      }
      for(let j=0;j<3;j++)box(cap,x,3.84+j*4.14,1.95-j*.14,.39,2.11,.2)
    }
  }
  function portal(a,b) {
    if(id===0){
      gate(a,b)
      const x=(a+b)/2,y=14.7
      const disk=tube(cap,x,y,-.48,2.41,4.88,4.88,32)
      disk.rotation.x=pi/2
      for(const r of [3.26,4.19,4.58])ring(r===4.19?bright:edge,x,y,1.23,r,r===4.19?.12:.23,40)
      for(let i=0;i<16;i++){
        const t=i*pi/8,s=Math.sin(t),c=Math.cos(t)
        rod(metal,x+s*.64,y+c*.64,1.14,x+s*4.24,y+c*4.24,i%2?.084:.19)
        jewel(i%2?bright:gem,x+s*3.76,y+c*3.76,1.39,.17,.4,.18).rotation.z=-t
        if(!(i%2))jewel(gem,x+s*1.65,y+c*1.65,1.39,.18,i%4?.71:1.29,.18).rotation.z=-t
      }
      jewel(gem,x,y,1.62,.74,.74,.51)
      return
    }
    const x=(a+b)/2,w=b-a
    if(id===6) {
      for(const s of sides){
        const X=x+s*w*.5
        relief(stones[1],s>0?[[x,14],[X,5.6],[X,16],[x,17]]:[[X,5.6],[x,14],[x,17],[X,16]],-3,.41)
        rod(trim,X,5.65,.67,x,14,.71)
        rod(bright,X,6.63,1,x,15,.23)
      }
      jewel(gem,x,15.31,1,.45,1.26,.31)
    } else if([2,5,8].includes(id)) {
      box(dark,x,10,-1.51,w,3.1,2.95)
      for(let i=0;i<9;i++){
        const X=a+w*(i+.5)/9,H=9.94+1.32*Math.sin(i*pi/8)
        put(boulder,pick(),X,H,-.42,w*.147,2.85+random()*1.27,2.13).rotation.z=random()*.6
        if(id===2){
          put(boulder,pine,X,H+2.16,.38,w*.135,1.72,1.71)
          for(let k=0;k<3;k++){
            const u=X+random()-.5
            rod(k===0?wood:moss,u,H+1.95,1.46,u-.43,H-1.5-random()*2.19,.14)
          }
        } else if(id===5)tube(ice,X,H-1.35,1,3.1+random()*3,.02,.73,5)
        else tube(slate,X,H+2.1,1,3.91+random()*4.1,1.27,.01,5).rotation.z=(4-i)*.17
      }
    } else {
      box(stones[0],x,10,-1.5,w,4,3)
      for(const y of [8.26,11.57])box(id===3?wood:metal,x,y,.18,w+.94,.87,1.81)
      for(let i=0;i<9;i++) {
        const X=a+(i+.5)*w/9
        if(id===4)tube(metal,X,7.81,.63,1.81,.01,.34,4)
        else box(id===1?ember:wood,X,9.97,.37,.31,2.81,.72)
      }
      for(const s of sides)rod(id===3?wood:metal,x+s*w*.5,5.7,1,x+s*(w*.5-3.64),8.4,.71)
    }
  }

  function span(a,b,doorLeft,doorRight) {
    const w=b-a
    box(dark,(a+b)/2,6,-1.55,w,12,2.9)
    if(id===2||id===5||id===8)return bluff(a,b)
    if(id===3)return timber(a,b)
    if(id===6)return choir(a,b)
    if(id===1)return furnace(a,b)
    for(let row=0;row<9;row++) {
      let l=a
      while(l<b) {
        let r=l+1.95+random()*1.34
        if(r>b-1.26)r=b
        block(pick(),(l+r)/2,1.82+row*1.04,r-l-.037,1.014,.13+random()*.14)
        l=r
      }
    }
    for(const [y,h,d] of [[.47,.96,.76],[1.11,.31,.62],[10.24,.26,.53],[10.77,.73,.72],[11.53,.73,.98]]) {
      const n=Math.ceil(w/3.48)
      for(let i=0;i<n;i++) block(y<1?stones[0]:y===10.77?pick():edge,a+w*(i+.5)/n,y,w/n-.032,h,d)
    }
    for(let x=a+.58;x<b-.3;x+=1.05)box(stones[1],x,9.92,.32,.47,.42,.43)
    if(id===4)return keep(a,b)
    const l=a+(doorLeft?2.25:1.29), r=b-(doorRight?2.25:1.29)
    if(!doorLeft) pier(l)
    if(!doorRight) pier(r)
    const n=Math.max(1,Math.round((r-l)/10.65))
    for(let i=0;i<n;i++) {
      if(i) pier(l+(r-l)*i/n)
      if((r-l)/n>7.57) bay(l+(r-l)*(i+.5)/n)
    }
  }
  function wall(name,x,z,angle,r,a,b) {
    section(name,x,z,angle)
    if(a===undefined) span(-r,r,false,false)
    else {
      span(-r,a,false,true)
      span(b,r,true,false)
      portal(a,b)
    }
    if(id!==0&&id!==4)return
    box(cap,0,12,-1.02,r*2,.38,4.03)
    const n=Math.ceil(2*r/2.72)
    for(let i=0;i<n;i++) {
      const x=-r+(i+.5)*2*r/n
      block(random()<.26?cap:dark,x,12.32,2*r/n-.031,.48+random()*.26,1.1,-3.12)
      if(id===4&&i%2===0)block(stones[0],x,12.97,1.53,1.19,.83,-2.75)
    }
  }
  function pillar(x,z) {
    section('pillar',x,z)
    const n=[8,10,7,8,4,6,12,8,6][id], h=[7.1,6.42,6.59,6.25,7.8,7.15,8.14,7,6.8][id]
    const drum=(m,y,height,lo,hi=lo)=>{
      const mesh=put(new T.CylinderGeometry(hi,lo,height,n),m,0,y,0)
      mesh.rotation.y=pi/n
    }
    if(id===1) {
      drum(dark,4.5,9,1.39,.88)
      for(let i=0;i<6;i++)drum(i===5?bright:metal,.56+i*1.63,.32,1.48-i*.095)
      for(let i=0;i<8;i++){
        const t=i*pi/4
        const fin=box(ember,1.16*Math.sin(t),4.38,1.16*Math.cos(t),.12,5.36,.09)
        fin.rotation.set(-.055,t,0,'YXZ')
      }
      drum(cap,9.08,.21,.87)
      return
    }
    if(id===2) {
      for(let i=0;i<6;i++){
        const t=i*pi/3
        const trunk=tube(wood,Math.sin(t)*.56,3.79,Math.cos(t)*.56,7.58,.51,.22,6)
        trunk.rotation.set(-.078,t,.055,'YXZ')
        put(boulder,i%2?pine:moss,Math.sin(t)*.52,7.49+random(),Math.cos(t)*.52,.85,1.27,.85)
        put(boulder,pick(),Math.sin(t)*.71,.49,Math.cos(t)*.71,.71,.92,.71)
      }
      return
    }
    if(id===5||id===8){
      const frost=id===5
      for(let i=-1;i<=1;i++){
        const H=i===0?9.54:5.15+random()*1.57
        const m=frost?i?edge:ice:i?stones[0]:slate
        tube(m,i*.62,H*.5,0,H,i?.73:1.11,.02,5).rotation.z=-i*.18
        jewel(i?metal:gem,i*.61,H*.31,.66,.12,H*.18,.09).rotation.z=-i*.18
      }
      return
    }
    if(id===3){
      for(const s of sides)for(const d of sides)box(wood,.49*s,4.11,.49*d,.74,8.22,.74)
      for(const y of [.36,1.11,5.97,7.87])box(metal,0,y,0,2.04,.38,2.04)
      for(const s of sides)rod(wood,s*.85,7.88,.93,-s*.85,5.91,.33)
      return
    }
    if(id===6){
      for(let i=0;i<6;i++){
        const t=i*pi/3,X=.74*Math.sin(t),Z=.74*Math.cos(t),h=i%2?7.7:9.15
        tube(i%2?trim:edge,X,h*.5,Z,h,.39,.22,6)
        tube(metal,X,h+.63,Z,1.29,.31,.01,6)
      }
      drum(dark,.44,.88,1.48,1.16)
      for(let y of [1.21,6.77,7.43])drum(bright,y,.21,1.21)
      jewel(gem,0,8.91,0,.67,1.64,.67)
      return
    }
    drum(stones[0],.24,.48,1.5,1.44)
    drum(trim,.6,.24,1.43,1.36)
    drum(edge,.91,.4,1.35,1.06)
    drum(metal,1.2,.19,1.11)
    drum(trim,1.39,.21,1.04,.96)
    const step=(h-1.48)/6
    for(let i=0;i<6;i++){
      const r=.98-i*.023,y=1.48+i*step
      drum(id===3?wood:pick(),y+step/2,step,r,r-.023)
      drum(i===0||i===5?metal:stones[0],y+.034,.07,r+.016)
    }
    for(let i=0;i<n;i++) {
      const a=i*2*pi/n,s=Math.sin(a),c=Math.cos(a),r=.92*Math.cos(pi/n)
      const rib=box(i%2?edge:metal,r*s,(h+1.5)/2,r*c,id===4?.34:.14,h-1.5,.15)
      rib.rotation.set(-.023,a,0,'YXZ')
      if(i%2===0) jewel(bright,s*(r+.12),h-.83,c*(r+.12),.16,.41,.16)
    }
    drum(metal,h+.09,.18,.98)
    drum(edge,h+.38,.41,.98,1.26)
    drum(trim,h+.68,.21,1.34)
    drum(metal,h+.86,.16,1.39)
    drum(cap,h+1.01,.17,1.32,1.16)
    if(id===0) {
      ring(bright,0,h+1.77,0,.84,.07).rotation.y=x>0?-.53:.53
      ring(metal,0,h+1.77,0,1.07,.064).rotation.x=1.11
      jewel(gem,0,h+1.76,0,.35,.77,.35)
    } else if(id===1||id===3||id===4) {
      drum(id===3?wood:edge,h+1.23,.35,1.03,.93)
      for(let i=0;i<n;i++){
        const a=i*2*pi/n
        box(id===4?stones[1]:metal,Math.sin(a)*1.07,h+1.26,Math.cos(a)*1.07,id===4?.87:.39,id===4?.89:.67,.44).rotation.y=a
      }
      drum(id===4?cap:gem,h+1.44,.12,.65)
    } else {
      for(let i=0;i<n;i++){
        const a=i*2*pi/n
        const spike=jewel(id===2?wood:i%2?edge:metal,Math.sin(a)*.98,h+1.19,Math.cos(a)*.98,.26,i%2?.72:1.02,.23)
        spike.rotation.set(.32,a,0,'YXZ')
      }
      jewel(gem,0,h+1.61,0,.44,.82,.44)
    }
  }
  wall('north',0,-27,0,28,-6,p.northMax)
  wall('east',25,0,-pi/2,27,p.eastZ-6,p.eastZ+6)
  wall('south',0,27,pi,28)
  wall('west',-25,0,pi/2,27,p.west?-14:undefined,-2)
  for(const [x,z] of p.pillars) pillar(x,z)
}





