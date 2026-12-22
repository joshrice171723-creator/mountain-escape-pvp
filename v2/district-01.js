// Briar Vale. Survey coordinates are X,Z. Kit coordinates are X,Y,Z.
const oak = 0x734129, end = 0xa66a39, iron = 0x423939
const timber = [0x9a6034,0xb87944,0x925332,0xae7042,0x935936]
const lime = [0xb5a487,0x958878,0xa79b85,0x81776c,0xbaac92,0x9e8e75]

export function buildSites(d, kit) {
  const sites = d.survey.construction.structures
  lookout(sites.find(s => s.id === 'A'), kit, d.routes[0])
  ruin(sites.find(s => s.id === 'B'), kit)
  cart(sites.find(s => s.id === 'C'), kit)
}

function lookout(s, kit, route) {
  const {box, beam} = kit
  const [w,n,e,b] = s.bounds_XZ, y = s.pad_Y, deck = s.top_Y - 1.2
  const [gate] = s.opening_XZ, half = s.face_cut_width / 2
  // Local horizontal distance on each face. Keep all trim inside the survey edge.
  function face(vertical, fixed, start, stop, sill) {
    const span = stop-start, bays = Math.ceil(span/3.8)
    const point = (a,h) => vertical ? [fixed,y+h,a] : [a,y+h,fixed]
    function block(a,h,length,height,depth,color) {
      box(...point(a,h),vertical ? depth : length,height,vertical ? length : depth,color)
    }
    const front = !vertical && fixed===b-.3
    const base = sill ? s.clear_height : -.8
    for(let i=0; i<=bays; i++) {
      const a = start+.29+(span-.58)*i/bays
      block(a,(base+16)/2,.48,16-base,.48,oak)
      for(const h of [4.4,9.5,14.4,15.8]) block(a,h,.55,.17,.56,iron)
      block(a,15.91,.58,.18,.59,end)
    }
    if(!sill) {
      block((start+stop)/2,1.25,span,4.1,front ? .33 : .46,0x706355)
      for(let row=0; row<7; row++) {
        const count = Math.ceil(span/1.45)+row%2, size = span/count
        for(let i=0; i<count; i++)
          block(start+size*(i+.5),-.5+row*.59,size-.028,.565,(front ? .36 : .56)+.016*((i+row)%3),lime[(i*5+row*3)%6])
      }
    }
    for(const h of [4.18,9.11,14.17,15.26,15.89]) {
      const rail = h>15
      block((start+stop)/2,h,span,rail ? .21 : .36,rail ? .34 : .55,rail?end:oak)
    }
    for(let i=0; i<bays; i++) {
      const a=start+.29+(span-.58)*i/bays, c=a+(span-.58)/bays
      for(const h of [4.3,9.23]) {
        beam(point(i%2?a:c,h),point(i%2?c:a,h+4.85),.17,end)
      }
      for(let j=1; j<=3; j++) block(a+(c-a)*j/4,15.4,.12,1.1,.15,oak)
    }
  }
  face(false,n+.3,w,e,false)
  face(true,w+.3,n+.6,b-.6,false)
  face(true,e-.3,n+.6,b-.6,false)
  face(false,b-.3,w,gate-half,false)
  face(false,b-.3,gate+half,e,false)
  face(false,b-.3,gate-half,gate+half,true)
  makeStairs(s,kit,deck)
  foregate(s,kit,route)
}

export const stairs = {
  xMin:-136.4, xMax:-133.2, zNorth:-50.4, zSouth:-44.04,
  startLane:'west', startDirection:'north', flights:6, padY:5.9, deckY:20.7
}

function makeStairs(s,{box,beam},deck) {
  const [w,n,e,b]=s.bounds_XZ, x=w+s.thickness, z=n+s.thickness
  const rise=(deck-s.pad_Y)/stairs.flights, head=z+1.5, foot=head+3.36, edge=x+3.2
  function boards(left,right,front,back,h) {
    const count=Math.ceil((back-front)/.42), width=(back-front)/count
    for(let i=0;i<count;i++)
      box((left+right)/2,h-.125,front+(i+.5)*width,right-left,.25,width-.009,timber[i%5])
  }
  function rail(x1,z1,h1,x2,z2,h2) {
    for(const [a,c,h] of [[x1,z1,h1],[x2,z2,h2]])
      box(a,h+.6,c,.13,1.2,.13,oak)
    for(const h of [.55,1.12]) beam([x1,h1+h,z1],[x2,h2+h,z2],.075,end)
  }
  boards(edge,e-.6,z,b-.6,deck)
  boards(x,edge,foot+1.5,b-.6,deck)
  boards(x,edge,foot,foot+1.5,s.pad_Y)
  for(let i=0;i<stairs.flights;i++) {
    const north=i%2===0, a=north?foot:head, c=north?head:foot
    const center=x+(north ? .75 : 2.45), low=s.pad_Y+i*rise, high=low+rise
    for(let j=0;j<12;j++) {
      const h=low+(j+1)*rise/13
      box(center,h-.11,a+(j+.5)*(c-a)/12,1.5,.22,.28,timber[(i+j)%5])
    }
    for(const side of [-.66,.66])
      beam([center+side,low-.13,a],[center+side,high-.13,c],.11,oak)
    boards(x,edge,north?z:foot,north?head:foot+1.5,high)
    rail(x+1.6,a,low,x+1.6,c,high)
    if(!north) rail(edge-.075,head,low,edge-.075,foot,high)
    if(north) rail(edge-.075,z,high,edge-.075,head,high)
    else if(i<5) {
      rail(edge-.075,foot,high,edge-.075,foot+1.43,high)
      rail(x,foot+1.43,high,edge-.075,foot+1.43,high)
    }
  }
  rail(edge+.075,z,deck,edge+.075,foot,deck)
  rail(x,foot+.075,deck,x+1.6,foot+.075,deck)
  for(const a of [x+.1,edge-.1]) for(const c of [z+.1,foot+1.4])
    box(a,(s.pad_Y+deck)/2,c,.2,deck-s.pad_Y,.2,oak)
}

function ruin(s,{box,rock}) {
  const [w,n,e,b]=s.bounds_XZ, mid=(n+b)/2, y=s.pad_Y
  const heights=[3,3,2.55,2.1,2.55,2.1,1.65,1.65,1.2,.75,.55]
  const width=(e-w)/heights.length
  box((w+e)/2,y-.125,mid,e-w,.25,b-n,0x6e6154)
  heights.forEach((height,i)=>{
    const x=w+(i+.5)*width, rows=Math.ceil(height/.56), step=height/rows
    box(x,y+height/2-.05,mid,width,height-.1,2.54,0x756a58)
    for(let row=0;row<rows;row++) {
      const split=row%2 ? .66 : 1.36
      for(const side of [-1,1]) {
        let left=x-width/2
        for(const size of [split,width-split]) {
          box(left+size/2,y+(row+.5)*step-.01,mid+side*1.05,size-.025,step-.02,.82+.04*((row+i)%3),lime[(i*3+row+side+1+(size===split?2:0))%6])
          left+=size
        }
      }
    }
    box(x,y+height-.105,mid,width-.04,.21,1.45,lime[(i+3)%6])
    for(const side of [-1,1]) rock(x+side*.44,y+height-.22,mid,.38,.21,.53,0x797039)
  })
}

function cart(s,{box,beam,rock}) {
  const [w,n,e,b]=s.bounds_XZ, x=(w+e)/2, z=(n+b)/2, y=s.pad_Y
  const coal=0x342a28, burnt=0x513729, rust=0x76452c
  box(x,y+.04,z,e-w,.58,1.6,coal)
  for(const side of [-1,1]) {
    box(x,y+.46,z+side*.74,5.97,.21,.23,burnt)
    beam([w+.1,y+.34,z+side*.5],[e-.42,y+.65,z+side*.8],.1,oak)
    for(let j=0;j<3;j++)
      box(x+.16,y+.99+j*.27,z+side*.97,5.58-j*.46,.21,.15,[burnt,coal,oak][j])
    for(let j=0;j<5;j++) {
      const h=[.85,1.04,.66,1.18,1.04][j]
      box(w+.72+j*1.15,y+.82+h/2,z+side*1.03,.16,h,.15,coal)
    }
  }
  for(let j=0;j<11;j++) box(x,y+.74,z+(j-5)*.18,6,.18,.175,j%2?burnt:coal)
  for(const a of [x-1.75,x+1.75]) {
    beam([a,y+.71,n+.03],[a,y+.71,b-.03],.135,iron)
    for(const side of [-1,1]) {
      const c=z+side*1.29
      const rim=t=>[a+.63*Math.cos(t),y+.71+.63*Math.sin(t),c]
      for(let j=0;j<16;j++) {
        const t=j*Math.PI/8
        beam(rim(t),rim(t+Math.PI/8),.08,j%3?iron:rust)
        if(j%2===0) beam([a,y+.71,c],rim(t),.045,burnt)
      }
      beam([a,y+.71,c-side*.11],[a,y+.71,c+side*.2],.19,rust)
    }
  }
  for(let j=0;j<8;j++) rock(w+.74+j*.61,y+.92,z+.32*Math.sin(j*4),.48,.3+(j%3)*.11,.51,j%2?coal:0x625853)
}



// The field sign is a split gold antler on a blue wool pennant.
// All fittings are recessed behind the south face, outside the measured cut.
function foregate(s,{box,beam,rock,triangle,ground},route) {
  const [gate,z]=s.opening_XZ, half=s.face_cut_width/2, y=s.pad_Y
  const gold=0xe8b451, bronze=0xad6d31, pale=0xd9c6a0, bark=0x4a2b1e
  const blue=0x1d4664, rope=0xb68753, coal=0x30292b
  const signs=[-1,1]
  const p=(x,h,d)=>[x,y+h,z-d]
  const band=(x,h,a,b,d,c)=>box(x,y+h,z-d/2,a,b,d,c)
  for(const side of signs) {
    const edge=gate+side*half, x=edge+side*1.53
    // Broad lime courses, carved jambs, saddle stones and bolted oak stiles.
    for(const h of [.24,3.34,3.71]){
      band(x,h,3.025,.28,.593,h===3.34?0x7c604e:pale)
    }
    for(const offset of [.36,2.66]){
      const a=edge+side*offset
      for(let j=0;j<5;j++){
        const h=.63+j*.555
        box(a,y+h,z-.283,j%2 ? .67 : .57,.53,.54,lime[(j+2)%6])
      }
      box(a,y+2.14,z-.18,.36,3.84,.331,bark)
      box(a,y+2.14,z-.089,.228,3.72,.165,end)
      for(const h of [.45,1.09,2.81,3.5,4.22]){
        box(a,y+h,z-.112,.5,.18,.216,coal)
        for(const dx of [-.135,.135]) rock(a+dx,y+h,z-.021,.042,.044,.02,gold)
      }
    }
    band(x,3.95,3.02,.26,.55,bark)
    band(x,3.82,2.94,.085,.59,bronze)
    // A deep V-shaped hem, stitched edges and alternating raised folds.
    const cloth=(u,h)=>p(x+u,h,.052+.016*Math.cos(u*14))
    for(let j=0;j<8;j++){
      const a=-.825+j*.20625,b=a+.20625
      const hem=u=>.75+.7*Math.abs(u)
      const low=cloth(a,hem(a)),high=cloth(a,3.47)
      const next=cloth(b,hem(b)),cap=cloth(b,3.47)
      const c=j===0||j===7?gold:[0x204e6b,blue,0x265876][j%3]
      triangle(low,next,cap,c)
      triangle(low,cap,high,c)
      beam(low,next,.022,gold)
    }
    const mark=(u,h)=>p(x+u,h,.021)
    for(const d of signs){
      const line=[[0,1.52],[.23,1.95],[.25,2.29],[.49,2.62],[.53,2.97]]
      for(let j=1;j<line.length;j++){
        const [a,b]=line[j-1],[c,f]=line[j]
        triangle(mark(a*d,b),mark(c*d,f),mark((a+.095)*d,b-.03),gold)
        triangle(mark(c*d,f),mark((c+.052)*d,f-.025),mark((a+.095)*d,b-.03),gold)
      }
      triangle(mark(d*.29,2.28),mark(d*.13,2.78),mark(d*.36,2.46),pale)
      triangle(mark(0,1.47),mark(.44*d,1.93),mark(.14*d,1.76),gold)
    }
    rock(x,y+2.93,z-.023,.106,.144,.022,gold)
    beam(p(x-.98,3.5,.055),p(x+.98,3.5,.055),.051,bronze)
    // Lanterns in iron cradles, one on each timber reveal.
    const a=edge+side*.36
    for(const h of [1.85,2.43]) box(a,y+h,z-.146,.46,.099,.285,coal)
    box(a,y+2.14,z-.098,.333,.51,.177,0xff932a)
    box(a,y+2.14,z-.038,.218,.445,.07,0xffdf72)
    for(const d of signs) box(a+d*.153,y+2.14,z-.034,.034,.55,.065,coal)
    for(let j=0;j<3;j++) box(a,y+2.51+.068*j,z-.14,.44-j*.113,.072,.27-j*.055,bronze)
    // Trailing briar sprigs descend from the cap and emerge from lime joints.
    for(let k=0;k<4;k++){
      const base=edge+side*(k===3?1.98:2.26+k*.275)
      let prev=p(base,3.88,.075)
      for(let i=0;i<7+k*2;i++){
        const h=3.79-i*.159, u=base+.126*Math.sin(.82*i+k)
        const next=p(u,h,.063)
        beam(prev,next,.025,0x414725)
        const dir=i%2?1:-1
        triangle(next,p(u+.22*dir,h-.051,.028),p(u+.17*dir,h-.23,.045),
          [0x667234,0x899346,0x525c2e,0xabb353][(i+k)%4])
        if(i%5===2) rock(u,y+h,z-.04,.052,.065,.037,0xc94426)
        prev=next
      }
    }
  }
  // Tie beam and scarf joints sit above the four-unit clear height.
  const span=2*half
  box(gate,y+4.36,z-.3,span,.7,.567,bark)
  for(let j=0;j<3;j++) box(gate,y+4.135+j*.213,z-.069,span-.035,.193,.13,timber[j])
  for(const side of signs){
    const a=gate+side*(half-.47)
    beam(p(a,4.62,.27),p(a-side*1.94,6.3,.27),.209,oak)
    for(const x of [a,a-side*1.15]){
      box(x,y+4.39,z-.068,.26,.74,.13,coal)
      for(const h of [4.17,4.59]) rock(x,y+h,z-.027,.056,.056,.027,bronze)
    }
    let prev=p(a,5.8,.127)
    for(let j=1;j<=12;j++){
      const t=j/12, pt=p(a+(gate-a)*t,5.8-.49*t-.78*Math.sin(Math.PI*t),.127)
      beam(prev,pt,.046,rope)
      prev=pt
    }
  }
  for(let j=0;j<4;j++) box(gate,y+4.11+.205*j,z-.102,1.45-.19*j,.2,.2,j%2?bronze:gold)



  // Irregular, chamfered limestone setts follow the actual ground. The last
  // few rows break up into wheel-polished stones along the surveyed bend.
  const floor=(x,v)=>(ground(x,v)??y)
  function sett(x,v,dx,dz,width,length,c,h){
    const corner=(u,t)=>[x+dx*t-dz*u,v+dz*t+dx*u]
    const top=(u,t)=>{
      const [a,b]=corner(u*width,t*length)
      return [a,floor(a,b)+h,b]
    }
    const rim=[[-.38,-.5],[.49,-.46],[.5,.35],[.37,.5],[-.485,.47],[-.5,-.32]]
    const verts=rim.map(([u,t])=>top(u,t))
    const center=top(0,0)
    for(let i=0;i<6;i++){
      const a=verts[i],b=verts[(i+1)%6], low=q=>[q[0],q[1]-.114,q[2]]
      triangle(center,a,b,c)
      triangle(a,b,low(a),0x72604f)
      triangle(low(b),b,low(a),0x72604f)
    }
  }
  const paving=[0xbba68a,0xc2ae91,0xa99680,0x988574,0xad997f,0xc7b696]
  for(let j=0;j<11;j++){
    const count=8+j%2, dx=7.82/count, v=z-4.2+j*.605
    for(let i=0;i<count;i++){
      const k=i*31+j*17
      if(j>8&&(k%5<j-8||i===0||i===count-1)) continue
      const x=gate-3.91+(i+.5)*dx
      sett(x,v,0,1,dx-.019,.595,paving[k%6],.079+.007*(k%3))
    }
  }
  const pts=route.points_XZ
  for(let i=pts.length-1;i>=pts.length-2;i--){
    const [x0,v0]=pts[i], [x1,v1]=pts[i-1], len=Math.hypot(x1-x0,v1-v0)
    const dx=(x1-x0)/len,dz=(v1-v0)/len
    for(let j=0;j<Math.min(21,len/.63);j++){
      for(const side of signs){
        const t=(j+.24)*.63, off=side*(route.width/2+.025+.09*Math.sin(j*4))
        const x=x0+dx*t-dz*off,v=v0+dz*t+dx*off
        if(v<z+1.95||j%7===4) continue
        sett(x,v,dx,dz,.29+.085*Math.cos(j*5),.48+.075*Math.sin(j),lime[j%6],.062)
        if(j%3) rock(x-dz*side*.29,floor(x,v)+.04,v+dx*side*.29,.095,.065,.14,0x7c604e)
      }
    }
  }
  // Low plants occupy only the outside of each jamb, away from the turn.
  for(const side of signs) for(let i=0;i<11;i++){
    const a=gate+side*(half+1.28+i*.159), v=z+.17+.21*(1+Math.cos(i*9))
    const h=floor(a,v)
    rock(a,h+.08,v,.24,.16,.19,lime[i%6])
    for(let j=0;j<5;j++){
      const t=i+j*2.4, u=Math.cos(t), r=Math.sin(t)
      triangle([a-.08*r,h,v+.08*u],[a+.08*r,h,v-.08*u],
        [a+.31*u,h+.32+.35*Math.abs(r),v+.31*r],[0x546632,0x819242,0xa1a953][j%3])
    }
  }
}

