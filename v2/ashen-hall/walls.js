// Each wall uses local +Z toward the hall. This keeps both cutaways independent.
export function walls(root, T) {
  let seed = 81391
  const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  const pick = list => list[Math.floor(rand() * list.length)]
  const pi = Math.PI
  const mat = (color, metalness = 0, emissive = 0) =>
    new T.MeshStandardMaterial({color, metalness, roughness: metalness ? .52 : .91, emissive})
  const stone = [0x6e7469,0x7f8475,0x757d70,0x626c64,0x848779,0x858a78,0x6c756d].map(c=>mat(c))
  const ash = [0x49534e,0x515e56,0x61685c,0x525952].map(c=>mat(c))
  const trim = [0xa09d82,0x908f79,0x939782,0x888d7a].map(c=>mat(c))
  const moss = [0x4b5938,0x58663f,0x374932].map(c=>mat(c))
  const mortar = mat(0x303930), dark = mat(0x171d1d), cap = mat(0x0c1213), black = mat(0)
  const bronze = mat(0x927344,.61), gold = mat(0xc8a76a,.55), patina = mat(0x3c675d,.38)
  const jade = mat(0x82c9a2,.2,0x3db682), silk = mat(0x5d2c26), seam = mat(0xad824b)
  const passage = [0x606b61,0x4d5c53,0x37453f,0x23312f,0x15201f,0x080d0d,0x020303].map(c=>mat(c))
  const unit = new T.BoxGeometry(), rock = new T.DodecahedronGeometry(1,0)
  let group
  function place(geo, m, x,y,z, w=1,h=1,d=1) {
    const mesh = new T.Mesh(geo,m)
    mesh.position.set(x,y,z)
    mesh.scale.set(w,h,d)
    group.add(mesh)
    return mesh
  }
  const box = (m,...a) => place(unit,m,...a)
  function drum(m,x,y,z, top,bottom,h,n=8) {
    const mesh = place(new T.CylinderGeometry(top,bottom,h,n,1),m,x,y,z)
    mesh.rotation.y = pi/n
    return mesh
  }
  function chip(m,x,y,z,w,h,d) {
    const mesh = place(rock,m,x,y,z,w,h,d)
    mesh.rotation.set(rand()*.42,rand()*pi,rand()*.26)
    return mesh
  }
  // Wind each face outwards. Provide a consistent attribute set for static merging.
  function surface(points) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points,3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(points.length/3*2),2))
    geo.computeVertexNormals()
    return geo
  }
  function quad(out,a,b,c,d) { out.push(...a,...b,...c,...a,...c,...d) }
  function solid(m, outline, rear, front, bevel=0) {
    const cx = outline.reduce((a,p)=>a+p[0],0) / outline.length
    const cy = outline.reduce((a,p)=>a+p[1],0) / outline.length
    const back = outline.map(([x,y])=>[x,y,rear])
    const edge = outline.map(([x,y])=>[x,y,front-bevel])
    const face = bevel ? outline.map(([x,y])=>[x+Math.sign(cx-x)*bevel,y+Math.sign(cy-y)*bevel,front]) : edge
    const out = []
    for(let i=0;i<outline.length;i++) {
      const j = (i+1)%outline.length
      quad(out,back[i],back[j],edge[j],edge[i])
      if(bevel) quad(out,edge[i],edge[j],face[j],face[i])
      if(i>0 && j) out.push(...face[0],...face[i],...face[j],...back[0],...back[j],...back[i])
    }
    return place(surface(out),m,0,0,0)
  }
  function block(m,x,y,z,w,h,d) {
    const a = w/2, b = h/2, r = Math.min(.23,a*.36,b*.44) * (.5+rand()*.5)
    const p = [[-a+r,-b],[a-r*.65,-b],[a,-b+r],[a,b-r*.66],[a-r,b],[-a+r*.72,b],[-a,b-r],[-a,-b+r*.6]]
    return solid(m,p.map(([u,v])=>[u+x,v+y]),z-d/2,z+d/2,r*.38)
  }
  // Voussoirs meet along radial joints. A deeper continuous intrados closes the seams.
  function arch(x,y,r,w,rear,front,count,palette,keystone=false) {
    const point = (i,radius)=>[x+radius*Math.cos(i*pi/count),y+radius*Math.sin(i*pi/count)]
    for(let i=0;i<count;i++) {
      const key = keystone && i===(count-1)/2
      const a = i+.009, b = i+.991, outer = r+w+(key ? .29 : 0)
      solid(key?pick(trim):pick(palette),[point(a,r),point(a,outer),point(b,outer),point(b,r)],rear,front+(key ? .26 : rand()*.035))
    }
  }
  function lozenge(x,y,z,w,h,m) {
    solid(m,[[x,y-h],[x+w,y],[x,y+h],[x-w,y]],z,z+.055)
  }
  function doorway(x) {
    const spring = 5.25
    // Fill every spandrel to the roof line, with curved soffits over the walkable opening.
    for(let i=0;i<19;i++) {
      const p = t=>[x+4.01*Math.cos(t*pi/19),spring+4.01*Math.sin(t*pi/19)]
      const a=p(i), b=p(i+1)
      solid(mortar,[b,a,[a[0],11.68],[b[0],11.68]],-3,.01)
    }
    for(const sign of [-1,1]) {
      const j = x+sign*4.53
      for(let i=0;i<6;i++) block(pick(trim),j,(i+.5)*.875,.19,1.03,.86,1.23)
      block(pick(ash),x+sign*4.9,.49,.45,1.77,.99,1.6)
      block(pick(trim),x+sign*4.88,5.09,.5,1.73,.45,1.78)
      box(bronze,j,4.72,.82,1.04,.16,.23)
      box(patina,x+sign*5.21,2.9,.55,.24,3.5,.46)
      for(let i=0;i<3;i++) lozenge(j,1.95+i*.86,.83,.14,.28,i===1?jade:bronze)
    }
    arch(x,spring,4.01,1.8,-.22,.38,21,ash)
    arch(x,spring,4.01,1.01,-.3,.98,17,trim,true)
    arch(x,spring,5.05,.14,.34,.84,23,[bronze])
    arch(x,spring,5.21,.44,.3,.64,23,stone)
    lozenge(x,10.05,1.25,.41,.69,bronze)
    lozenge(x,10.05,1.31,.23,.46,jade)
    for(const s of [-1,1]) {
      for(let row=0;row<3;row++) {
        const start = Math.sqrt(Math.max(0,5.65**2-(row*1.43+1.94)**2))
        if(start<3.95) box(pick(ash),x+s*(start+4)*.5,7.9+row*1.43,.08,4-start,1.39,.19)
      }
    }
    // Repeated vault ribs expose a section of the side passage from high cameras.
    box(dark,x,-.27,-6.5,8.6,.46,13)
    for(let i=0;i<7;i++) {
      const z = -(i+.5)*13/7, m=passage[Math.min(i,6-i)]
      for(let j=-2;j<2;j++) box(m,x+2*j+1,-.12,z,1.98,.233,13/7-.021)
      for(const s of [-1,1]) {
        box(m,x+s*5.15,2.83,z,2.3,5.76,13/7+.008)
        box(i<2?dark:cap,x+s*5.15,5.8,z,2.36,.22,13/7+.012)
        box(m,x+s*4.26,.59,z,.52,1.15,13/7-.02)
        if(i%3===0) box(m,x+s*4.54,4.94,z,1.08,.56,1.04)
      }
      if(i===3 || i===6) arch(x,spring,4.01,.78,z-.48,z+.48,15,[m])
    }
  }
  function ossuary(x) {
    const y = 5.18
    box(dark,x,3.17,.32,4.48,4.1,.21)
    const fan=[[x-2.24,y],[x+2.24,y]]
    for(let i=1;i<15;i++) fan.push([x+2.24*Math.cos(i*pi/15),y+2.24*Math.sin(i*pi/15)])
    solid(dark,fan,.23,.43)
    arch(x,y,2.2,.71,.18,.93,13,stone,true)
    arch(x,y,1.96,.2,.37,.66,13,[patina])
    arch(x,y,2.92,.17,.13,.56,15,trim)
    for(const s of [-1,1]) {
      for(let i=0;i<4;i++) block(pick(stone),x+s*2.55,1.66+i,.56,.74,.97,.8)
      block(pick(trim),x+s*2.55,5.07,.59,1,.35,1)
      box(patina,x+s*2.06,3.06,.52,.18,3.9,.26)
      for(let i=0;i<3;i++) {
        const u=x+s*(.82+i*.37)
        box(mortar,u,3.88,.48,.15,5.3-i*.35,.14)
      }
    }
    block(pick(trim),x,1.33,.88,5.36,.43,1.53)
    block(pick(ash),x,1.77,.99,2.08,.48,1.46)
    // Lidded funerary amphora beneath a small inlaid aureole.
    drum(bronze,x,2.19,1.04,.59,.83,.36)
    drum(patina,x,2.97,1.04,.94,.49,1.34,12)
    drum(bronze,x,3.67,1.04,.95,.96,.14,12)
    drum(patina,x,3.95,1.04,.52,.95,.43,12)
    drum(gold,x,4.28,1.04,.68,.55,.21,12)
    drum(bronze,x,4.5,1.04,.18,.7,.31,12)
    lozenge(x,3.12,1.92,.23,.37,bronze)
    for(const s of [-1,1]) place(new T.TorusGeometry(.34,.075,5,10),bronze,x+s*.91,3.36,1.04).scale.y=1.41
    place(new T.TorusGeometry(.81,.068,5,20),bronze,x,5.79,.55)
    lozenge(x,5.79,.59,.44,.99,bronze)
    lozenge(x,5.79,.65,.21,.61,jade)
  }
  function banner(x,y,z) {
    box(bronze,x,y,z,2.98,.12,.14)
    for(const s of [-1,1]) drum(gold,x+s*1.42,y,z,.13,.13,.26)
    const len=4.6+rand()*1.3, pts=[]
    for(let i=0;i<=16;i++) {
      const u=i/8-1
      pts.push([[x+u*1.16,y-.02,z+.08*Math.cos(u*10)],[x+u*1.19,y-len+.68*Math.abs(u)+rand()*.44,z+.13*Math.cos(u*10)+.08]])
    }
    for(let i=0;i<16;i++) {
      const p=[]
      quad(p,pts[i][1],pts[i+1][1],pts[i+1][0],pts[i][0])
      const m=i===1||i===14?seam:silk
      m.side=T.DoubleSide
      place(surface(p),m,0,0,0)
    }
    lozenge(x,y-2.05,z+.23,.56,1.44,seam)
    lozenge(x,y-2.05,z+.3,.39,1.07,silk)
    lozenge(x,y-2.05,z+.37,.14,.53,seam)
  }
  function support(x) {
    for(let i=0;i<9;i++) block(pick(ash),x,.6+1.2*i,.58,1.74,1.19,1.52+rand()*.21)
    for(const [y,w,h,d] of [[.5,2.66,1,2.1],[1.14,2.31,.29,1.89],[1.49,2.09,.41,1.7],[8.83,2,.48,1.68],[9.37,2.43,.6,1.99],[10.03,2.83,.71,2.21]])
      block(pick(trim),x,y,d*.5-.14,w,h,d)
    box(bronze,x,8.5,.89,1.89,.21,1.28)
    for(const s of [-1,1]) box(patina,x+s*.63,5,1.39,.13,6.51,.19)
    banner(x,8.27,1.64)
  }
  function buildWall(side) {
    group=new T.Group()
    group.name=side===1?'east':'west'
    group.position.x=side*25
    group.rotation.y=-side*pi/2
    root.add(group)
    for(const [left,right] of [[-35,-18],[-10,10],[18,35]]) {
      const width=right-left
      box(mortar,left+width/2,5.8,-1.56,width,11.72,2.88)
      for(let row=0;row<11;row++) {
        let a=left
        while(a<right) {
          let b=a+1.84+rand()*1.15
          if(b>right-1.23) b=right
          const depth=.46+rand()*.17
          block(pick(row<2?ash:stone),(a+b)/2,row*1.04+.52,depth/2-.32,b-a-.031,1.012,depth)
          a=b
        }
      }
      for(const [y,h,d] of [[.47,1.01,1.12],[1.11,.32,.94],[9.86,.25,.72],[10.39,.79,1.03],[11.02,.53,1.31]]) {
        const n=Math.ceil(width/3.15)
        for(let i=0;i<n;i++) {
          const x=left+(i+.5)*width/n
          block(pick(h>.8?ash:trim),x,y,d/2-.21,width/n-.025,h,d)
        }
      }
      for(let x=left+.46;x<right;x+=.89) box(pick(ash),x,9.61,.36,.39,.37,.52)
    }
    for(const x of [-14,14]) doorway(x)
    for(const x of [-26.52,-4.44,4.44,26.52]) ossuary(x)
    for(const x of [-33.3,-21.09,0,21.09,33.3]) support(x)
    box(cap,0,11.65,-1.22,70,.31,3.61)
    for(let i=0;i<32;i++) {
      const x=(i+.5)*70/32-35
      block(rand()<.22?mortar:dark,x,11.82+rand()*.07,-1.06,70/32-.027,.56+rand()*.28,3.82)
      if(rand()<.36) {
        for(let j=0;j<8;j++) {
          const v=x+rand()*1.74-.87
          chip(pick(moss),v,11.27+rand()*.36,1.09,.32+rand()*.35,.18,.36)
          const len=.24+rand()**2*2.14
          drum(pick(moss),v,11.39-len/2,1.22,.12,.006,len,5)
        }
      }
    }
    for(const x of [-30.4,-22.74,7.95,30.68]) {
      for(let j=0;j<16;j++) {
        const f=rand()**2
        chip(pick(ash),x+rand()*2.45-1.22,.25+f*.3,.9+rand()*1.81,.19+f,.13+f*.81,.17+f*.62)
      }
      for(let j=0;j<9;j++) chip(pick(moss),x+rand()*2-.95,.1,1.1+rand()*1.86,.41,.18,.42)
    }
  }
  function column(side,z,ruined) {
    group=new T.Group()
    group.name='pillar'
    group.position.set(side*16,0,z)
    root.add(group)
    const ring=(y,h,r,s,m,n=8)=>drum(m,0,y,0,r,s,h,n)
    ring(.23,.5,1.55,1.66,pick(ash))
    ring(.59,.25,1.47,1.51,pick(trim))
    ring(.87,.31,1.14,1.41,pick(stone))
    ring(1.11,.18,1.11,1.18,bronze)
    ring(1.33,.28,1.03,1.12,pick(trim))
    const count=ruined?2:5
    for(let i=0;i<count;i++) {
      ring(1.92+i*.88,.884,.946-i*.021,.968-i*.021,pick(stone))
      ring(1.51+i*.88,.06,.97-i*.021,.97-i*.021,pick(ash))
    }
    const length=count*.88
    for(let i=0;i<8;i++) {
      const theta=i*pi/4, s=Math.sin(theta), c=Math.cos(theta)
      const rib=box(i%2?pick(trim):patina,s*.842,1.48+length/2,c*.842,.177,length,.103)
      rib.rotation.order='YXZ'
      rib.rotation.set(-.021,theta,0)
    }
    if(ruined) {
      for(let i=0;i<11;i++) chip(pick(stone),rand()-.5,3.21,rand()-.5,.37,.21+rand()*.39,.42)
      for(let i=0;i<14;i++) {
        const a=rand()*pi*2,r=1.3+rand()*1.34
        chip(pick(stone),Math.sin(a)*r,.12,Math.cos(a)*r,.17+rand()*.44,.12+rand()*.31,.31)
      }
      return
    }
    ring(5.92,.18,1,1.01,bronze)
    ring(6.11,.23,1.18,1,pick(trim))
    ring(6.41,.39,1.27,1.15,patina)
    ring(6.7,.23,1.4,1.29,bronze)
    ring(6.91,.22,1.48,1.41,pick(trim))
    ring(7.08,.13,1.24,1.31,dark)
    ring(7.18,.13,.72,.89,bronze)
    ring(7.29,.14,.45,.56,jade)
    for(let i=0;i<8;i++) {
      const theta=i*pi/4,s=Math.sin(theta),c=Math.cos(theta)
      const petal=solid(i%2?bronze:gold,[[-.28,6.78],[0,6.13],[.28,6.78],[.17,7.38],[0,7.91],[-.17,7.38]],1.19,1.34)
      petal.rotation.y=theta
      const gem=place(new T.OctahedronGeometry(1),jade,s*1.36,6.81,c*1.36,.13,.25,.13)
      gem.rotation.y=theta
    }
  }
  for(const side of [-1,1]) {
    buildWall(side)
    for(const z of [-26,-13,0,13,26]) column(side,z,side===1?z===13:z===-26)
  }
  // Continue the nave's hanging seals onto the two plain south gate cheeks.
  // Use the gate's existing camera cutaway. Leave its full 14.05-unit gap open.
  group=new T.Group()
  group.name='south'
  group.position.z=35
  group.rotation.y=pi
  root.add(group)
  for(const side of [-1,1]){
    const x=side*9.1
    box(ash[0],x,5,.08,3.4,10,.24)
    for(const offset of [-1.54,1.54]){
      box(trim[1],x+offset,5.04,.25,.22,9.34,.28)
      box(bronze,x+offset,5.04,.41,.068,9.34,.067)
    }
    for(const y of [.52,9.6]){
      box(trim[0],x,y,.24,3.78,.54,.53)
      box(bronze,x,y+.17,.53,3.72,.096,.09)
    }
    banner(x,8.85,.49)
  }
}

