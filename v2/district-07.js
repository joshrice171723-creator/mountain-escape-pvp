// Westwatch. The south gate is wider at the face to admit the oblique approach.
export const stairs = {
  xMin:-191.2, xMax:-188, zNorth:-394.2, zSouth:-387.84,
  startLane:'west', startDirection:'north', flights:8, padY:5.9, deckY:25.7,
  innerWidth:16.4, innerDepth:16.4
}

const stone = [0x807978,0x716e70,0x938a7f,0x7c7472,0x68656a,0x998e7b]
const cap = 0xb7a48a, mortar = 0x504d52, oak = 0x694530, worn = 0xaa7950
const cloth = 0x174f44, trim = 0xc79e55, ivory = 0xe6d1a3
const open = -Infinity

// The full-height western cheek screens the lower fork. Missing merlons
// are shorter than the intact ones but never leave a hole in the deck edge.
function crown(face,i) {
  if (face===2) return 1.2
  return [1.2,.56,1.14,.47,.68,1.2,.55,1.2,.52,.82,.49,1.2][(i+face*3)%12]
}

export function siteTop(p,x,z) {
  const [w,n,e,b] = p.bounds_XZ
  if (z<n || z>b) return open
  if (p.kind==='pass') {
    // Low stone returns lie entirely outside the 8 × 4 opening.
    const d = Math.max(w-x,x-e)
    return d>0 && d<=1 && z>=n+.5 && z<=b-.5 ? p.pad_Y+.44 : open
  }
  if (x<w || x>e) return open
  if (p.kind==='deck') {
    if (x<=w+.5 && z<=n+.5) return p.top_Y
    if ((x<=w+.5 && z<=n+4) || (z<=n+.5 && x<=w+4)) return p.pad_Y+1.1
    return open
  }
  const t = p.thickness
  const face = z<=n+t ? 0 : z>=b-t ? 1 : x<=w+t ? 2 : x>=e-t ? 3 : -1
  if (face<0 || face===1 && Math.abs(x-p.opening_XZ[0])<=p.face_cut_width/2) return open
  const fraction = face<2 ? (x-w)/(e-w) : (z-n-t)/(b-n-2*t)
  return stairs.deckY+crown(face,Math.min(11,Math.floor(12*fraction)))
}

function masonry(p,kit) {
  const {box,beam,triangle} = kit
  const [w,n,e,b] = p.bounds_XZ, t = p.thickness, [gate] = p.opening_XZ
  const bottom = p.pad_Y-.8, lintel = p.pad_Y+p.clear_height, deck = stairs.deckY
  for (let face=0;face<4;face++) {
    const side = face>=2, axis = [n+t/2,b-t/2,w+t/2,e-t/2][face]
    const l = side ? n+t : w, r = side ? b-t : e
    function block(a,u,low,high,depth,color) {
      const mid = (a+u)/2, y = (low+high)/2
      if (side) box(axis,y,mid,depth,high-low,u-a,color)
      else box(mid,y,axis,u-a,high-low,depth,color)
    }
    function panel(a,u,base,top,rows) {
      block(a,u,base,top,t-.14,mortar)
      const rise = (top-base)/rows
      for (let j=0;j<rows;j++) {
        const y = base+j*rise, count = Math.ceil((u-a)/2.3)+j%2
        const step = (u-a)/count
        for (let i=0;i<count;i++) {
          const k = (3*j+5*i+face)%stone.length
          block(a+i*step+.012,a+(i+1)*step-.012,y+.01,y+rise-.01,
            t-.02*(k%3),stone[k])
        }
      }
    }
    if (face===1) {
      const h = p.face_cut_width/2
      panel(l,gate-h,bottom,lintel,5)
      panel(gate+h,r,bottom,lintel,5)
      block(gate-h,gate+h,lintel,lintel+.6,t,cap)
      // A central voussoir and two diagonals carry the crest over the gate.
      panel(l,r,lintel+.6,deck,14)
      for (const sign of [-1,1]) {
        beam([gate+sign*h,lintel+.42,b-.09],[gate,lintel+2.05,b-.09],.085,cap)
        for (let j=0;j<4;j++) {
          box(gate+sign*(h+.32),p.pad_Y+.5+j,b-.05,.63,.96,.1,j%2 ? cap : stone[2])
        }
      }
    } else panel(l,r,bottom,deck,19)
    for (const y of [p.pad_Y+5.55,deck-.61]) block(l,r,y,y+.19,t,cap)
    const pitch = (r-l)/12
    for (let i=0;i<12;i++) {
      const a = l+i*pitch, u = a+pitch, top = deck+crown(face,i)
      block(a,u,deck,top-.12,t-.06,stone[(i+face)%6])
      block(a,u,top-.12,top,t,cap)
    }
  }

  // A torn forest-green standard with an ivory branching antler device.
  const center = gate, top = deck-1.27, front = b+.078
  box(center,top,b+.01,4.7,.14,.14,oak)
  for (let i=0;i<8;i++) {
    const x = center-2+.5*i, z = front-.065*(i%2)
    const depth = 4.25+Math.min(i,7-i)*.55
    const a = [x,top,z], c = [x+.5,top,front-.065*((i+1)%2)]
    const f = [x,top-depth,z], g = [x+.5,top-depth-.16,c[2]]
    const tint = i===0 || i===7 ? trim : i%2 ? cloth : 0x215f50
    triangle(a,f,c,tint); triangle(c,f,g,tint)
    triangle(f,[x+.25,f[1]-.58,z],g,tint)
  }
  for (const side of [-1,1]) {
    const point = (x,y) => [center+x*side,top-y,b+.112]
    beam(point(0,3.7),point(.98,1.65),.065,ivory)
    beam(point(.55,2.55),point(1.24,2.34),.064,ivory)
    beam(point(.64,2.37),point(.45,1.47),.055,ivory)
  }
}

function gallery({box,beam}) {
  const {xMin:w,xMax:e,zNorth:n,zSouth:b,deckY,padY,flights,innerWidth,innerDepth} = stairs
  const head = n+1.5, foot = b-1.5, mid = (w+e)/2, rise = (deckY-padY)/flights
  function guard(x,z,X,Z,y,Y=y) {
    for (const h of [.55,1.14]) beam([x,y+h,z],[X,Y+h,Z],.06,h>.6 ? worn : oak)
    for (const f of [0,.5,1]) box(x+(X-x)*f,y+(Y-y)*f+.6,z+(Z-z)*f,.09,1.2,.09,oak)
  }
  for (let i=0;i<flights;i++) {
    const north = i%2===0, x = north ? w+.75 : e-.75
    const from = north ? foot : head, to = north ? head : foot
    const y = padY+i*rise, Y = y+rise
    for (let j=0;j<12;j++) {
      const z = from+(to-from)*(j+.5)/12
      box(x,y+rise*(j+.5)/13,z,1.5,rise/13,.28,stone[(i+j)%4])
    }
    for (const s of [-.61,.61]) beam([x+s,y-.09,from],[x+s,Y-.09,to],.095,oak)
    box(mid,Y-.125,north ? head-.75 : foot+.75,e-w,.25,1.5,stone[2])
    guard(mid,from,mid,to,y,Y)
    if (!north) guard(e,from,e,to,y,Y)
    if (i<flights-1) {
      guard(e,north ? n : foot,e,north ? head : b,Y)
      if (!north) guard(w,b,e,b,Y)
    }
  }
  // The eighth flight arrives on the south landing. Leave that landing open.
  guard(w,foot,mid,foot,deckY)
  guard(e,n,e,foot,deckY)
  const east = w+innerWidth, south = n+innerDepth
  for (let i=0;i<16;i++) {
    const z = n+(i+.5)*innerDepth/16
    box((east+e)/2,deckY-.125,z,east-e,.25,innerDepth/16,stone[(3*i+2)%5])
  }
  box(mid,deckY-.125,(south+b)/2,e-w,.25,south-b,stone[2])
  for (let i=0;i<6;i++) {
    const z = b+1.1+i*1.64
    box((w+east)/2,deckY-.48,z,innerWidth,.46,.33,oak)
  }
}

function bones({beam,rock},x,y,z) {
  for (let i=0;i<5;i++) {
    const a = x+i*.32, h = .45-.052*i
    for (const side of [-1,1]) {
      beam([a,y,z+side*.39],[a,y+h,z+side*.25],.042,ivory)
      beam([a,y+h,z+side*.25],[a,y+h+.06,z],.045,ivory)
    }
  }
  beam([x-.1,y+.41,z],[x+1.56,y+.16,z],.082,ivory)
  rock(x+1.82,y+.14,z,.34,.19,.24,ivory)
  for (const sign of [-1,1]) {
    rock(x+1.92,y+.22,z+.17*sign,.075,.065,.066,mortar)
    beam([x+1.66,y+.19,z+.13*sign],[x+1.45,y+.31,z+.5*sign],.066,ivory)
  }
}

function terrace(p,kit) {
  const {box,beam} = kit, [w,n,e,b] = p.bounds_XZ, y = p.pad_Y
  // The retaining courses sit below the travel surface. Only the rear recess rises.
  for (let i=0;i<11;i++)for (let j=0;j<6;j++) {
    box(w+1+i*2,y-.26,n+1+j*2,2,.52,2,stone[(i+3*j)%6])
  }
  for (let i=0;i<4;i++) {
    if (i>0) box(w+.25,y+.49,n+.5+i,.5,.98,1,stone[i])
    if (i>0) box(w+.5+i,y+.49,n+.25,1,.98,.5,stone[i])
  }
  box(w+.25,y+.49,n+.75,.5,.98,.5,stone[0])
  box(w+.75,y+.49,n+.25,.5,.98,.5,stone[0])
  box(w+.25,y+1.04,n+2.25,.5,.12,3.5,cap)
  box(w+2.25,y+1.04,n+.25,3.5,.12,.5,cap)
  const x = w+.25, z = n+.25
  box(x,y+2.5,z,.5,5,.5,stone[4])
  for (const h of [1.25,4.3,4.87]) box(x,y+h,z,.5,.15,.5,trim)
  beam([x,y+4.58,z],[w+3.34,y+4.58,z],.074,oak)
  box(w+1.92,y+3.31,z,2.36,2.5,.07,cloth)
  box(w+1.92,y+3.25,z+.04,.105,1.63,.04,ivory)
  box(w+1.92,y+3.58,z+.04,1.22,.105,.04,ivory)
  bones(kit,e-3.1,y,n+.75)
}

function passage(p,{box}) {
  const [w,n,e,b] = p.bounds_XZ, y = p.pad_Y
  for (let i=0;i<8;i++)for (let j=0;j<4;j++) {
    box(w+i+.5,y-.12,n+j+.5,1,.24,1,stone[(i+2*j)%6])
  }
  for (const x of [w-.5,e+.5])for (let j=0;j<3;j++) {
    box(x,y-.04,n+1+j,1,.72,1,stone[j])
    box(x,y+.38,n+1+j,1,.12,1,cap)
  }
}

export function buildSites(d,kit) {
  const {structures:[tower,apron,gap],defense} = d.survey.construction
  masonry(tower,kit)
  gallery(kit)
  terrace(apron,kit)
  passage(gap,kit)
  const [x,z] = defense.banner_XZ
  kit.flag(x,kit.ground(x,z),z,6,cloth)
}

