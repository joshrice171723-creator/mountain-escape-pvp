// Dual grid contouring keeps the sockets, jaw and nasal cavity in the same carved surface.
function carvedSkull(T, head, bone, shadow) {
  const oval = (x,y,z,a,b,c) => (Math.sqrt(x*x/(a*a)+y*y/(b*b)+z*z/(c*c))-1)*Math.min(a,b,c)
  const blend = (a,b,r) => Math.min(a,b)-Math.max(0,r-Math.abs(a-b))**2/(4*r)
  function field(x,y,z) {
    const u = Math.abs(x)
    let d = oval(x,y-.78,z+.32,2.04,1.9,2.15)
    d = blend(d,oval(x,y-.71,z-.98,1.87,1.57,1.07),.28)
    d = blend(d,oval(x,y+.91,z-1.38,1.07,.68,.7),.24)
    d = blend(d,oval(u-1.38,y+.56,z-1.34,.48,.42,.67),.16)
    d = blend(d,oval(u-1.66,y+.47,z-.56,.25,.26,1.02),.14)
    d = blend(d,oval(u-.84,y-.58-.22*(u-.84),z-1.67,.95,.3,.45),.22)
    d = blend(d,oval(x,y+.16,z-1.9,.29,.8,.42),.14)
    // Horseshoe-shaped mandible, with raised joints below the temples.
    const ring = Math.sqrt(x*x+Math.max(0,z-.83)**2)
    let jaw = oval(ring-1.01,y+2.12-.28*Math.max(0,1.6-z),Math.min(0,z-.82),.25,.31,.53)
    jaw = blend(jaw,oval(u-1.23+.235*(-y-1.4),y+1.26,z-.56,.24,.8,.38),.2)
    jaw = blend(jaw,oval(x,y+2.18,z-1.83,.8,.31,.32),.12)
    d = blend(d,jaw,.07)
    const socket = oval(u-.86,y-.06-.19*(u-.86),z-1.98,.695,.59,.91)
    const nose = oval(u-.133,y+.64,z-2.13,.174-.1*Math.max(-.5,Math.min(.65,y+.64)),.423,.62)
    d = -blend(-d,Math.min(socket,nose),.082)
    return d+.012*Math.sin(9*x+3*y)*Math.sin(11*y+z)*Math.sin(z*7)+.018*Math.sin(4*x-3*z)*Math.cos(5*y)
  }
  const n=66, step=.086, strides=[1,n,n*n], total=n**3
  const values=new Float32Array(total), ids=new Int32Array(total), points=[], faces=[[],[]]
  const pos=i=>step*(i-n/2)
  for(let z=0,i=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++,i++)
    values[i]=field(pos(x),pos(y),pos(z))
  const corners=[0,1,n,1+n,n*n,1+n*n,n+n*n,1+n+n*n]
  for(let z=0;z<n-1;z++)for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){
    const i=x+n*(y+n*z), inner=values[i]<0
    let mask=0
    for(let j=0;j<8;j++)if(values[i+corners[j]]<0)mask|=1<<j
    if(!mask||mask===255)continue
    const cell=[0,0,0]
    let count=0
    for(let j=0;j<8;j++)for(let k=0;k<3;k++){
      if(j&(1<<k))continue
      const a=values[i+corners[j]], b=values[i+corners[j]+strides[k]]
      if((a<0)===(b<0))continue
      count++
      for(let h=0;h<3;h++)cell[h]+=h===k?a/(a-b):(j>>h)&1
    }
    ids[i]=points.length/3
    points.push(pos(x+cell[0]/count),pos(y+cell[1]/count),pos(z+cell[2]/count))
    const u=Math.abs(pos(x)), v=pos(y), w=pos(z)
    const deep = (w>1 && w<1.64 && Math.abs(v-.06-.19*(u-.86))<.57 && Math.abs(u-.86)<.7) ||
      (w>1.35 && w<1.92 && u<.32 && v<-.34 && v>-1.04)
    for(let k=0;k<3;k++){
      if((values[i+strides[k]]<0)===inner)continue
      const a=strides[(k+1)%3], b=strides[(k+2)%3]
      const p=ids[i], q=ids[i-a], r=ids[i-a-b], s=ids[i-b]
      faces[+deep].push(...(inner?[p,q,r,p,r,s]:[p,s,r,p,r,q]))
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(points.length/3*2),2))
  geometry.setIndex(faces.flat())
  geometry.computeVertexNormals()
  for(const [i,m] of [bone,shadow].entries()){
    const g=geometry.clone()
    g.setIndex(faces[i])
    head.add(new T.Mesh(g,m))
  }
}

export function altar(root,T) {
  const tau=Math.PI*2, sin=Math.sin, cos=Math.cos
  const group=(parent,x=0,y=0,z=0,angle=0)=>{
    const g=new T.Group()
    g.position.set(x,y,z);g.rotation.y=angle;parent.add(g);return g
  }
  const shrine=group(root),north=group(root)
  shrine.name='shrine'; north.name='north'
  shrine.scale.set(.99,.96,.99)
  const mat=(color,metalness=0,roughness=.85,emissive=0,emissiveIntensity=0)=>
    new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity})
  const stone=[0x58605b,0x666b60,0x707264,0x505b57,0x626962].map(c=>mat(c))
  const ash=mat(0x363f3e), voidStone=mat(0x172221), trim=mat(0x90917a)
  const bronze=mat(0x906333,.51,.54), gold=mat(0xcc9953,.45,.42), patina=mat(0x366556,.32)
  const bone=mat(0xd9c89e), teeth=mat(0xe9d6ac), socket=mat(0x201914)
  const jade=mat(0x63ffc2,.08,.4,0x33ffad,1.13), aura=mat(0x119873,.16,.5,0x12cc85,.69)
  const dim=mat(0x0e4639,.1,.7,0x0f8558,.28)
  const mesh=(p,g,m,x,y,z)=>{
    const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o
  }
  const cube=new T.BoxGeometry(),gem=new T.OctahedronGeometry()
  function box(p,m,x,y,z,w,h,d){const o=mesh(p,cube,m,x,y,z);o.scale.set(w,h,d);return o}
  function shard(p,m,x,y,z,w,h,d=w){const o=mesh(p,gem,m,x,y,z);o.scale.set(w,h,d);return o}
  const drum=(p,m,x,y,z,top,base,h,n=12)=>mesh(p,new T.CylinderGeometry(top,base,h,n),m,x,y,z)
  const hoop=(p,m,x,y,z,r,t,flat=false)=>{
    const o=mesh(p,new T.TorusGeometry(r,t,6,48),m,x,y,z)
    if(flat)o.rotation.x=-Math.PI/2
    return o
  }
  function rod(p,m,a,b,r,end=r,n=7){
    const v=new T.Vector3(...a),delta=new T.Vector3(...b).sub(v)
    const o=drum(p,m,...v.addScaledVector(delta,.5).toArray(),end,r,delta.length(),n)
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())
    return o
  }
  function taper(p,m,x,y,z,w,h,d,tip){
    const geom=new T.BoxGeometry(w,h,d),a=geom.attributes.position
    for(let i=0;i<a.count;i++)if(a.getY(i)>0)a.setX(i,a.getX(i)*tip)
    geom.computeVertexNormals()
    return mesh(p,geom,m,x,y,z)
  }
  // The bronze setting has a single open sight line down the stairs.
  for(const [y,t,b,h,m] of [[.12,4.94,5.05,.26,ash],[.31,4.75,4.9,.15,trim],
    [.43,4.55,4.7,.14,bronze],[.53,4.36,4.5,.12,voidStone],[.62,3.28,3.5,.28,patina],
    [.85,3.12,3.28,.22,bronze],[1.03,2.84,3.12,.15,gold],[1.19,2.52,2.83,.22,ash],
    [1.36,2.38,2.53,.19,bronze],[1.52,2.29,2.43,.14,aura]])
    drum(shrine,m,0,y,0,t,b,h,24)
  for(const r of [3.54,4.33])hoop(shrine,aura,0,.607,0,r,.038,true)
  for(let i=0;i<24;i++){
    const g=group(shrine,0,0,0,tau*i/24)
    box(g,stone[(i*7)%5],0,.605,3.92,.938,.1,.67)
    shard(g,i%3?bronze:jade,0,.69,3.92,.12,.06,.29)
    taper(g,bronze,0,.975,2.94,.5,.68,.38,.6).rotation.x=-.47
    shard(g,gold,0,1.09,3.095,.105,.23,.078)
    if(i%3===0){
      drum(g,ash,0,.77,4.6,.29,.42,.82,6)
      drum(g,gold,0,1.2,4.6,.36,.29,.13,6)
      shard(g,aura,0,1.47,4.6,.17,.36)
    }
  }
  const head=group(shrine,0,4.04,0)
  head.rotation.x=-.28
  carvedSkull(T,head,bone,socket)
  for(let i=0;i<14;i++){
    const a=(i-6.5)*.238, width=.28-.05*Math.abs(a)
    const g=group(head,0,0,1.05,a)
    const length=(i===4||i===9)?.422:.34+.016*cos(i*7)
    for(const side of [-1,1]){
      const y=side<0?-1.8:-1.44, h=side<0?.31:length
      const o=drum(g,i%3?teeth:bone,0,y+.07*Math.abs(a),side<0?.95:1.01,
        width*(side<0?.51:.61),width*(side<0?.61:.51),h,7)
      o.scale.z=.75;o.rotation.z=.07*sin(i*4)
    }
  }
  for(const s of [-1,1]){
    shard(head,aura,s*.87,.038,1.22,.117,.19,.094)
    shard(head,jade,s*.87,.038,1.29,.052,.125,.047)
    // Cast braces and raised ears hold the cranium above the well.
    for(const z of [-1.32,.63]){
      rod(shrine,bronze,[s*2.87,.81,z],[s*2.38,2.44,z],.29,.15)
      rod(shrine,gold,[s*2.38,2.44,z],[s*1.67,3.16,z],.15,.035)
      shard(shrine,patina,s*2.38,2.42,z,.34,.49)
    }
  }
  for(const [r,t,m] of [[2.54,.103,bronze],[2.73,.047,gold],[2.84,.032,aura]])
    hoop(shrine,m,0,3.83,-1.45,r,t)
  for(let i=-10;i<=10;i++){
    const a=i*Math.PI/14, g=group(shrine,0,3.83,-1.45)
    g.rotation.z=a
    const length=i%2?.46:.72
    shard(g,i%2?patina:bronze,0,2.65,0,.178,length,.138)
    shard(g,i%2?gold:jade,0,2.72,.13,.063,.19,.036)
  }
  // Sanctuary. The polygonal apse has nine individual recessed chapels.
  function lancet(p,x,y,z,w,h,d,m){
    const shape=new T.Shape()
    shape.moveTo(-w/2,0);shape.lineTo(-w/2,h*.525)
    shape.quadraticCurveTo(-w/2,h*.815,0,h)
    shape.quadraticCurveTo(w/2,h*.815,w/2,h*.525)
    shape.lineTo(w/2,0);shape.closePath()
    return mesh(p,new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:7}),m,x,y,z)
  }
  function recess(p,width,height,base,portal=false){
    for(const [i,m] of [ash,trim,bronze,voidStone,portal?jade:patina,portal?dim:voidStone].entries())
      lancet(p,0,base,.03+i*.102,width*(1-i*.073),height*(1-i*.036),.115,m)
    if(portal)return
    for(const s of [-1,1]){
      lancet(p,s*width*.135,base,.66,width*.228,height*.558,.075,stone[0])
      lancet(p,s*width*.135,base,.742,width*.18,height*.515,.07,dim)
      shard(p,bronze,s*width*.135,base+height*.257,.836,width*.035,height*.24,.083)
    }
    hoop(p,bronze,0,base+height*.614,.72,width*.094,.073)
    shard(p,aura,0,base+height*.614,.74,width*.042,width*.086,.087)
  }
  function pier(p,x,y,z,h,w){
    const g=group(p,x,y,z)
    box(g,ash,0,.5*h,0,w,h,w*.78)
    for(const s of [-1,1])drum(g,stone[1],w*s*.34,h*.49,w*.38,.144*w,.2*w,h*.91,8)
    for(const [t,f,m] of [[.03,1.36,stone[2]],[.07,1.17,bronze],[.82,1.18,patina],[.86,1.31,trim],[.91,1.16,stone[1]],[.974,1.44,stone[0]]])
      box(g,m,0,h*t,0,w*f,h*.044,w*f*.84)
    shard(g,bronze,0,.74*h,w*.47,w*.23,h*.152,.18*w)
    shard(g,aura,0,.77*h,w*.6,w*.082,h*.044,.064*w)
  }
  const arc=group(north,0,0,-35)
  mesh(arc,new T.CylinderGeometry(14,14,7,54,1,false,Math.PI/2,Math.PI),ash,0,3.5,0)
  for(let i=-4;i<=4;i++){
    const a=i*Math.PI/9, g=group(arc,-14*sin(a),0,-14*cos(a),a)
    box(g,ash,0,12.7,-.67,5.36,12.4,1.35)
    for(let j=0;j<9;j++)box(g,stone[(i+4+j*3)%5],0,7.63+j*1.27,-.012,4.94,1.235,.15)
    for(const [y,d,h,m] of [[7.3,.9,.6,stone[0]],[7.74,.75,.24,trim],[17.75,.8,.42,bronze],[18.4,1.26,.92,stone[1]]])
      box(g,m,0,y,.12,5.03,h,d)
    if(i)recess(g,4.1,9.45,7.79)
    pier(g,2.46,7,.36,11.92,1.055)
  }
  for(const s of [-1,1]){
    const g=group(north,s*19.5,0,-35)
    box(g,ash,0,9.36,-.86,11.16,18.72,1.72)
    for(let j=0;j<14;j++)for(let k=0;k<3;k++)
      box(g,stone[(k+3*j)%5],(k-1)*3.65,.65+1.33*j,.04,3.615,1.29,.23)
    for(const v of [-1,1])recess(group(g,v*2.63,0,.15),4.48,13.65,2.71)
    for(const x of [-5.23,0,5.23])pier(g,x,0,.59,18.6,1.39)
    for(const y of [.57,1.65,16.78,18.16])box(g,stone[2],0,y,.46,11.23,.78,1.24)
    box(north,ash,s*10,3.45,-35.62,8,6.9,1.28)
    for(let j=0;j<5;j++)box(north,stone[j],s*10,.694+j*1.38,-35.03,8,1.34,.36)
    box(north,trim,s*10,6.8,-35,8,.39,.79)
    for(const x of [7,10.5,13.5])pier(north,s*x,0,-34.68,7.14,1.09)
  }
  const mosaic=group(north,0,7,-40.6)
  for(const [r,m] of [[5.4,bronze],[5.19,stone[3]],[4.71,trim],[4.56,ash],[3.61,patina],[3.4,stone[0]],[1.36,bronze],[1.19,voidStone]])
    drum(mosaic,m,0,.01+(5.4-r)*.013,0,r,r,.04,48)
  for(let i=0;i<32;i++){
    const g=group(mosaic,0,0,0,i*tau/32)
    shard(g,bronze,0,.074,4.1,.21,.04,.42)
    if(i%2===0)shard(g,i%4?trim:gold,0,.085,2.12,.22,.05,i%4?.73:1.34)
  }
  const door=group(north,0,7,-48.31)
  recess(door,8.44,11.7,0,true)
  for(const [r,t,m] of [[2.12,.115,bronze],[1.94,.042,jade],[1.59,.072,gold],[1.19,.044,aura]])
    hoop(door,m,0,4.3,.81,r,t)
  for(let i=0;i<16;i++){
    const g=group(door,0,4.3,.85);g.rotation.z=i*tau/16
    shard(g,gold,0,1.97,.05,.11,i%4?.27:.69,.12)
  }
  shard(door,bronze,0,4.3,1.02,.84,2.63,.53)
  shard(door,jade,0,4.3,1.42,.52,2.03,.43)
  for(let i=0;i<3;i++)box(door,stone[i],0,.115+i*.219,1.32-i*.22,8-i*.6,.23,2.85-i*.44)
  // Broad stair with split slabs, narrow metal inlays and votive lamps.
  const rise=7/26
  for(let i=0;i<26;i++){
    const h=(i+1)*rise, z=-22.25-i*.5
    box(north,ash,0,h/2-.06,z,12,h-.12,.51)
    for(let j=0;j<5;j++)
      box(north,stone[(i*7+j*3)%5],(j-2)*2.4,h-.068,z+.028,2.381,.136,.544)
    for(const s of [-1,1]){
      box(north,bronze,s*3.53,h+.009,z,.132,.023,.5)
      box(north,stone[(i+3)%5],s*6.26,(h+.48)/2,z,1.02,h+.48,.509)
      box(north,trim,s*6.26,h+.506,z,1.17,.143,.53)
    }
  }
  function lamp(p,x,y,z){
    const g=group(p,x,y,z)
    for(const [h,a,b,d,m] of [[.19,.81,.96,.38,ash],[.51,.61,.77,.26,trim],
      [1.62,.43,.57,2.08,stone[1]],[2.73,.61,.46,.19,bronze],[2.96,.85,.53,.33,patina],
      [3.15,.92,.92,.13,gold],[3.26,.73,.83,.09,aura]])drum(g,m,0,h,0,a,b,d,8)
    for(let i=0;i<8;i++){
      const f=group(g,0,0,0,tau*i/8)
      shard(f,bronze,0,1.65,.48,.17,1.05,.139)
      shard(f,gold,0,3.35,.84,.12,.59,.12).rotation.x=.23
      shard(f,aura,0,3.55,.43,.18,.33+.25*sin(i*8)**2,.18).rotation.x=-.28
    }
    shard(g,jade,0,3.99,0,.39,1.23)
  }
  for(const s of [-1,1]){
    for(const i of [0,8,16,24])lamp(north,s*6.41,(i+1)*rise+.48,-22.25-i*.5)
    for(const x of [4.7,9.6])lamp(north,s*x,7,x<6?-45.62:-39.91)
  }
}



