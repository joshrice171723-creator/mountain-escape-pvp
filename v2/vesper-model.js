import {paintBeast} from './beast-material.js'
import * as T from 'three'

// Rigid islands share a buffer per joint. All coordinates are in rig units.
// The long swept ridges deliberately catch the valley's low directional light.
const V=T.Vector3, v=([x,y,z])=>new V(x,y,z)
const hide=0x412540, mail=0x693861, edge=0xbc7199, ink=0x191625,
  horn=0xffdc9c, bronze=0xd78948, belly=0xa75949, blood=0x971534
const coat=new T.MeshStandardMaterial({vertexColors:true,flatShading:false,
  side:T.DoubleSide,metalness:.125,roughness:.485})

paintBeast(coat,'scale',5.6,.78)
function joint(parent,name,x,y,z){
  const j=new T.Group()
  j.name=name
  j.position.set(x,y,z)
  parent.add(j)
  return j
}

function sculpt(group,material=coat){
  const positions=[],colors=[],round=[]
  const tintCache=new Map()
  const rgb=tint=>{
    if(tint?.isColor)return tint
    if(!tintCache.has(tint))tintCache.set(tint,new T.Color(tint))
    return tintCache.get(tint)
  }
  function face(a,b,c,color){
    positions.push(...a,...b,...c)
    for(const tint of Array.isArray(color)?color:[color,color,color])
      colors.push(...rgb(tint))
  }
  // Parallel transport avoids twisting the scales as a horn changes direction.
  function sweep(color,path,sides=9){
    const p=path.map(v)
    // Store analytic radial normals for the curved surfaces only. End caps,
    // blade edges and the creases on overlapping plates stay hard.
    let prevN
    let u=new V(1,0,0),last
    for(const [i,q] of p.entries()){
      const axis=p[Math.min(i+1,p.length-1)].clone().sub(p[Math.max(0,i-1)]).normalize()
      if(Math.abs(axis.dot(u))>.998)u=new V(0,1,0)
      u.addScaledVector(axis,-axis.dot(u)).normalize()
      const w=new V().crossVectors(axis,u)
      const [,,,r,h=r]=path[i],ring=[],normals=[]
      for(let j=0;j<sides;j++){
        const t=j*2*Math.PI/sides
        normals.push(u.clone().multiplyScalar(h*Math.cos(t)).addScaledVector(w,r*Math.sin(t)).normalize())
        ring.push(q.clone().addScaledVector(u,r*Math.cos(t)).addScaledVector(w,h*Math.sin(t)))
      }
      for(let j=0;j<sides;j++){
        const k=(j+1)%sides,c=Array.isArray(color)?color[Math.max(0,i-1)]:color
        if(last){
          const begin=positions.length/3
          if(path[i-1][3])face(last[j],last[k],ring[j],c)
          if(r)face(last[k],ring[k],ring[j],c)
          if(path[i-1][3]&&r)round.push([begin,prevN[j],prevN[k],normals[j],normals[k]])
        }else if(r)face(q,ring[k],ring[j],c)
        if(i===p.length-1&&r)face(q,ring[j],ring[k],c)
      }
      last=ring;prevN=normals
    }
  }
  // A creased shield plate, with its back edge sunk into the underlying hide.
  function scale(center,width,length,normal,color=mail,rim=edge){
    const p=v(center),u=v(width),d=v(length),n=v(normal)
    const point=(x,y,z)=>p.clone().addScaledVector(u,x).addScaledVector(d,y).addScaledVector(n,z)
    const peak=point(0,.08,1),corners=[point(0,-.9,-.4),point(1,-.27,-.2),
      point(.77,.45,0),point(0,1.15,.22),point(-.77,.45,0),point(-1,-.27,-.2)]
    for(let j=0;j<6;j++){
      const a=corners[j],b=corners[(j+1)%6]
      // Shadow the root and carry a lighter ridge toward the exposed tip.
      const shade=j===2||j===3?rim:color
      const root=rgb(shade).clone().multiplyScalar(j===0||j===5?.58:.83)
      const ridge=rgb(color).clone().lerp(rgb(rim),.28).multiplyScalar(1.16)
      face(a,b,peak,[root,shade,ridge])
      face(a,b,point(0,0,-.6),ink)
    }
  }
  function bake(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.computeVertexNormals()
    const n=geo.attributes.normal,c=geo.attributes.color
    const normal=new V()
    for(const [start,a,b,d,e] of round){
      let k=start
      for(const radial of [a,b,d,b,e,d]){
        normal.fromBufferAttribute(n,k)
        // Blend with the face normal to retain taper and ring segmentation.
        if(normal.dot(radial)>.22)normal.lerp(radial,.72).normalize()
        n.setXYZ(k++,normal.x,normal.y,normal.z)
      }
    }
    if(material===coat){
      // Local top lighting gives recessed armor cool shadows without extra maps.
      for(let i=0;i<c.count;i++){
        const up=n.getY(i),light=.93+.115*up
        c.setXYZ(i,c.getX(i)*light,c.getY(i)*light,c.getZ(i)*(light+.048-.04*up))
      }
    }
    if(material===coat)geo.userData.finish='vesper'
    const mesh=new T.Mesh(geo,material)
    mesh.name=group.name+' relief'
    group.add(mesh)
  }
  return {face,sweep,scale,bake}
}

function crown(head,jaw,glow){
  const h=sculpt(head),j=sculpt(jaw),fire=sculpt(head,glow)
  const plum=0x532242,berry=0x812e53,rose=0xc95573,lip=0x431831
  const gold=0xf7aa39,ochre=0xb56123,glint=0xffdc78,root=0x673019
  // Section the skull across the temples, tear ducts, nasal arch and blunt muzzle.
  // The palate stays level as the upper surface falls away from the brows.
  const skull=[
    [-.315,.134,.167,-.113],[-.204,.302,.287,-.149],[-.052,.365,.334,-.164],
    [.105,.358,.305,-.157],[.228,.296,.251,-.141],[.341,.243,.176,-.136],
    [.472,.212,.124,-.129],[.603,.228,.116,-.126],[.694,.197,.089,-.119],[.752,.127,.038,-.098]
  ]
  let prev
  for(const [z,w,top,bottom] of skull){
    const ring=[[0,1],[.54,.91],[.84,.72],[1,.35],[.945,.117],[.654,0],
      [0,0],[-.654,0],[-.945,.117],[-1,.35],[-.84,.72],[-.54,.91]]
      .map(([x,t])=>[x*w,bottom+(top-bottom)*t,z])
    for(let k=0;k<12;k++){
      const n=(k+1)%12
      if(prev){
        const color=[mail,plum,hide,lip,lip,ink,ink,lip,lip,hide,plum,mail][k]
        h.face(prev[k],ring[k],prev[n],color)
        h.face(prev[n],ring[k],ring[n],color)
      }else h.face([0,.017,z],ring[k],ring[n],hide)
    }
    prev=ring
  }
  for(let k=0;k<12;k++)h.face([0,-.028,.752],prev[(k+1)%12],prev[k],plum)

  // A raised central keel, narrow polished bevel and a dark return edge.
  function plate(g,center,width,length,relief,tint,trim){
    const p=v(center),u=v(width),d=v(length),n=v(relief)
    const point=(a,b,c)=>p.clone().addScaledVector(u,a).addScaledVector(d,b).addScaledVector(n,c)
    const outline=[[0,-.95],[.82,-.55],[1,.052],[.57,.632],[0,1.22],[-.57,.632],[-1,.052],[-.82,-.55]]
    const rim=outline.map(([a,b])=>point(a,b,0)),inset=outline.map(([a,b])=>point(a*.87,b*.89,.32))
    const peak=point(0,-.04,1),back=point(0,0,-.64)
    for(let i=0;i<8;i++){
      const k=(i+1)%8
      g.face(rim[i],rim[k],inset[i],i===3||i===4?trim:lip)
      g.face(inset[i],rim[k],inset[k],trim)
      g.face(inset[i],inset[k],peak,[tint,tint,i===0||i===7?trim:tint])
      g.face(rim[k],rim[i],back,hide)
    }
  }
  h.sweep(ink,[[0,-.106,.114,.25,.056],[0,-.119,.521,.207,.024],[0,-.102,.726,.144,.022]],10)
  j.sweep([hide,plum,berry,plum],[[0,.003,-.092,.197,.098],[0,-.048,.098,.239,.097],
    [0,-.103,.357,.202,.074],[0,-.116,.526,.183,.074],[0,-.086,.648,.127,.053]],12)
  j.sweep([lip,blood,0xe85746],[[0,.008,.033,.194,.041],[0,-.048,.281,.18,.042],
    [0,-.067,.491,.15,.028],[0,-.048,.602,.114,.022]],10)
  j.sweep(0xfe7957,[[0,-.026,.208,.052,.016],[0,-.031,.408,.084,.016],[0,-.034,.567,0]],7)

  for(const s of [-1,1]){
    // Deep ring cuts follow a continuous golden horn, with an upswept ivory point.
    const knots=[[.185,.204,-.034,.145],[.232,.33,-.112,.128],[.294,.443,-.216,.106],
      [.391,.533,-.353,.089],[.499,.573,-.509,.072],[.565,.602,-.643,.052],
      [.581,.665,-.763,.032],[.548,.779,-.854,0]]
    const path=[],tints=[]
    for(let i=0;i<knots.length-1;i++){
      const a=knots[i],b=knots[i+1]
      for(const [t,f,c] of i===6?[[0,1,glint]]:[[0,.94,ochre],[.085,1.04,i?gold:bronze],[.89,1,i?ochre:root]]){
        const q=a.map((x,k)=>x+(b[k]-x)*t)
        q[0]*=s;q[3]*=f
        path.push(q);tints.push(c)
      }
    }
    path.push([s*.548,.779,-.854,0])
    h.sweep(tints,path,14)
    // A narrow amber ridge spirals along each horn above the darker growth rings.
    const flute=path.map(([x,y,z,r],i)=>{
      const a=v(path[Math.max(0,i-1)]),b=v(path[Math.min(path.length-1,i+1)])
      const axis=b.sub(a).normalize(),n=new V(s*.57,.79,.53)
      n.addScaledVector(axis,-n.dot(axis)).normalize()
      return [...new V(x,y,z).addScaledVector(n,r*.988),r*.075]
    })
    h.sweep(0xffdd87,flute,5)
    plate(h,[s*.219,.241,.009],[s*.128,-.054,0],[s*.065,.12,-.164],[s*.038,.061,.028],berry,rose)
    // Backward-swept ears framed by three overlapping cheek fins.
    h.sweep([hide,plum,berry],[[s*.269,.094,-.042,.087],[s*.407,.147,-.176,.107,.072],
      [s*.536,.214,-.357,.069,.044],[s*.708,.29,-.548,0]],7)
    plate(h,[s*.464,.176,-.238],[s*.024,.074,.039],[s*.184,.092,-.21],[s*.039,.003,.021],blood,rose)
    for(let i=0;i<3;i++){
      const y=.115-.102*i,z=-.053+.05*i
      plate(h,[s*(.373-.012*i),y,z],[s*.024,.093,.047],
        [s*(.205-.031*i),.083-.047*i,-.285+.036*i],[s*.072,.009,.038],i===1?berry:mail,i===1?rose:edge)
    }
    h.sweep([hide,berry,plum,lip],[[s*.311,-.047,.108,.073],[s*.252,-.072,.275,.057],
      [s*.206,-.081,.473,.044],[s*.211,-.076,.605,.045],[s*.14,-.062,.72,.039]],8)
    // The eye lies on a sloped lateral plane. A black socket surrounds cyan facets.
    const lens=(g,x,y,z,w,d,tints)=>{
      const p=[s*x,y,z],a=[s*(x-.079*w),y-.061*w,z+.117*w],
        b=[s*(x-.012*w),y+.042*w,z+.039*w],c=[s*(x+.072*w),y+.093*w,z-.129*w],
        e=[s*(x+.022*w),y-.047*w,z-.027*w],q=[s*(x+d),p[1],p[2]+d*.59]
      g.face(a,b,q,tints[0]);g.face(b,c,q,tints[1]);g.face(c,e,q,tints[2]);g.face(e,a,q,tints[3])
    }
    lens(h,.303,.063,.252,1.33,.035,[ink,ink,0x130e20,ink])
    lens(fire,.336,.067,.274,.986,.027,[0x68ecff,0xffffff,0x61dfff,0x41b8eb])
    h.sweep(ink,[[s*.342,.033,.303,0],[s*.362,.071,.293,.012],[s*.356,.103,.277,0]],5)
    h.sweep([berry,mail,plum],[[s*.169,.076,.414,.012],[s*.254,.127,.301,.055],
      [s*.344,.197,.117,.076],[s*.468,.326,-.107,0]],8)
    plate(h,[s*.259,.186,.219],[s*.074,-.051,.027],[s*.137,.106,-.183],[s*.028,.059,.023],plum,rose)
    plate(h,[s*.302,-.018,.22],[s*.017,.036,.02],[s*.105,.01,-.175],[s*.033,-.008,.016],berry,edge)
    // Tapered nostril rim and recessed dark slit on either side of the nasal keel.
    h.sweep([berry,rose,plum],[[s*.101,.014,.732,.016],[s*.153,.05,.68,.047],
      [s*.176,.077,.609,.043],[s*.172,.086,.513,0]],7)
    h.sweep(ink,[[s*.136,.037,.723,0],[s*.168,.066,.678,.029],[s*.19,.095,.607,0]],7)
    for(let i=0;i<7;i++){
      const z=.229+i*.073,x=s*(.228-.006*i),tip=i===4?-.266:i===1?-.229:-.179-.014*(i%2)
      h.sweep([bronze,horn],[[x,-.087,z,.032],[x,-.145,z+.012,.021],[x*.949,tip,z-.017,0]],6)
      j.sweep(horn,[[x*.91,-.079,z-.092,.024],[x*.92,-.016,z-.087,.014],[x*.92,.009,z-.102,0]],5)
    }
    for(let i=0;i<3;i++)plate(j,[s*(.21-.019*i),-.085,.128+.124*i],
      [0,.053,.01],[s*.037,-.045,-.126],[s*.033,-.022,.002],plum,berry)
    j.sweep([bronze,glint],[[s*.147,-.096,.478,.036],[s*.155,-.108,.602,.027],[s*.128,-.056,.681,0]],7)
  }
  for(let i=0;i<5;i++){
    const y=[.084,.12,.175,.255,.303][i]
    plate(h,[0,y,.602-i*.138],[.091+i*.024,0,0],[0,.047,-.126],[0,.045,.014],i%2?mail:plum,i===2?rose:edge)
  }
  plate(h,[0,.286,.225],[.085,0,0],[0,.073,-.115],[0,.033,.029],ochre,gold)
  fire.scale([0,.309,.245],[.052,0,0],[0,.046,-.078],[0,.039,.026],0x63ceff,0xffffff)
  h.bake();j.bake();fire.bake()
}

function pinion(wing,wrist,s){
  const arm=sculpt(wing),bone=sculpt(wrist)
  // Backlit skin keeps the warm transmitted light even on the shaded wing.
  const fabric=sculpt(wrist,pinion.skin??=new T.MeshBasicMaterial({
    vertexColors:true,side:T.DoubleSide,toneMapped:false
  }))
  const plum=0x38203c,berry=0x69304e,rose=0xbb5171,gold=0xef9c36
  const shaft=[[0,0,0,.181],[s*.31,.391,-.173,.163],[s*.485,.63,-.248,.127],
    [s*.544,.769,-.258,.113],[s*.716,.972,-.143,.087],[s*.904,1.252,-.035,.087],[s*.98,1.41,0,.111]]
  arm.sweep([hide,mail,plum,berry,hide,plum],shaft,10)
  arm.sweep(rose,shaft.map(([x,y,z,r])=>[x-s*r*.59,y,z+r*.754,r*.121]),5)
  for(let i=0;i<5;i++){
    const t=i*.101
    arm.scale([s*(.113+t),.164+t*1.28,-.091-t*.41],
      [s*.089,-.065,.019],[s*.135,.116,-.227],[s*.042,.048,.024],i%2?berry:mail,rose)
  }
  arm.bake()

  // The thumb sweeps out and back like a falcon's talon.
  bone.sweep([hide,berry,plum],[[0,-.124,-.017,.074],[0,-.031,0,.153],
    [0,.062,.013,.137],[s*.018,.104,.034,.077]],10)
  bone.sweep([0x9d4d24,gold,0xffba4c,0xffdb81,horn],[
    [0,.034,.026,.097],[s*.006,.107,.043,.104],[s*.024,.187,.058,.08],
    [s*.072,.269,.084,.049],[s*.151,.333,.109,.024],[s*.222,.363,.129,0]],10)
  bone.sweep(horn,[[s*.044,.095,.124,.012],[s*.054,.178,.13,.013],
    [s*.096,.254,.123,.009],[s*.173,.341,.119,0]],5)
  bone.sweep(bronze,[[0,.045,.032,.105],[0,.079,.041,.113]],10)
  const tips=[[1.74,-.61,-.5],[1.46,-1.108,-1.094],[.94,-1.49,-1.44],
    [.25,-1.711,-1.798],[-.37,-1.773,-1.45],[-.77,-1.353,-.59]]
  function rib(i,t){
    const [x,y,z]=tips[i],bow=Math.sin(Math.PI*t)
    return new V(s*(x*t+.228*bow),y*t+(.407-.078*i)*bow,z*t+.121*bow)
  }
  const rows=18,cols=12
  for(let i=0;i<tips.length;i++){
    const path=[]
    for(let k=0;k<=rows;k++){
      const t=k/rows
      const r=(i===0?.083:i===5?.058:.051)*(1-.83*t)*(k===rows?0:1)
      path.push([...rib(i,t),r])
    }
    bone.sweep(path.slice(1).map((_,k)=>k>=rows-2?bronze:i===0?mail:plum),path,i?7:10)
    bone.sweep(i?rose:0xe37781,path.map(([x,y,z,r])=>[x,y+r*.69,z+r*.679,r*.203]),5)
    if(!i){
      for(const k of [5,10]){
        const p=rib(0,k/rows),q=rib(0,(k+1)/rows)
        bone.sweep(berry,[[...p,path[k][3]*1.082],[...q,path[k+1][3]*1.089]],9)
        bone.sweep(gold,[[p.x,p.y+.033,p.z,.037],[p.x+s*.129,p.y+.102,p.z-.027,0]],6)
      }
      continue
    }
    // Concave trailing edge, asymmetric wind pockets and folds radiating from the wrist.
    function panel(t,f){
      const span=Math.sin(Math.PI*f),billow=span*Math.sin(t*Math.PI)
      const notch=(i===1||i===3)?.033*Math.exp(-((f-.67)**2)/.0025):0
      const r=t-(span*(i===5?.124:.178)+notch)*t**3
      const p=rib(i-1,r).lerp(rib(i,r),f)
      const crease=.019*Math.sin(f*Math.PI*4+.54*t)*billow
      p.z-=.112*billow+crease
      p.y+=.038*billow-crease
      return p
    }
    const shade=new T.Color(0x42132f),middle=new T.Color(0xa42136),light=new T.Color(0xff5933)
    function tint(t,f){
      const across=Math.sin(Math.PI*f)**.52
      const heat=Math.exp(-((t-.675)**2)/.108)*across*(1-.054*(i-1))
      const fold=.932+.067*Math.sin(f*12.566+.54*t)
      const color=shade.clone().lerp(middle,Math.min(1,across*t*2.03))
        .lerp(light,heat*heat).multiplyScalar(fold)
      if(t===1)color.lerp(new T.Color(0xff9050),.39*across)
      return color.getHex()
    }
    const grid=Array.from({length:rows+1},(_,k)=>Array.from({length:cols+1},(_,j)=>
      [panel(k/rows,j/cols),tint(k/rows,j/cols)]))
    for(let k=1;k<=rows;k++)for(let j=1;j<=cols;j++){
      const [p,pc]=grid[k-1][j-1],[q,qc]=grid[k-1][j]
      const [r,rc]=grid[k][j],[d,dc]=grid[k][j-1]
      if(k>1)fabric.face(p,q,r,[pc,qc,rc])
      fabric.face(p,r,d,[pc,rc,dc])
    }
    // Forks follow the same surface as the sail and taper before the next finger.
    for(const side of [0,1])for(const start of [.245,.498,.692]){
      const point=(k,f)=>panel(start+(1-start)*k,side?1-f:f)
      const branch=[]
      for(let j=0;j<=6;j++){
        const u=j/6
        branch.push([...point(.78*u,.43*u+.028*Math.sin(u*6)),.0072*(1-u)])
      }
      bone.sweep(0x772034,branch,4)
      bone.sweep(0x912739,[[...branch[3].slice(0,3),.0047],
        [...point(.612,.178),.0034],[...point(.834,.197),0]],4)
    }
    bone.sweep(0xa83537,grid[rows].map(([p],j)=>[...p,j===0||j===cols?0:.008]),5)
  }
  // Close the wing root between the rotating last finger and the bent arm.
  // Append it to the existing membrane so only this short strip needs updates.
  const armEdge=shaft.slice().reverse().map(v)
  const web=Array.from({length:rows+1},(_,k)=>{
    const u=k/rows,f=u*(armEdge.length-1),i=Math.min(armEdge.length-2,Math.floor(f))
    const anchor=armEdge[i].clone().lerp(armEdge[i+1],f-i).sub(wrist.position)
    return {anchor,tip:rib(5,u),inner:new V()}
  })
  for(let k=1;k<=rows;k++){
    const a=web[k-1],b=web[k]
    if(k>1)fabric.face(a.anchor,a.tip,b.tip,[plum,berry,0x9a253b])
    fabric.face(a.anchor,b.tip,b.anchor,[plum,0x9a253b,0x561b34])
  }
  bone.bake()
  fabric.bake()
  const sail=wrist.children.at(-1)
  sail.name=wrist.name+' ember membrane'
  const pos=sail.geometry.attributes.position,start=pos.count-(2*rows-1)*3
  const inv=new T.Quaternion()
  return ()=>{
    inv.copy(wrist.quaternion).invert()
    let index=start
    for(let k=0;k<=rows;k++){
      const b=web[k]
      b.inner.copy(b.anchor).applyQuaternion(inv)
      if(!k)continue
      const a=web[k-1].inner
      if(k>1){pos.setXYZ(index,a.x,a.y,a.z);index+=3}
      pos.setXYZ(index,a.x,a.y,a.z)
      pos.setXYZ(index+2,b.inner.x,b.inner.y,b.inner.z)
      index+=3
    }
    pos.clearUpdateRanges()
    pos.addUpdateRange(start*3,(pos.count-start)*3)
    pos.needsUpdate=true
  }
}

function limb(leg,foot,s,front){
  const l=sculpt(leg),f=sculpt(foot),y=front?-1.06:-.94,z=front?.22:0
  const plum=0x69375d,rose=0xa85979,root=0x401d3d,gold=0xeaa550,shade=0x753b22
  // Shoulder, flexed elbow, tapered carpus. Keep the existing IK axis.
  l.sweep([hide,mail,plum,hide,mail,plum,hide],[
    [0,.194,0,.148],[s*.098,-.044,.032,front?.201:.254],
    [s*.147,-.206,front?.016:.117,front?.198:.246],
    [s*.164,-.385,front?-.076:.153,.169],[s*.158,-.566,front?-.087:-.084,.141],
    [s*.145,y+.302,z-.163,.149],[s*.131,y+.136,z-.059,.122],
    [s*.12,y-.019,z+.007,.105]],12)
  for(let j=0;j<4;j++){
    const t=j/3,b=front?.02-.103*t:.05+.095*Math.sin(t*Math.PI)
    l.scale([s*((front?.311:.365)-.056*t),-.09-.398*t,b],
      [0,.014,.129-.027*t],[s*.008,-.124,-.057],[s*.057,0,0],j%2?plum:mail,rose)
    l.scale([s*.184,-.109-.395*t,b+.133],[.104,0,-s*.027],
      [0,-.115,-.039],[s*.019,.014,.048],mail,edge)
  }
  l.sweep([plum,edge],[[s*.156,-.552,-.085,.077],[s*.183,-.521,-.209,.043],
    [s*.195,-.453,-.314,0]],8)
  // Shingled deltoid cap and smaller flexor plates along the forearm.
  for(let j=0;j<5;j++){
    const a=(j-2)*.56,x=Math.cos(a),z=Math.sin(a),r=front?.207:.26
    for(let i=0;i<3;i++){
      const y=-.038-.103*i-.036*(j%2),d=r-.009*i
      l.scale([s*(.098+.024*i+d*x),y,(front?.031-.023*i:.036+.046*i)+d*z],
        [-s*z*.087,0,x*.087],[s*.035,-.111,-.046],[s*x*.044,.016,z*.044],
        (i+j)%3?plum:mail,i===0?0xe08397:rose)
    }
  }
  for(let j=0;j<3;j++)for(const a of [.24,.87,1.5]){
    const x=Math.cos(a),w=Math.sin(a),h=.306+j*.087
    l.scale([s*(.139+.142*x),y+h,z-.53*h+.138*w],
      [-s*w*.069,0,x*.069],[0,-.089,.047],[s*x*.034,.016,w*.034],plum,rose)
  }
  if(front){
    // Turned rims on a sloping gold shackle, inset with plum enamel.
    const band=(t,r)=>[s*(.12+.061*t),y+t,z-.53*t,r]
    l.sweep([shade,gold,horn,shade,bronze,shade,gold,horn,shade],
      [band(.066,.126),band(.078,.165),band(.092,.171),band(.106,.168),
       band(.117,.152),band(.205,.162),band(.212,.18),band(.232,.184),
       band(.245,.178),band(.252,.15)],14)
    for(let j=-2;j<=2;j++){
      const a=j*.666,u=Math.sin(a),w=Math.cos(a)
      const c=[s*.13+.164*u,y+.161+.077*w,z-.085+.145*w]
      l.scale(c,[.045*w,-.021*u,-.04*u],[0,-.051,.027],
        [.015*u,.007*w,.015*w],j===0?root:shade,gold)
    }
    // Link planes alternate around the drop. The final link lies on the floor.
    function link(center,axis,width,a,b,r){
      const d=v(axis).normalize(),u=v(width).normalize(),n=new V().crossVectors(d,u).normalize()
      const rings=[]
      for(let i=0;i<10;i++){
        const t=i*Math.PI/5,c=Math.cos(t),h=Math.sin(t)
        const p=v(center).addScaledVector(d,a*c).addScaledVector(u,b*h)
        const out=d.clone().multiplyScalar(b*c).addScaledVector(u,a*h).normalize()
        rings.push(Array.from({length:5},(_,j)=>{
          const q=j*2*Math.PI/5
          return p.clone().addScaledVector(out,r*Math.cos(q)).addScaledVector(n,r*Math.sin(q))
        }))
      }
      for(let i=0;i<10;i++)for(let j=0;j<5;j++){
        const a=rings[i],b=rings[(i+1)%10],k=(j+1)%5
        const color=[gold,bronze,shade,shade,bronze][j]
        f.face(a[j],a[k],b[j],color);f.face(b[j],a[k],b[k],color)
      }
    }
    f.sweep([shade,gold],[[s*.129,.155,-.078,.052],[s*.181,.155,-.078,.048],
      [s*.207,.155,-.078,.034]],8)
    link([s*.201,.111,-.074],[s*.24,-1,0],[0,0,1],.061,.037,.013)
    link([s*.23,.028,-.074],[s*.45,-1,0],[s, .45,0],.058,.034,.012)
    link([s*.265,-.056,-.067],[s*.35,-1,0],[0,0,1],.061,.037,.013)
    link([s*.31,-.115,-.056],[s,.28,0],[0,0,1],.067,.038,.013)
  }else{
    for(let j=0;j<3;j++)l.scale([s*.133,y+.095+j*.081,.073-j*.036],
      [.101,0,0],[0,-.087,.035],[0,.018,.039],plum,edge)
  }
  // The heel and toe pads bear the weight. Knuckles fan out from the instep.
  f.sweep([hide,plum,mail,hide],[[0,-.046,-.141,.083,.064],
    [0,-.027,-.073,.133,.111],[0,-.016,.026,.158,.133],
    [0,-.039,.123,.181,.107],[0,-.067,.174,.147,.069]],12)
  for(let i=-1;i<=1;i++){
    const x=i*.129,t=(front?.402:.365)-Math.abs(i)*.047
    f.sweep([root,plum,mail,plum],[[x*.58,-.044,.038,.067,.068],
      [x*.83,-.033,.129,.082,.088],[x,-.051,t-.164,.073,.083],
      [x*1.066,-.064,t-.126,.069,.072],[x*1.13,-.074,t-.093,.052,.054]],10)
    for(let j=0;j<2;j++)f.scale([x*(.78+j*.16),.048-j*.024,t-.239+j*.075],
      [.069,0,-i*.014],[i*.011,-.017,.065],[0,.026,.006],j?plum:mail,rose)
    f.sweep([shade,bronze,gold,horn],[[x*1.04,-.047,t-.145,.051,.049],
      [x*1.11,-.043,t-.113,.057,.055],[x*1.2,-.052,t-.064,.042,.04],
      [x*1.27,-.086,t-.023,.023,.021],[x*1.31,-.147,t,0]],9)
  }
  l.bake();f.bake()
}

export function makeVesperModel(){
  const root=new T.Group(),body=joint(root,'body',0,1.23,0),neck=joint(body,'neck',0,.25,.38)
  const head=joint(neck,'head',0,.54,.58),jaw=joint(head,'jaw',0,-.111,.063)
  const mouth=joint(head,'mouth',0,-.08,.76)
  const wings=[],wrists=[],legs=[],feet=[],tail=[],webs=[]
  const glow=new T.MeshBasicMaterial({color:0x6ffaff,vertexColors:true,toneMapped:false,side:T.DoubleSide})
  root.name='Vesper, the Last Dragon'
  crown(head,jaw,glow)
  const chest=sculpt(body),throat=sculpt(neck),heart=sculpt(body,glow)
  {
    const wine=0x49213f,plum=0x72355e,rose=0xb8658c,glint=0xffcc69,
      gilt=0xe59b3f,umber=0x613321,brass=0xad5c2a
    // Lumbar pinch, rib cage, keel and the root of the ascending neck.
    chest.sweep(hide,[[0,-.152,-.928,.235,.23],[0,-.118,-.638,.435,.409],
      [0,-.107,-.397,.414,.413],[0,-.085,-.134,.481,.493],
      [0,-.026,.131,.546,.552],[0,.012,.329,.563,.558],
      [0,.061,.553,.424,.453],[0,.125,.719,.239,.295]],16)
    throat.sweep(wine,[[0,-.104,-.132,.395],[0,.084,.179,.356],[0,.331,.317,.275],
      [0,.497,.476,.255],[0,.544,.636,.21]],14)

    // Arched scutes wrap around the keel. The dark rolled lip casts a line
    // across the next band without painting a stripe on the whole surface.
    function scute(mesh,y,z,w,h,depth,tilt,tone){
      const at=(u,t)=>{
        const bend=u*u
        return new V(w*u,y+h*(t+.39*bend),z-depth*bend+tilt*t+.017*(1-t*t))
      }
      for(let j=0;j<8;j++){
        const u=j*.25-1,b=u+.25
        for(const [top,base,c,d] of [[1,-.62,tone,brass],[-.62,-.83,bronze,gilt],[-.83,-1,umber,umber]]){
          const a=at(u,top),p=at(u,base),q=at(b,base),r=at(b,top)
          const shade=Math.abs(u+.125)>.7?umber:d
          mesh.face(a,p,q,[c,shade,shade])
          mesh.face(a,q,r,[c,shade,c])
        }
      }
    }
    for(let i=0;i<6;i++){
      const t=i/5
      scute(chest,-.465+.46*t,.452+.342*Math.sqrt(t),.299+.039*t,.092,.143,.081-.067*t,i%2?0xba703c:0xa86034)
      scute(throat,-.126+.511*t,.435+.24*t,.249-.071*t,.079,.11,.028,i%2?0xbc753c:0xa95d32)
    }

    // A spear-shaped scale has a split ridge and a narrow polished bevel.
    function leaf(mesh,p,w,d,n,base,light){
      const o=v(p),a=v(w),b=v(d),c=v(n)
      const pt=(x,y,z)=>o.clone().addScaledVector(a,x).addScaledVector(b,y).addScaledVector(c,z)
      const root=pt(0,-.88,-.43),ridge=pt(0,.07,1),point=pt(0,1.23,.24)
      for(const s of [-1,1]){
        const shoulder=pt(s,-.34,-.12),rim=pt(s*.79,.44,.05),lip=pt(s*.65,.42,.26),foot=pt(0,0,-.67)
        mesh.face(root,shoulder,ridge,[hide,base,light])
        mesh.face(shoulder,rim,lip,[base,light,base])
        mesh.face(shoulder,lip,ridge,[base,base,light])
        mesh.face(ridge,lip,point,[light,base,wine])
        mesh.face(lip,rim,point,[base,light,light])
        mesh.face(shoulder,rim,foot,ink)
        mesh.face(rim,point,foot,wine)
      }
    }
    for(let i=0;i<8;i++){
      const t=i/7,z=.385-i*.153,y=.534-.325*t
      const r=[.539,.552,.524,.488,.455,.424,.43,.369][i]
      chest.sweep([wine,brass,gilt,glint],[[0,y-.122,z,.123],[0,y+.017,z-.026,.104],
        [0,y+.135,z-.087,.076],[0,y+.215,z-.167,.035],[0,y+.26,z-.258,0]],8)
      for(const s of [-1,1])for(let row=0;row<6;row++){
        const a=(row-2.2)*.467,x=s*Math.cos(a),dy=Math.sin(a)
        leaf(chest,[x*r,dy*r+.01-t*.133,z+(row%2)*.077],
          [-s*dy*r*.302,Math.cos(a)*r*.302,0],[s*.024,-.046,-.152],
          [x*.049,dy*.049,0],(row+i)%3?mail:wine,row>2?edge:plum)
      }
    }
    for(let i=0;i<4;i++){
      const t=i*.106
      throat.sweep([wine,brass,gilt,glint],[[0,.18+t,.044+t,.107],[0,.282+t,.007+t,.111],
        [0,.398+t,-.065+t,.069],[0,.468+t,-.136+t,.032],[0,.511+t,-.218+t,0]],8)
    }
    for(const s of [-1,1]){
      // Scapular fan. The largest tips point away from the collar.
      for(let row=0;row<3;row++)for(let i=0;i<4;i++){
        const t=i/3
        leaf(throat,[s*(.332-.104*t-.026*row),-.033+.441*t+.079*row,.179+.374*t-.118*row],
          [0,.091,.068],[s*(.109+.022*row),-.139+.039*row,-.176],
          [s*.084,.037,.006],row===1?plum:mail,row===1?rose:edge)
      }
      for(let i=0;i<3;i++){
        leaf(chest,[s*(.448-.037*i),.208+.124*i,.454-.069*i],
          [s*.059,.105,.075],[s*.143,-.106,-.222],[s*.074,.056,.069],
          i===1?plum:wine,i===1?rose:edge)
      }

      // Broad gorget with twin raised rails and recessed studs.
      const path=[[.061,-.037,.828],[.218,.031,.777],[.374,.163,.665],
        [.421,.288,.54],[.383,.369,.396],[.271,.437,.261]]
      const rail=(dy,dz,r)=>path.map(([x,y,z])=>[s*x,y+dy,z+dz,r])
      chest.sweep(umber,rail(0,0,.088),9)
      chest.sweep(brass,rail(0,.019,.081),9)
      for(const k of [-1,1])chest.sweep(k<0?gilt:glint,rail(k*.059,.064,.017),6)
      for(const [x,y,z] of path.slice(1,4)){
        chest.scale([s*x,y,z+.103],[.029,0,0],[0,.035,0],[0,0,.019],gilt,glint)
      }
    }
    // Nested rhombi give the pendant a shadow gap, a gold bezel and a
    // faceted cyan stone. Only the four glass faces use the glow material.
    const diamond=(w,h,z)=>[new V(0,-.083+h,z+.042),new V(w,-.083,z),
      new V(0,-.083-h,z-.042),new V(-w,-.083,z)]
    let ring=diamond(.183,.23,.809)
    for(const [w,h,z,c,d] of [[.18,.223,.876,umber,brass],[.146,.188,.913,gilt,glint],
      [.122,.161,.891,brass,umber],[.103,.142,.903,ink,bronze]]){
      const next=diamond(w,h,z)
      for(let i=0;i<4;i++){
        const j=(i+1)%4
        chest.face(ring[i],ring[j],next[i],[c,c,d])
        chest.face(next[i],ring[j],next[j],[d,c,d])
      }
      ring=next
    }
    const peak=new V(-.025,-.049,.975)
    for(let i=0;i<4;i++)heart.face(ring[i],ring[(i+1)%4],peak,
      [[0xbfffff,0x159fff,0xffffff],[0x1689ff,0x073fa6,0x35cfff],
       [0x007fdb,0x49ffff,0x53faff],[0x54eaff,0xeaffff,0xffffff]][i])
  }
  chest.bake();throat.bake();heart.bake()

  for(const s of [-1,1]){
    const wing=joint(body,'wing'+s,s*.34,.31,.14),wrist=joint(wing,'wrist'+s,s*.98,1.41,0)
    wings.push(wing);wrists.push(wrist)
    webs.push(pinion(wing,wrist,s))
  }
  for(const front of [true,false])for(const s of [-1,1]){
    const leg=joint(body,(front?'fore':'hind')+s,s*.43,front?-.01:-.13,front?.4:-.56)
    const foot=joint(leg,'foot'+legs.length,s*.12,front?-1.06:-.94,front?.22:0)
    legs.push(leg);feet.push(foot)
    limb(leg,foot,s,front)
  }
  for(let i=0;i<8;i++){
    const part=joint(tail.at(-1)||body,'tail'+i,0,i?-.1456:-.112,i?-.47685:-.719)
    tail.push(part)
    const t=sculpt(part),r=.295-i*.033
    t.sweep([0x372039,0x482444,0x341c38],[[0,.023,.088,r],[0,-.028,-.085,r-.007],
      [0,-.079,-.216,r-.023],[0,-.12,-.35,i===7?0:r-.034]],12)
    // Stagger the rows around the taper, with the lip of each shield over the next.
    for(const s of [-1,1])for(let row=0;row<2;row++){
      const z=-.073-.146*row
      for(let j=0;j<3;j++){
        const a=.32+j*.64,x=s*Math.sin(a),y=Math.cos(a)
        const d=z-(j%2)*.061,h=r+d*.131
        t.scale([x*h*.967,y*h*.967+d*.36,d],[s*y*h*.38,-s*x*h*.38,0],
          [-x*.016,-.041-y*.016,-.114],[x*h*.178,y*h*.178,0],
          [0x72375e,0x55294e,0x40213f][j],[0x9e557e,0x804064,0x603052][j])
      }
    }
    if(i<7){
      t.sweep([0x54223d,0x90441e,0xd98729,0xffc455],[[0,r*.65,-.08,r*.35],
        [0,r*.88,-.114,r*.35],[0,r*1.09,-.149,r*.27],
        [0,r*1.38,-.223,r*.15],[0,r*1.56,-.345,0]],8)
    }else{
      // Hooked shoulders, hollow-ground bevels and a raised central ridge.
      const blade=(x,z,h)=>[x,h+.216*z,z]
      for(const s of [-1,1]){
        const rim=[[.046,-.136],[.128,-.107],[.179,-.052],[.143,-.19],
          [.086,-.288],[.034,-.381],[0,-.456]].map(([x,z])=>blade(x*s,z,0))
        for(const side of [-1,1]){
          const ridge=blade(0,-.231,.058*side),base=blade(0,-.098,.039*side)
          t.face(base,rim[0],ridge,0x94401c)
          t.face(base,blade(0,-.098,0),rim[0],0xb56325)
          for(let k=0;k<rim.length-1;k++){
            t.face(rim[k],rim[k+1],ridge,[0xffdb77,0xffbf4b,0xb15a21])
          }
        }
      }
      t.sweep([0x94451b,0xffb33d,0xffdb70],[[0,-.016,-.071,.084],
        [0,-.023,-.091,.09],[0,-.03,-.113,.089],[0,-.037,-.13,.073]],10)
    }
    t.bake()
    // Stretch the local tendon before articulation. Children retain uniform scale.
    const skin=part.children[0].geometry
    skin.scale(1,1.4,1.65)

  }
  return {root,body,neck,head,jaw,mouth,wings,wrists,legs,feet,tail,glow,webs}
}

