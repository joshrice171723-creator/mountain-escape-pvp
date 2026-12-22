// Sunspire Castle. The north moat extends 16 u beyond Broken Tor's district boundary.
const outer = [142,-688,238,-592], curtain = [163.5,-666.5,216.5,-613.5]
const keep = [178.5,-657,201.5,-641]
const bank = 6, bed = 3, water = 5.5, hearth = 6.1
const gate = 190, span = 8, open = -Infinity
const sides = [-1,1]
const blocks = [0xa99178,0xb6a28e,0xc3af95,0x968979,0xb19d83,0x998b82]
const oak = [0x945c34,0xac7547,0x925936,0x79482f]
const tile = [0xa94428,0xba5530,0x8e3e28,0xb2492c]
const shade = 0x6d615d, limestone = 0xe2c79b, rust = 0x773527
const iron = 0x393842, gold = 0xeaae42, crimson = 0xa51d2d

const inside = ([w,n,e,s],x,z) => x>=w && x<=e && z>=n && z<=s
const onBridge = (x,z) => Math.abs(x-gate)<=span/2 && z>=curtain[3] && z<=outer[3]

export function moatWet(x,z) {
  return inside(outer,x,z) && !inside(curtain,x,z) && !onBridge(x,z)
}

// The visual bed stays submerged under the timber deck. Movement uses the deck height.
export function castleBed(x,z) {
  if (!inside(outer,x,z)) return null
  if (!inside(curtain,x,z)) return bed
  return inside(keep,x,z) ? hearth : bank
}

export function castleFloor(x,z) {
  return onBridge(x,z) ? bank : castleBed(x,z)
}

function parapet(i,count) {
  return i===0 || i===count-1 || i%2===0 ? 15 : 13.74
}

function roofY(x) {
  const u = Math.abs(x-gate)/11.5
  return 24.1-4.8*u
}

// Ground-level cover. The vaulted shell and gate arch do not project onto the aisle.
export function siteTop(p,x,z) {
  const [w,n,e,s] = p.bounds_XZ
  if (!inside(p.bounds_XZ,x,z)) return open
  const dx = Math.abs(x-gate)
  if (p.kind==='moat') {
    if (z<=curtain[3] || dx<=4 || dx>4.4) return open
    const t = (z-curtain[3])/(s-curtain[3])
    const post = Math.abs(t*5-Math.round(t*5))*(s-curtain[3])/5
    return post<=.2 ? 7.46 : 7.08
  }
  const south = z>=s-p.thickness, north = z<=n+p.thickness
  if (south && dx<=p.face_cut_width/2) return open
  if (!(north || south || x<=w+p.thickness || x>=e-p.thickness)) return open
  if (p.kind==='room') return roofY(x)
  if (south && dx<=6.5) return 15
  const count = north || south ? 35 : 33
  const f = north || south ? (x-w)/(e-w) : (z-n-1)/(s-n-2)
  return parapet(Math.min(count-1,Math.floor(count*f)),count)
}

function moat({box,beam,triangle}) {
  const [w,n,e,s] = outer, [a,b,c,d] = curtain
  const length = s-d
  // Clay faces run to the surveyed bed. The four water panels meet edge to edge.
  function pool(l,r,back,front) {
    const point = (x,z) => [x,water,z]
    const A=point(l,back), B=point(r,back), C=point(r,front), D=point(l,front)
    triangle(A,D,B,0x226d76)
    triangle(B,D,C,0x216873)
    for (let j=0;j<6;j++) for (let i=0;i<Math.ceil((r-l)/4);i++) {
      const u=l+1+(i*4.23+j*1.93)%(r-l-2)
      const v=back+1+((i*1.48+j*3.63)%(front-back-2))
      box(u,water+.008,v,.48+.37*((i+j)%3),.012,.057,(i+j)%3 ? 0x39898c : 0x6bb3af)
    }
  }
  pool(w,e,n,b);pool(w,e,d,s);pool(w,a,b,d);pool(c,e,b,d)
  for (const [l,back,r,front] of [outer,curtain]) {
    const outerBank=l===w
    for (const sign of sides) {
      const x=sign<0 ? l : r, z=sign<0 ? back : front
      const offset=(outerBank ? -1 : 1)*sign
      box(x+offset*.09,4.5,(back+front)/2,.18,3,front-back,0x845338)
      box((l+r)/2,4.5,z+offset*.09,r-l,3,.18,0x845338)
      box(x+offset*.115,5.79,(back+front)/2,.23,.42,front-back,shade)
      box((l+r)/2,5.79,z+offset*.115,r-l,.42,.23,shade)
    }
  }
  // Continuous, flush 0.4 u oak deck. Keep the two guard rails outside the 8 u cut.
  const pitch=length/48
  for (let i=0;i<48;i++) {
    const z=d+(i+.5)*pitch
    box(gate,bank-.2,z,span,.4,pitch,oak[(i*3+Math.floor(i/3))%4])
    if (i%2===0) for(const sign of sides)box(gate+sign*3.76,bank+.004,z,.095,.012,.095,iron)
  }
  for (const sign of sides) {
    const x=gate+sign*4.2
    box(gate+sign*3.7,5.44,d+length/2,.47,.32,length,oak[3])
    for(const z of [d+.3,s-.3])box(gate+sign*3.55,5.5,z,.86,.2,.6,shade)
    for (let i=0;i<=5;i++) {
      const z=d+i*length/5
      box(x,6.12,z,.4,2.32,.4,oak[3])
      box(x,7.37,z,.4,.18,.4,gold)
      box(x,6.79,z,.4,.15,.4,iron)
      if(i===5)continue
      const end=z+length/5
      for(const y of [6.43,7])beam([x,y,z],[x,y,end],.08,oak[1])
      beam([x,5.99,z],[x,6.97,end],.066,oak[0])
    }
  }
}

// Fill the reveal behind the projecting stone faces. The inset core seals mortar joints.
function courses(kit,side,axis,l,r,base,top) {
  const {box}=kit
  const block=(a,y,w,h,t,c)=>side ? box(axis,y,a,t,h,w,c) : box(a,y,axis,w,h,t,c)
  const rows=Math.ceil((top-base)/1.08), rise=(top-base)/rows
  const count=Math.ceil((r-l)/2.46), pitch=(r-l)/count
  block((l+r)/2,(base+top)/2,r-l,top-base,.78,shade)
  for(let j=0;j<rows;j++)for(let i=0;i<count+j%2;i++){
    const a=Math.max(l,l+(i-.5*(j%2))*pitch), b=Math.min(r,l+(i+1-.5*(j%2))*pitch)
    const k=(i*5+j*3+Math.floor(j/2))%6
    block((a+b)/2,base+(j+.5)*rise,b-a-.025,rise-.025,.98-.012*(k%3),blocks[k])
  }
  block((l+r)/2,base+.64,r-l,.28,1,blocks[3])
  block((l+r)/2,top-.18,r-l,.36,1,limestone)
}

function sun(kit,x,y,z,size) {
  const {beam,rock}=kit
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6
    const ray=d=>[x+Math.cos(a)*size*d,y+Math.sin(a)*size*d,z]
    beam(ray(.26),ray(i%2 ? .65 : 1),size*.047,gold)
  }
  rock(x,y,z,size*.36,size*.36,.09,0xffda67)
}

function standard(kit,x,top,z,width,h) {
  const {box,triangle}=kit, half=width/2
  box(x,top,z,width+.36,.11,.13,gold)
  for(let i=0;i<8;i++){
    const a=x-half+i*width/8, b=a+width/8, color=i%2 ? crimson : 0x8c1c2a
    const point=(u,v)=>[u,top-h*v,z+.04*Math.cos(8*Math.PI*(u-x)/width)]
    const hem=u=>point(u,1-.23*Math.abs((u-x)/half))
    triangle(point(a,0),hem(a),point(b,0),color)
    triangle(point(b,0),hem(a),hem(b),color)
  }
  sun(kit,x,top-.38*h,z+.09,width*.42)
}

function gateway(p,kit) {
  const {box,beam,triangle}=kit
  const south=p.bounds_XZ[3], castle=p.kind==='yard'
  const half=p.face_cut_width/2, spring=p.pad_Y+p.clear_height+.25
  const arch=castle?3.4:2.25, z=south-.5
  const high=castle?13.55:19.3
  // Stone fan over the rectangular clearance. The strip between the arch
  // and spandrel is solid, with a separate lighter facing on each voussoir.
  const arc=(i,dy,face)=>[gate+half*Math.cos(Math.PI*i/16),
    spring+dy+arch*Math.sin(Math.PI*i/16),face]
  for(let i=0;i<16;i++){
    for(const face of [south,south-1]){
      const a=arc(i,0,face), b=arc(i+1,0,face)
      const c=arc(i,.47,face), d=arc(i+1,.47,face)
      const l=[a[0],high,face], r=[b[0],high,face]
      triangle(a,b,c,i%2?limestone:blocks[2]);triangle(b,d,c,i%2?limestone:blocks[2])
      triangle(c,d,l,blocks[i%6]);triangle(l,d,r,blocks[i%6])
    }
    const a=arc(i,0,south), b=arc(i+1,0,south)
    const c=arc(i,0,south-1), d=arc(i+1,0,south-1)
    triangle(a,c,b,shade);triangle(b,c,d,shade)
  }
  for(const sign of sides){
    const x=gate+sign*(half+.37)
    for(let j=0;j<5;j++){
      const rise=(spring-p.pad_Y)/5
      box(x,p.pad_Y+(j+.5)*rise,z,.74,rise-.022,1,j%2?blocks[1]:limestone)
    }
    const stave=gate+sign*(half+.96)
    box(stave,spring-.86,south+.08,.15,1.31,.16,iron)
    beam([stave,spring-.6,south+.08],[stave,spring-.12,south+.4],.066,oak[2])
    kit.rock(stave,spring-.03,south+.4,.15,.22,.15,0xffb736)
  }
  if(castle){
    box(gate,14.175,z,8,1.25,.96,blocks[3])
    box(gate,14.9,z,8,.2,1,limestone)
    for(const sign of sides){
      const x=gate+sign*5.25
      box(x,14.1,z,2.5,1.8,1,blocks[3])
      box(x,14.86,z,2.5,.28,1,limestone)
      standard(kit,x,13.78,south+.1,1.99,4.88)
    }
    // Raised teeth stop above both standard approaches.
    for(let i=-6;i<=6;i++){
      const x=gate+i*.54, y=spring+.75+arch*Math.sqrt(1-((x-gate)/half)**2)
      box(x,y-.76,z,.12,1.52,.17,iron)
    }
    sun(kit,gate,14.11,south+.05,.68)
  }
}

function walls(p,kit) {
  const {box}=kit, [w,n,e,s]=p.bounds_XZ, castle=p.kind==='yard'
  const base=p.pad_Y-(castle ? .5 : .6), top=castle?13.55:19.3
  const half=p.face_cut_width/2
  for(let face=0;face<4;face++){
    const side=face>=2, axis=[n+.5,s-.5,w+.5,e-.5][face]
    const l=side?n+1:w, r=side?s-1:e
    if(face===1){
      courses(kit,false,axis,l,gate-half,base,top)
      courses(kit,false,axis,gate+half,r,base,top)
    }else courses(kit,side,axis,l,r,base,top)
    if(!castle)continue
    const count=side?33:35, pitch=(r-l)/count
    for(let i=0;i<count;i++){
      let a=l+i*pitch, b=a+pitch
      if(face===1){
        if(a>=gate-6.5 && b<=gate+6.5)continue
        if(a<gate-6.5)b=Math.min(b,gate-6.5)
        else a=Math.max(a,gate+6.5)
      }
      const high=parapet(i,count), mid=(a+b)/2
      const course=(y,h,c)=>side?box(axis,y,mid,1,h,b-a,c):box(mid,y,axis,b-a,h,1,c)
      course((top+high-.15)/2,high-top-.15,blocks[(i+face)%6])
      course(high-.075,.15,limestone)
    }
  }
  if (castle) {
    // Bonded corner quoins and a drafted plinth face break up the long curtain.
    for (const x of [w+.5,e-.5]) for (const z of [n+.5,s-.5]) {
      for(let i=0;i<7;i++){
        box(x,base+.56+i*1.13,z,1,1.08,1,i%2?blocks[2]:limestone)
      }
    }
    for(const sign of sides){
      const x=gate+sign*15.25
      box(x,6.51,s-.5,22.5,.92,1,blocks[3])
      box(x,7.03,s-.5,22.5,.12,1,limestone)
      standard(kit,gate+sign*20.45,12.95,s+.1,2.74,4.95)
    }
  }
  gateway(p,kit)
}

function vault(kit) {
  const {triangle,beam,box}=kit, [w,n,e,s]=keep
  // Single 0.4 shell with a tiled upper face, soffit and closed gable ends.
  for(const sign of sides){
    for(let j=0;j<12;j++) {
      const a=gate+sign*j*11.5/12, b=gate+sign*(j+1)*11.5/12
      for(const dy of [0,-.4]){
        const A=[a,roofY(a)+dy,n], B=[b,roofY(b)+dy,n]
        const C=[b,roofY(b)+dy,s], D=[a,roofY(a)+dy,s]
        const color=dy?blocks[2]:tile[j%4]
        triangle(A,B,C,color); triangle(A,C,D,color)
      }
      for(const z of [n,s]){
        const A=[a,roofY(a),z], B=[b,roofY(b),z]
        const C=[b,19.3,z], D=[a,19.3,z]
        triangle(A,B,D,blocks[j%6])
        if(j!==11)triangle(B,C,D,blocks[j%6])
      }
    }
    for(const z of [n+.06,s-.06]) {
      beam([gate,24,z],[gate+sign*11.42,19.21,z],.09,limestone)
      beam([gate,23.55,z],[gate+sign*10.75,19.05,z],.083,rust)
    }
    for(const x of [gate+sign*4.7,gate+sign*8.92]){
      // Deep blue blind lancets framed in limestone, with bronze mullions.
      box(x,14.86,s+.025,1.86,5.86,.08,limestone)
      box(x,14.86,s+.08,1.5,5.52,.05,0x283945)
      box(x,14.86,s+.12,.11,5.52,.065,gold)
      box(x,15.61,s+.12,1.55,.11,.065,gold)
      for(const side of sides)beam([x+side*.85,17.71,s+.075],[x,18.86,s+.075],.095,limestone)
    }
    standard(kit,gate+sign*3.22,15.64,s+.15,1.9,6.53)
    for(const z of [n+2,n+6,n+10,n+14]){
      const x=gate+sign*10.72
      beam([x,19.1,z],[gate,23.55,z],.15,shade)
    }
  }
  sun(kit,gate,20.74,s+.12,1.21)
}

export function buildSites(d,kit) {
  const {structures:[,rampart,hall],defense}=d.survey.construction
  moat(kit)
  walls(rampart,kit)
  walls(hall,kit)
  vault(kit)
  const [x,z]=defense.banner_XZ
  kit.flag(x,bank,z,7.8,crimson)
}
