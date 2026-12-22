// Stoneford • Wolfspine. Coordinates are in world units, with north at negative Z.
export const stairs = {
  xMin: -188.6, xMax: -185.4, zNorth: -284.6, zSouth: -278.24,
  startLane: 'west', startDirection: 'north', flights: 5, padY: 6.1, deckY: 18.9
}

const oak = 0x70452f, heart = 0x4a3026, cut = 0xc48c52, iron = 0x35343c
const wood = [0x926140, 0x79472b, 0x845337, 0xa56e42, 0x754b34]
const shale = [0x62626b, 0x555560, 0x73727a, 0x474854, 0x787579]

// Swallowtail cloth and a bone-white wolf mask in relief.
function standard({box, beam}, x, y, z, scale) {
  const panel = (a,b,w,h,color,front=0) =>
    box(x+a*scale,y+b*scale,z+front*scale,w*scale,h*scale,.025*scale,color)
  panel(0,0,2.2,.1,cut)
  panel(0,-1.43,1.85,2.8,0x942438,.032)
  for (const side of [-1,1]) {
    panel(side*.87,-1.43,.05,2.8,0xe4ac5f,.055)
    for (let i=0;i<4;i++) panel(side*(.14+.22*i),-2.81-.07*i,.22,.16+.14*i,0x942438,.032)
    const point = (a,b) => [x+side*a*scale,y-b*scale,z+.08*scale]
    beam(point(.45,.56),point(.28,1.22),.11*scale,0xffe6b7)
    beam(point(.48,1.25),point(.08,1.96),.12*scale,0xffe6b7)
    panel(side*.21,-1.33,.17,.07,heart,.14)
  }
  panel(0,-1.31,.62,.65,0xffe6b7,.075)
  panel(0,-1.75,.31,.45,0xffe6b7,.075)
  panel(0,-1.94,.23,.13,heart,.12)
}

function stockade(s, kit) {
  const {box,beam} = kit
  const [w,n,e,b] = s.bounds_XZ, base = s.pad_Y-.5, top = s.top_Y
  const t = s.thickness, half = s.face_cut_width/2
  function wall(lo,hi,axis,sideways,sign) {
    const block = (a,y,offset,len,h,depth,color) => sideways
      ? box(axis+offset*sign,y,a,depth,h,len,color)
      : box(a,y,axis+offset*sign,len,h,depth,color)
    const count = Math.ceil((hi-lo)/.56), span = (hi-lo)/count
    block((hi+lo)/2,base+1.21,-.23,hi-lo,2.42,.14,0x564132)
    for (let i=0;i<count;i++) {
      const a = lo+(i+.5)*span, heavy = i%8===0 || i===count-1
      const tip = top-(heavy ? 0 : .28+.075*((i*7)%5))
      block(a,(base+tip-.34)/2,0,span-.012,tip-base-.34,heavy ? .48 : .36,wood[(i*3)%5])
      block(a,tip-.17,0,span*.62,.34,.24,cut)
      if (heavy) {
        for (const y of [base+1.45,top-1.63,tip-.5]) block(a,y,0,span,.18,.54,iron)
      }
    }
    for (const y of [base+1.45,top-1.63]) {
      block((hi+lo)/2,y,.235,hi-lo,.28,.13,heart)
      block((hi+lo)/2,y,-.235,hi-lo,.22,.13,oak)
    }
  }
  for (const [x,z] of [s.opening_XZ,s.exit_XZ]) {
    const sign = z===b ? 1 : -1, axis = z-sign*t/2
    wall(w,x-half,axis,false,sign)
    wall(x+half,e,axis,false,sign)
    for (const dir of [-1,1]) {
      const post = x+dir*(half+.42)
      box(post,(base+top)/2,axis,.84,top-base,t,heart)
      for (const y of [base+.85,base+3.5,top-.88]) {
        box(post,y,axis,.92,.25,t,iron)
        box(post,y,axis+sign*.298,.14,.14,.004,cut)
      }
      if (sign===1) standard(kit,x+dir*6,top-1.15,z-.045,1.13)
    }
    if (sign===1) {
      box(x,top-1.35,axis,2*half+1.68,.65,.52,oak)
      box(x,top-1.04,axis,2*half+1.8,.14,.59,cut)
      for (const dir of [-1,1]) beam([x+dir*half,top-3.2,axis],[x+dir*.88,top-1.55,axis],.15,heart)
    }
  }
  wall(n+t,b-t,w+t/2,true,-1)
  wall(n+t,b-t,e-t/2,true,1)
}

function den(s,{box,rock}) {
  const [w,n,e,b] = s.bounds_XZ, x = s.opening_XZ[0], z = (n+b)/2
  const base = s.pad_Y-.6, shell = s.top_Y-.4, gap = s.clear_width/2
  // Continuous strip behind the exposed shale courses.
  function bank(lo,hi,axis,side) {
    const slab = (a,y,len,h,d,color) => side
      ? box(axis,y,a,d,h,len,color) : box(a,y,axis,len,h,d,color)
    slab((lo+hi)/2,(base+shell)/2,hi-lo,shell-base,.76,0x363744)
    const rise = (shell-base)/8
    for (let j=0;j<8;j++) {
      const count = Math.ceil((hi-lo)/2)+(j%2), step = (hi-lo)/count
      for (let i=0;i<count;i++) {
        const k = (i+3*j)%5
        slab(lo+(i+.5)*step,base+(j+.5)*rise,step-.025,rise-.016,.88+.03*k,shale[k])
      }
    }
  }
  for (const side of [w+.5,e-.5]) bank(n+1,b-1,side,true)
  for (const face of [n+.5,b-.5]) {
    bank(w,x-gap,face,false)
    bank(x+gap,e,face,false)
    const sill = s.pad_Y+s.clear_height
    box(x,(sill+shell)/2,face,2*gap,shell-sill,.94,shale[1])
    box(x,sill+.24,face,2*gap+.9,.48,1,shale[4])
    box(x,sill+.8,face,.82,1.06,1,shale[2])
  }
  box(x,shell+.1,z,e-w,.2,b-n,shale[1])
  for (let i=0;i<6;i++) for (let j=0;j<4;j++) {
    const k = (i*3+j)%5, h = .12+.02*k
    box(w+1+i*2,shell+.2+h/2,n+1.125+j*2.25,1.99,h,2.24,shale[k])
  }
  for (let i=0;i<7;i++) {
    const a = i*Math.PI*2/7
    rock(w+2.52+Math.cos(a)*.84,s.pad_Y+.12,z+Math.sin(a)*1.32,.56,.24,.61,i%2 ? 0x997047 : 0x715135)
  }
  rock(w+2.52,s.pad_Y+.14,z,1.16,.26,1.64,0xb18a57)
}

function tower(s,kit) {
  const {box,beam} = kit
  const [w,n,e,b] = s.bounds_XZ, [entry] = s.opening_XZ
  const {xMin,xMax,zNorth,zSouth,flights,padY,deckY} = stairs
  const rise = (deckY-padY)/flights, head = zNorth+1.5, foot = zSouth-1.5
  const shoe = padY-.8, top = s.top_Y, jamb = entry-s.clear_width/2
  for (const x of [w+.2,e-.2]) for (const z of [n+.2,b-.2]) {
    box(x,(shoe+top)/2,z,.4,top-shoe,.4,heart)
    box(x,shoe+.78,z,.4,1.56,.4,shale[1])
  }
  box(jamb-.2,(shoe+top)/2,b-.2,.4,top-shoe,.4,oak)
  // Braces stay within the wall section. Leave the door clear on the first two bays.
  for (let i=0;i<flights;i++) {
    const y = padY+i*rise, y2 = y+rise
    for (const z of [n+.2,b-.2]) {
      const end = z===b-.2 && i<2 ? jamb-.2 : e-.2
      box((w+.2+end)/2,y2-.16,z,end-w-.2,.32,.36,oak)
      beam([w+.2,y,z],[end,y2,z],.14,cut)
      beam([end,y,z],[w+.2,y2,z],.14,oak)
    }
    for (const x of [w+.2,e-.2]) {
      box(x,y2-.16,(n+b)/2,.36,.32,b-n-.4,oak)
      beam([x,y,n+.2],[x,y2,b-.2],.14,oak)
      beam([x,y,b-.2],[x,y2,n+.2],.14,cut)
    }
    const odd = i%2===1, x = odd ? xMax-.75 : xMin+.75
    const from = odd ? head : foot, to = odd ? foot : head
    for (let j=0;j<12;j++) {
      box(x,y+(j+.5)*rise/13,from+(to-from)*(j+.5)/12,1.5,rise/13,.28,wood[j%5])
    }
    for (const side of [-.62,.62]) beam([x+side,y-.12,from],[x+side,y2-.12,to],.095,heart)
    const mid = (xMin+xMax)/2
    box(mid,y2-.125,odd ? foot+.75 : head-.75,xMax-xMin,.25,1.5,oak)
    for (const edge of odd ? [mid,xMax] : [mid]) {
      beam([edge,y+1.14,from],[edge,y2+1.14,to],.06,cut)
      for (const f of [0,.5,1]) box(edge,y+(y2-y)*f+.57,from+(to-from)*f,.09,1.14,.09,heart)
    }
    if (i<flights-1) {
      rail(xMax,odd ? foot : zNorth,xMax,odd ? zSouth : head,y2)
      if (odd) rail(xMin,zSouth,xMax,zSouth,y2)
    }
  }
  function rail(x,z,X,Z,y) {
    for (const h of [.48,1.13]) beam([x,y+h,z],[X,y+h,Z],.07,oak)
    for (const f of [0,.5,1]) box(x+(X-x)*f,y+.6,z+(Z-z)*f,.12,1.2,.12,heart)
  }
  const east = e-.4, south = b-.4
  for (let i=0;i<10;i++) box(xMax+.2+i*.4,deckY-.125,(zNorth+south)/2,.4,.25,south-zNorth,wood[i%5])
  box((xMin+xMax)/2,deckY-.125,(zSouth+south)/2,xMax-xMin,.25,south-zSouth,oak)
  rail(xMax,head,xMax,zSouth,deckY)
  rail(xMin,zSouth,xMax,zSouth,deckY)
  rail((xMin+xMax)/2,head,xMax,head,deckY)
  for (const z of [n+.2,b-.2]) rail(w+.2,z,e-.2,z,deckY)
  for (const x of [w+.2,e-.2]) rail(x,n+.2,x,b-.2,deckY)
  // Oak breastwork leaves a horizontal sight slit below the top rail.
  for (const z of [n+.2,b-.2]) {
    box((w+e)/2,deckY+.36,z,e-w-.4,.72,.27,oak)
    for (const x of [w+1.1,e-1.1]) box(x,deckY+.89,z,1.8,.34,.27,heart)
  }
  for (const x of [w+.2,e-.2]) box(x,deckY+.36,(n+b)/2,.27,.72,b-n-.4,oak)
  standard(kit,entry,deckY-.1,b-.06,.95)
}

export function buildSites(d,kit) {
  const [yard,hall,watch] = d.survey.construction.structures
  stockade(yard,kit)
  den(hall,kit)
  tower(watch,kit)
}

