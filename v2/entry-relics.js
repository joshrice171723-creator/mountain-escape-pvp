// Each hall owns a single landmark. All dimensions are relative to the finished floor.
export function entryRelic(root,T,p) {
  const TAU=Math.PI*2, {cos,sin}=Math, sides=[-1,1]
  const builders={1:crucible,2:thorn,3:mill,4:standard,5:icefall,6:bell,8:ashfall}
  if (!builders[p.index]) return
  const mat=(color,metalness=0,roughness=.82,emissiveIntensity=0)=>
    new T.MeshStandardMaterial({color,metalness,roughness,emissive:emissiveIntensity?color:0,emissiveIntensity})
  const stone=mat(p.stone),trim=mat(p.trim,.25,.62),iron=mat(p.metal,.48,.48)
  const shade=mat(p.dark),light=mat(p.glow,.06,.4,1.3),brass=mat(0xd89b4a,.49,.44)
  const wood=mat(0x663a23),cedar=mat(0xa76737),char=mat(0x33252a)
  const cube=new T.BoxGeometry(),facet=new T.OctahedronGeometry(),rock=new T.DodecahedronGeometry(1,0)
  const vec=a=>new T.Vector3(...a)
  function place(g,o,x=0,y=0,z=0){
    o.position.set(x,y,z)
    g.add(o)
    return o
  }
  function group(g,x=0,y=0,z=0,yaw=0){
    const o=place(g,new T.Group(),x,y,z)
    o.rotation.y=yaw
    return o
  }
  const base=group(root)
  base.name='entry-relic-'+p.index
  function radial(n,fn,g=base,offset=0){
    for(let i=0;i<n;i++) fn(group(g,0,0,0,TAU*i/n+offset),i)
  }
  function mesh(g,m,geo,x,y,z,w=1,h=1,d=1){
    const o=place(g,new T.Mesh(geo,m),x,y,z)
    o.scale.set(w,h,d)
    return o
  }
  const box=(g,m,...args)=>mesh(g,m,cube,...args)
  const gem=(g,m,x,y,z,w,h,d=w)=>mesh(g,m,facet,x,y,z,w,h,d)
  const lump=(g,m,...args)=>mesh(g,m,rock,...args)
  const disk=(g,m,x,y,z,r,b,h,n=16)=>mesh(g,m,new T.CylinderGeometry(r,b,h,n),x,y,z)
  function hoop(g,m,x,y,z,r,t,flat=true,n=32){
    const o=mesh(g,m,new T.TorusGeometry(r,t,6,n),x,y,z)
    if(flat)o.rotation.x=-Math.PI/2
    return o
  }
  function rod(g,m,a,b,r,end=r,n=8){
    const start=vec(a),delta=vec(b).sub(start)
    const o=disk(g,m,...start.addScaledVector(delta,.5).toArray(),end,r,delta.length(),n)
    o.quaternion.setFromUnitVectors(vec([0,1,0]),delta.normalize())
    return o
  }
  function chain(g,a,b,size=.14){
    const start=vec(a),delta=vec(b).sub(start)
    const rail=group(g,...a)
    rail.quaternion.setFromUnitVectors(vec([0,1,0]),delta.clone().normalize())
    const n=Math.ceil(delta.length()/(size*2.05))
    const link=new T.TorusGeometry(size,size*.29,5,12)
    for(let i=0;i<=n;i++){
      const o=mesh(rail,iron,link,0,i*delta.length()/n,0,1,1.43,1)
      o.rotation.y=i%2?1.78:.21
    }
  }
  function surface(g,m,vertices,faces){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(vertices.length/3*2),2))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    return mesh(g,m,geo)
  }
  // Transport a cross section along a curved spine, including fluted roots and horns.
  function sweep(g,m,path,n=9,flute=0){
    const vs=[],fs=[],points=path.map(([x,y,z])=>vec([x,y,z]))
    let axis=vec([1,0,0])
    points.forEach((point,i)=>{
      const tangent=points[Math.min(i+1,path.length-1)].clone().sub(points[Math.max(i-1,0)]).normalize()
      if(Math.abs(axis.dot(tangent))>.995) axis=vec([0,1,0])
      const side=tangent.clone().cross(axis).normalize()
      axis=side.clone().cross(tangent)
      for(let j=0;j<n;j++){
        const a=TAU*j/n, r=path[i][3]*(1+flute*cos(5*a+i*.75))
        vs.push(...point.clone().addScaledVector(axis,r*cos(a)).addScaledVector(side,r*sin(a)).toArray())
        const u=i*n+j,v=i*n+(j+1)%n
        if(i)fs.push(u-n,v-n,u,v-n,v,u)
      }
    })
    const k=(points.length-1)*n
    for(let i=1;i<n-1;i++) fs.push(0,i+1,i,k,k+i,k+i+1)
    return surface(g,m,vs,fs)
  }
  function turned(g,m,profile,n=32){
    return mesh(g,m,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),n))
  }
  function shard(g,m,a,b,r){
    const foot=vec(a),tip=vec(b),shoulder=foot.clone().lerp(tip,.71)
    sweep(g,m,[[...a,r*.77],[...shoulder.toArray(),r],[...b,.008]],6)
  }
  function dais(r){
    disk(base,shade,0,.13,0,r*.98,r,.26,24)
    disk(base,trim,0,.3,0,r*.91,r*.98,.09,24)
    disk(base,stone,0,.41,0,r*.9,r*.9,.15,24)
    radial(24,(g,i)=>box(g,i%3?stone:trim,0,.51,r*.82,r*.19,.08,r*.12))
  }
  builders[p.index]()

  function crucible(){
    const fire=mat(0xff5310,.08,.48,1.15),white=mat(0xffce56,0,.35,1.85)
    dais(3.86)
    disk(base,fire,0,.51,0,2.46,2.4,.11,32)
    hoop(base,iron,0,.64,0,2.55,.19)
    for(const s of sides){
      const g=group(base,s*3,0,0)
      disk(g,iron,0,.91,0,.53,.74,1,8)
      disk(g,shade,0,3.6,0,.31,.51,5.4,8)
      for(const y of [1.35,1.68,5.75,6.22,6.65])disk(g,brass,0,y,0,.53,.53,.13,8)
      shard(g,iron,[0,6.4,0],[-s*.62,7.78,0],.48)
      for(const k of sides){
        chain(base,[s*2.94,6.34,k*.12],[s*1.45,4.13,k*1.25])
        hoop(base,brass,s*1.45,4.1,k*1.25,.23,.085,false,12).rotation.y=s*k*.8
      }
    }
    rod(base,iron,[-3.4,6.43,0],[3.4,6.43,0],.21)
    // A bronze-rimmed casting vessel drains through a central fire tap.
    turned(base,iron,[[.36,2.29],[.83,2.49],[1.43,2.9],[1.78,3.62],[2,4.05],[2,4.3],[1.73,4.3],[1.51,3.66],[.44,2.83],[.36,2.29]])
    for(const [r,y] of [[.46,2.36],[1.5,3.1],[1.84,3.98],[2,4.26]])hoop(base,brass,0,y,0,r,.076)
    disk(base,fire,0,4.21,0,1.81,1.76,.1,32)
    radial(16,(g,i)=>{
      rod(g,brass,[0,2.58,.88],[0,4,1.9],.086,.114,6)
      gem(g,light,0,3.64,1.83,.105,.21,.11)
      const h=4.92+1.07*(.5+.5*sin(i*8.3)),z=.68+.62*sin(i*4.73)
      sweep(g,i%3?fire:white,[[0,4.23,z,.4],[.25,4.63,z,.29],[.19,h-.27,z*.84,.15],[-.11,h,z*.73,.01]])
      gem(g,white,.15,h+.28,1.12,.045,.105)
      if(i%2) sweep(g,fire,[[0,.55,.32,.22],[0,1,.72,.13],[.1,1.31,.93,.018]])
    })
    disk(base,white,0,1.48,0,.3,.2,2)
    for(const r of [.6,1.26,2.04])hoop(base,white,0,.57,0,r,.034)
    radial(6,(g,i)=>sweep(g,fire,[[0,2.44,.24,.16],[.04,1.36,.19,.09],[0,.61,.49,.18],[.15,.57,1.8+.5*sin(i),.03]]))
  }

  function thorn(){
    const bark=mat(0x49302b),goldleaf=mat(0xe3ac54),leaf=[mat(0x28524a),mat(0x568256),mat(0x99a74c)]
    const trunk=[[0,0,0,1.54],[0,.45,0,1.24],[-.36,1.39,.18,.95],[.18,2.52,.27,.86],[.42,3.66,-.12,.7],[-.21,4.95,-.15,.57],[-.54,6,.16,.38],[.2,7.45,.5,.19],[1,8.56,.3,.03]]
    sweep(base,bark,trunk,20,.13)
    radial(10,(g,i)=>{
      const r=3.16+.81*sin(i*4.2)
      sweep(g,i%2?wood:bark,[[0,.2,r,.07],[-.34,.33,r*.67,.28],[-.4,.72,1.24,.47],[0,1.46,.59,.46],[.22,2.4,.5,.33],[.48,3.42,.19,.27],[.12,4.45,-.32,.17]],12,.13)
      for(let j=0;j<4;j++){
        const a=2.23*j+i
        lump(g,leaf[(j+i)%3],sin(a)*.58,.3,.48*cos(a)+2.41,.54,.32,.47).rotation.y=a
        gem(g,goldleaf,sin(a)*.72,.61,2.41+.48*cos(a),.08,.17)
      }
    })
    radial(9,(g,i)=>{
      const y=4.63+i*.405,z=3.26-.107*i
      sweep(g,bark,[[0,y-1.67,0,.48],[-.62,y-1,.8,.38],[-.68,y-.32,1.51,.29],[.05,y,2.15,.23],[.22,y-.06,z,.11],[.12,y+.48,z+.41,.015]],11,.11)
      sweep(g,wood,[[-.66,y-.49,1.34,.18],[-1.12,y+.2,1.78,.14],[-1.52,y+.53,2.35,.07],[-1.38,y+1,2.56,.013]])
      for(let j=0;j<6;j++){
        const a=j*2.4+i, x=-.31+.82*sin(a),h=y+.41+.33*sin(3*a)
        lump(g,leaf[(i+j)%3],x,h,z-.78+.61*cos(a),1.02,.56,.82).rotation.set(.1,a,.17*cos(a))
        for(let k=0;k<4;k++)gem(g,k===1?goldleaf:leaf[2],x+.5*cos(k*2),h+.16*sin(k*2),z+.47*cos(a)-.14,.12,.31,.07).rotation.z=a+k
      }
      if(i>5)return
      const h=y-1.14-.29*cos(i*5)
      rod(g,brass,[.17,y,z-.16],[.17,h+.39,z-.16],.025)
      const lamp=group(g,.17,h,z-.16)
      disk(lamp,light,0,0,0,.21,.18,.64,6)
      for(const s of sides){
        disk(lamp,brass,0,.38*s,0,s>0?.07:.31,s>0?.31:.07,.21,6)
        gem(lamp,brass,0,s*.57,0,.09,.19)
      }
      radial(6,l=>rod(l,iron,[0,-.31,.19],[0,.31,.22],.024),lamp)
    },base,-.77)
    // A gold band winds up the heartwood.
    const wrap=[]
    for(let i=0;i<=44;i++){
      const a=i*.36,t=i/44
      wrap.push([t*.38+.94*sin(a),1.22+t*2.82,.07+.92*cos(a),.054])
    }
    sweep(base,brass,wrap,6)
  }

  function mill(){
    const water=mat(0x206977,.31,.25,.17),foam=mat(0x9edfe3,0,.29,.35)
    dais(4.14)
    disk(base,water,0,.54,0,3.57,3.58,.14,48)
    hoop(base,trim,0,.66,0,3.69,.145,true,48)
    for(const s of sides){
      const z=s*1.38
      for(const k of sides){
        const x=k*1.72
        box(base,stone,x,.78,z,.97,.78,.89)
        rod(base,wood,[x,.98,z],[0,3.41,z],.22,.24,6)
        rod(base,cedar,[x,1.17,z+s*.2],[0,3.52,z+s*.2],.075,.096,5)
      }
      box(base,wood,0,1.51,z,3.42,.25,.34)
      box(base,cedar,0,3.58,z,1.86,.26,.55)
      for(const r of [2.49,2.88])hoop(base,wood,0,3.55,s*.78,r,.16,false,32)
      for(const r of [2.36,2.96])hoop(base,brass,0,3.55,s*.91,r,.049,false,32)
    }
    const wheel=group(base,0,3.55,0)
    for(let i=0;i<24;i++){
      const arm=group(wheel)
      arm.rotation.z=i*TAU/24
      box(arm,i%2?cedar:wood,0,2.95,0,.17,.59,1.85).rotation.z=.18
      for(const s of sides){
        box(arm,i%3?cedar:wood,0,2.67,.78*s,.735,.43,.24)
        if(i%2===0){
          box(arm,cedar,0,1.48,.72*s,.19,2.5,.2)
          box(arm,iron,0,2.42,.92*s,.17,.4,.11)
          box(arm,iron,0,.83,.72*s,.29,.13,.28)
        }
        gem(arm,brass,0,2.62,s*.99,.09,.096,.065)
      }
    }
    rod(wheel,wood,[0,0,-1.85],[0,0,1.85],.44,.44,12)
    for(const s of sides){
      rod(wheel,iron,[0,0,s*.54],[0,0,s*1.05],.68,.6,12)
      hoop(wheel,brass,0,0,s*1.78,.44,.082,false)
      gem(wheel,light,0,0,s*1.87,.24,.24,.1)
      for(let i=0;i<12;i++){
        const x=s*(1.12+i*.115),z=.87*sin(i*17)
        lump(base,foam,x,.64,z,.2,.083,.14)
        gem(base,foam,x,.8+.44*(1+sin(i*19)),z,.046,.092)
      }
    }
    for(const r of [1.19,1.62,2.14,2.83])hoop(base,foam,0,.616,0,r,.017,true,48)
  }

  function standard(){
    const red=mat(0x8f1f32),bright=mat(0xe0ac5a,.26),steel=mat(0xbdcbd3,.56,.32)
    dais(3.64)
    disk(base,iron,0,.77,0,1.72,2.25,.62,12)
    disk(base,shade,0,1.15,0,1.13,1.69,.28,12)
    disk(base,wood,0,4.67,0,.13,.24,7.17)
    rod(base,brass,[-2.67,7.64,0],[2.67,7.64,0],.105)
    for(const s of sides){
      gem(base,brass,s*2.73,7.64,0,.4,.19,.19)
      rod(base,iron,[0,8.24,0],[s*2.35,7.64,0],.05)
    }
    gem(base,bright,0,8.49,0,.38,.81,.23)
    gem(base,light,0,8.53,.2,.15,.42,.09)
    // Weave the border and heraldry directly into the same folded, split-tail cloth.
    const fabric=mat(0x76192b)
    for(const m of [red,bright,fabric])m.side=T.DoubleSide
    const vs=[],faces=[[],[],[]],w=48,h=60
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
      const u=i/w*2-1,t=j/h,v=Math.abs(u)
      const y=7.58-t*4.15-Math.pow(t,5)*(.99*Math.abs(sin(u*4.7))+.33*cos(u*7))
      vs.push(2.25*u+.33*t*t,y,.29+.19*sin(10*u+t*2)+t*(.46+.35*sin(u*4+t*6)))
      if(!i||!j)continue
      const pine=t>.19&&t<.7&&v<(t-.18)*.49+((t-.19)%.17)*1.3
      const motif=pine||v<.064&&t>.58&&t<.8||Math.abs(v*1.1+Math.abs(t-.48)*1.7-.73)<.041
      const k=j*(w+1)+i
      faces[v>.925||t<.055||t>.948||motif?1:(v>.82||t>.86?2:0)].push(k-w-2,k-1,k,k-w-2,k,k-w-1)
    }
    ;[red,bright,fabric].forEach((m,i)=>surface(base,m,vs,faces[i]))
    for(let i=-4;i<=4;i++)hoop(base,brass,i*.51,7.59,.1,.22,.045,false,12).rotation.y=1.57
    radial(14,(g,i)=>{
      const sword=group(g,0,.59,1.52+.44*cos(2.4*i))
      sword.rotation.x=.36+.26*sin(i*4)
      sword.rotation.z=.24*sin(i*1.4)
      const h=1.55+.67*(1+sin(i*4.8))
      gem(sword,steel,0,h*.54,0,.21,h*.65,.1)
      box(sword,iron,0,h*.61,0,.053,h*.72,.16)
      for(const s of sides)rod(sword,brass,[0,h,0],[s*.48,h-.12,0],.098,.05,5)
      disk(sword,char,0,h+.31,0,.075,.087,.65,8)
      for(let j=0;j<4;j++)disk(sword,brass,0,h+.14*j+.09,0,.091,.091,.038,8)
      gem(sword,brass,0,h+.69,0,.143,.2)
      if(i%2)return
      const buckler=group(g,0,1.09,2.75)
      buckler.rotation.x=-.25
      rod(buckler,red,[0,0,-.08],[0,0,.08],.68,.68,12)
      hoop(buckler,brass,0,0,.074,.665,.059,false,12)
      lump(buckler,iron,0,0,.12,.29,.29,.17)
      for(const s of sides)box(buckler,bright,.41*s,0,.09,.08,.82,.04).rotation.z=s*.29
    },base,.14)
  }

  function icefall(){
    const bone=mat(0xdfdfcb),ridge=mat(0xafbfc0),ivory=mat(0xfff3d5),voidMat=mat(0x0b1726)
    const ice=[mat(0x407fae,.31,.32),mat(0x7aceda,.2,.24,.19),mat(0xc9efff,.24,.2,.39)]
    disk(base,ice[0],0,.21,0,3.14,3.27,.42,16)
    radial(23,(g,i)=>{
      const r=2.71+.52*sin(i*4.7),h=1.19+(.5-.5*cos(TAU*i/23))*(3.8+1.45*sin(i*7.2))
      shard(g,ice[i%3],[0,.45,r-.68],[.58*cos(i*2),h,r+.45],.38+.16*sin(i*3.4))
      lump(g,ice[(i+1)%3],0,.52,r,.78,.51,.59).rotation.y=i
    })
    lump(base,stone,0,1.43,0,2.37,1.44,2.48)
    // Loft the muzzle along Z. The rear skull flares around a deep, angular eye cavity.
    function jaw(m,rows){
      const vs=[],fs=[],n=12
      rows.forEach(([z,y,w,h],i)=>{
        for(let j=0;j<n;j++){
          const a=j*TAU/n
          vs.push(w*cos(a),y+h*sin(a),z)
          const u=i*n+j,v=i*n+(j+1)%n
          if(i)fs.push(u-n,v-n,u,v-n,v,u)
        }
      })
      const k=(rows.length-1)*n
      for(let j=1;j<n-1;j++)fs.push(0,j+1,j,k,k+j,k+j+1)
      surface(base,m,vs,fs)
    }
    jaw(bone,[[-2,3.79,.7,.84],[-1.1,4.02,1.65,1.61],[.35,4,1.54,1.44],[1.58,3.86,.83,.69],[2.82,3.34,.91,.62],[3.29,3.14,.58,.38]])
    jaw(ridge,[[-.8,2.59,1.48,.64],[.88,2.1,1.12,.39],[2.63,1.66,.84,.29],[3.17,1.79,.53,.21]])
    jaw(voidMat,[[.2,2.69,1.05,.69],[1.65,2.53,.76,.65],[2.92,2.27,.47,.37]])
    for(const s of sides){
      const horn=[[1.1*s,4.78,-.53,.67],[1.74*s,5.4,-.91,.57],[2.36*s,5.75,-1.54,.44],[2.69*s,6.5,-1.72,.29],[2.47*s,7.29,-1.39,.16],[2.12*s,7.78,-1.02,.018]]
      sweep(base,ridge,horn,13,.09)
      for(let i=0;i<4;i++){
        const [x,y,z,r]=horn[i]
        rod(base,i?bone:trim,[x,y,z],vec([x,y,z]).lerp(vec(horn[i+1]),.29).toArray(),r*1.09,r*1.01,12)
      }
      const eye=group(base,1.19*s,4.14,.99,.66*s)
      lump(eye,voidMat,0,0,0,.78,.58,.36).rotation.z=s*.31
      gem(eye,light,0,-.07,.36,.194,.29,.054).rotation.z=-s*.16
      sweep(base,bone,[[.37*s,4.44,1.59,.15],[1.12*s,4.71,1.38,.27],[1.75*s,4.94,.72,.28],[2.29*s,5.46,.1,.035]])
      sweep(base,ridge,[[.64*s,3.75,1.77,.2],[1.36*s,3.59,1.27,.21],[1.86*s,3.8,.36,.32],[2.63*s,4.49,-.9,.015]])
      sweep(base,bone,[[.95*s,2.24,1,.23],[1.54*s,2.6,.4,.42],[1.74*s,3.59,.31,.36],[2.42*s,3.42,-.61,.018]])
      lump(base,voidMat,.36*s,3.43,3.14,.16,.16,.28).rotation.x=.42
      for(let i=0;i<8;i++){
        const z=3.05-i*.29,x=s*(.67+i*.059),h=2.79+i*.105
        rod(base,ivory,[x,h,z],[x*.91,h-(i===1?.94:.49),z+.09],.154,.009)
        rod(base,bone,[x,1.91+i*.072,z],[x,2.26+i*.082,z+.06],.113,.01)
      }
    }
    for(let i=0;i<5;i++){
      const y=1.46+i*.77
      const z=-2.12+i*.047
      lump(base,ridge,0,y,z,.69,.49,.42)
      for(const s of sides)shard(base,bone,[0,y,z],[s*(1.11-.09*i),y+.47,z-.42],.26)
    }
    for(let i=0;i<5;i++)shard(base,ivory,[0,4.08+.25*i,1.64-i*.68],[0,4.91+.42*i,1.16-i*.73],.26+.045*i)
  }

  function bell(){
    const bronze=mat(0xaf733e,.62,.46),patina=mat(0x42635c,.45,.62)
    dais(3.86)
    for(const s of sides){
      const g=group(base,s*2.89,0,0)
      disk(g,stone,0,1.06,0,.71,.89,1.18,8)
      disk(g,shade,0,4.05,0,.41,.59,5.1,8)
      for(const y of [1.59,1.89,5.84,6.39,6.92])disk(g,bronze,0,y,0,.67,.67,.16,8)
      for(const k of sides){
        rod(g,iron,[0,.72,1.78*k],[0,3.58,0],.22,.15)
        gem(g,brass,0,3.99,.49*k,.21,1.58,.096)
      }
      gem(g,light,0,7.29,0,.28,.65)
      rod(base,bronze,[s*2.91,5,0],[s*1.68,6.67,0],.155)
    }
    box(base,iron,0,6.63,0,7.15,.48,.68)
    for(const y of [6.4,6.89])box(base,brass,0,y,0,7.29,.07,.75)
    for(const s of sides){
      hoop(base,brass,s*.42,6,0,.55,.132,false)
      rod(base,bronze,[0,7.83,0],[s*2.94,6.88,0],.12)
      chain(base,[s*2.55,6.39,.51],[s*1.78,5.15,.51],.092)
      disk(base,brass,s*1.78,5,.51,.42,.19,.29,16)
    }
    gem(base,light,0,7.84,0,.36,.68)
    turned(base,bronze,[[1.98,1.91],[2.26,1.97],[2.26,2.13],[2.02,2.32],[1.71,2.85],[1.52,3.71],[1.46,4.96],[1.32,5.29],[.9,5.58],[.36,5.7],[0,5.7],[0,5.35],[.89,5.19],[1.15,4.96],[1.25,3.7],[1.5,2.77],[1.98,1.91]],48)
    for(const [r,y] of [[2.23,2.09],[1.86,2.63],[1.73,2.86],[1.52,4.29],[1.5,4.77],[1.37,5.24],[.86,5.59]])hoop(base,brass,0,y,0,r,.075,true,48)
    disk(base,patina,0,4.53,0,1.49,1.52,.38,48)
    radial(18,(g,i)=>{
      gem(g,brass,0,4.54,1.521,.13,.18,.068)
      gem(g,patina,0,3.55,1.599,.24,.64,.09).rotation.x=-.117
      gem(g,i%3?brass:light,0,3.57,1.671,.115,.36,.043).rotation.x=-.117
      box(g,brass,0,2.37,2.01,.16,.27,.07).rotation.x=-.59
    })
    disk(base,iron,0,3.53,0,.12,.13,3.87,12)
    lump(base,brass,0,1.6,0,.52,.63,.52)
    hoop(base,light,0,.52,0,1.23,.047)
  }

  function ashfall(){
    const basalt=mat(0x322937,.16,.64),edge=mat(0x675464,.24,.58),magma=mat(0xff4613,.05,.4,1.09)
    dais(3.98)
    radial(18,(g,i)=>{
      const h=1.48+1.21*sin(1.43*i)
      shard(g,i%3?basalt:edge,[0,.45,2],[.31,h+.65,2.79],.58)
      gem(g,magma,0,.59,3.12,.086,.14,.51)
    })
    // Cracked obsidian bust with folded pinions, horn crown and shackled gauntlets.
    lump(base,basalt,0,2.53,0,1.65,2.47,1.29)
    lump(base,basalt,0,4.41,-.13,2.38,1.29,1.24)
    lump(base,basalt,0,5.86,.38,1.21,1.38,1.09)
    gem(base,edge,0,5.1,1.06,.82,1.12,.68)
    gem(base,magma,0,3.9,1.32,.58,1.18,.34)
    gem(base,light,0,3.93,1.57,.23,.71,.21)
    for(const s of sides){
      sweep(base,edge,[[.77*s,6.36,.18,.52],[1.63*s,6.86,.12,.43],[1.89*s,7.52,-.32,.31],[1.43*s,8.27,-.53,.19],[1.25*s,8.94,-.19,.015]],12,.14)
      sweep(base,basalt,[[.73*s,6.63,0,.31],[.85*s,7.35,-.21,.21],[.55*s,8.17,-.13,.01]])
      gem(base,light,.48*s,5.98,1.36,.46,.117,.16).rotation.z=s*.38
      gem(base,edge,.57*s,6.37,1.22,.78,.24,.34).rotation.z=s*.44
      gem(base,basalt,.63*s,5.53,1.36,.32,.68,.27).rotation.z=-s*.44
      shard(base,brass,[s*.46,5.03,1.55],[s*.59,5.67,1.72],.129)
      for(let i=0;i<4;i++){
        const x=s*(3.16-i*.32),h=7.22-i*.86,z=-1.45-i*.23
        sweep(base,i%2?edge:basalt,[[s*1.01,3.74-i*.38,-.55,.59],[x,4.61-i*.46,z,.51],[x*.92,h-.38,z-.17,.25],[x*.78,h,z-.28,.013]])
        gem(base,magma,s*(.77-i*.055),4.54-i*.47,1.13,.76,.067,.128).rotation.z=.47*s
      }
      lump(base,edge,s*1.41,4.52,.72,1.09,.57,.63).rotation.z=.25*s
      lump(base,basalt,s*2.03,4.39,.06,.86,.91,.94)
      for(let i=0;i<3;i++)shard(base,edge,[s*(1.64+i*.38),4.92,.1],[s*(1.85+i*.53),6.11-i*.28,.07],.29)
      sweep(base,basalt,[[2*s,4.21,.11,.67],[2.53*s,3.24,.43,.58],[2.44*s,2.93,1.23,.52],[1.93*s,3.41,1.96,.41]])
      rod(base,iron,[2.37*s,3.01,1.35],[2.08*s,3.33,1.82],.61,.54,12)
      lump(base,edge,1.93*s,3.39,1.99,.54,.51,.48)
      for(let i=0;i<4;i++){
        const x=s*(1.6+.2*i)
        sweep(base,basalt,[[x,3.33,2.1,.144],[x,3.72,2.27,.136],[x,3.95,2.14,.09],[x,4.04,1.93,.014]])
      }
      chain(base,[2.36*s,3.18,1.69],[2.96*s,.73,2.13],.17)
      hoop(base,brass,2.96*s,.7,2.13,.23,.09,false)
      chain(base,[2.06*s,3.41,2.14],[0,2.69,2.34],.125)
    }
    for(let i=0;i<7;i++){
      const y=1.91+.65*i,z=i<6?-1.18:-.83
      gem(base,edge,0,y,z,.38,.55,.43)
      gem(base,magma,0,y,z-.35,.12,.27,.15)
      for(const s of sides){
        sweep(base,edge,[[0,y,z,.16],[s*.82,y+.28,z+.03,.143],[s*(1.25+i*.064),y+.67,z+.33,.012]])
      }
    }
    gem(base,edge,0,6.13,1.41,.21,.95,.29)
    gem(base,light,0,6.59,1.55,.09,.31,.081)
    hoop(base,brass,0,2.58,2.34,.32,.098,false)
    gem(base,magma,0,2.16,2.35,.22,.45,.13)
  }
}

