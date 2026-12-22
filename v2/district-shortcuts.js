// The survey uses X,Z,Y. Draw and test each barrier in the same local frame.
const frames = new WeakMap()
function frame(t) {
  if (!t.barrier_XZ.length) return null
  if (frames.has(t)) return frames.get(t)
  // Keep the southeast tip of AG01B outside the full 6 u width of 03-1.
  // The action and both landings remain at the approved survey coordinates.
  const [[x,z],[u,v]] = t.barrier_XZ
  const length = Math.hypot(u-x,v-z), dx = (u-x)/length, dz = (v-z)/length
  const [, [gx,gz,y]] = t.travel_XZY
  const mid = (gx-x)*dx+(gz-z)*dz
  const f = {x,z,dx,dz,length:t.id==='AG01B'?length-2.6:length,mid,y,half:t.clear_width_u/2}
  frames.set(t,f)
  return f
}

export function shortcutBlocked(t,x,z,projectile=false) {
  const f = frame(t)
  if (!f) return false
  const a = x-f.x, b = z-f.z, along = a*f.dx+b*f.dz
  if (along<0 || along>f.length || Math.abs(a*f.dz-b*f.dx)>.16) return false
  // Normal walking stops even at the action trigger. Shots can cross the clear span.
  return !projectile || Math.abs(along-f.mid)>=f.half
}

const oak = 0x67402c, bark = 0x4d3226, split = 0xb4824a, cord = 0xdbb773
const iron = 0x474046
const accents = {
  AG01B:0xb04d48, AG02B:0x47789a,
  AG03A:0xbca168, AG03B:0x9d465e, AG05B:0x972e36,
  AG11B:0xb99c52, AG12A:0xe49c46, AG12B:0xb44535,
  AG13A:0x859fba, AG13B:0xb77344, AG14B:0xe97432,
  AG15B:0xc7b889, AG16B:0x83c4ef, AG17A:0x7ea3c6,
  AG17B:0x994037, AG18A:0x93cdd8, AG18B:0x608cbb,
  AG19B:0xbaa980, AG20B:0x64bfda
}

function landings(t,f,{ground,box,rock}) {
  const yaw = -Math.atan2(f.dz,f.dx)
  for (const [x,z] of t.shortcut_XZY) {
    for (const sign of [-1,1]) {
      // Small blazes on flat cobbles just beyond the landing circle.
      const off = sign*(t.landing_diameter_u/2+.17)
      const a = x+off*f.dx, b = z+off*f.dz, h = ground(a,b)
      rock(a,h-.035,b,.27,.14,.25,0x76695b)
      box(a,h+.094,b,.1,.025,.26,accents[t.id],yaw)
    }
  }
}

function barrier(t,f,kit) {
  const {box,beam,rock,ground} = kit
  const {x,z,dx,dz,length,mid,y,half} = f
  const yaw = -Math.atan2(dz,dx), accent = accents[t.id]
  // The construction sheet distinguishes open squeezes from vault crests.
  const tunnel = t.id==='AG03A'||t.id==='AG03B'||t.assembly?.includes('2.4 u high opening')
  const snow = ['AG17A','AG17B','AG18A','AG18B','AG20B'].includes(t.id)
  const masonry = ['AG12A','AG13A','AG14B','AG15B','AG16B','AG17A','AG17B','AG18A','AG20B'].includes(t.id)
  const dark = t.id==='AG14B'||t.id==='AG16B'
  const stone = snow ? [0x8da0ae,0x8796a2,0x748b99,0xc8dce2]
    : dark ? [0x3b3442,0x453c4a,0x594b52,0x332f39]
    : t.id==='AG15B' ? [0x66655f,0x817c70,0x746e68,0x918a7c]
    : [0x715d50,0x867260,0x685548,0x98816b]
  const briar = t.id==='AG01B'||t.id==='AG03B'||t.id==='AG11B'
  const at = (a,h) => [x+a*dx,h,z+a*dz]
  const floor = a => ground(x+a*dx,z+a*dz)
  const plank = (a,h,w,height,d,c) => box(...at(a,h),w,height,d,c,yaw)
  const height = t.obstacle_height_u
  const left = mid-half, right = mid+half

  // The return trail wraps around one end. End posts sit wholly inside the cut.
  for (const [start,end] of [[0,left],[right,length]]) {
    const bays = Math.ceil((end-start)/1.8), step = (end-start)/bays
    for (let i=0;i<=bays;i++) {
      const a = start+.14+i*(end-start-.28)/bays
      const h = floor(a)
      if (!masonry) {
        plank(a,h+height/2-.11,.23,height+.22,.3,i%2 ? oak : bark)
        plank(a,h+height-.05,.24,.1,.31,split)
        plank(a,h+height-.27,.25,.1,.32,t.id==='AG05B' ? iron : cord)
      }
      if (i===bays) continue
      const b = start+i*step, c = b+step, m = (b+c)/2
      const base = floor(m)
      if (masonry) {
        for (let row=0;row<4;row++) {
          const color = snow&&row===3 ? 0xd3e3ed : stone[(i+row)%4]
          const splitAt=row%2===0 ? .37 : .66
          for(const [lo,hi] of [[0,splitAt],[splitAt,1]]){
            const u=b+(lo+hi)*step/2, level=floor(u)
            const baseY=row===0 ? Math.min(level,floor(b+lo*step),floor(b+hi*step))-.13 : level+row*height/4
            const cap=level+(row+1)*height/4
            plank(u,(baseY+cap)/2,step*(hi-lo)-.012,cap-baseY-.006,.316,color)
          }
          if ((row+i)%3===0) plank(m,base+(row+.6)*height/4,.34,.045,.32,accent)
        }
        continue
      }
      for (const offset of [.39,height-.24]) {
        beam(at(b,floor(b)+offset),at(c,floor(c)+offset),t.id==='AG05B' ? .15 : .105,oak)
      }
      if(t.id==='AG13B'||t.id==='AG12B'||t.id==='AG18B'){
        for(let k=0;k<4;k++){
          const u=b+step*(k+.5)/4, h=floor(u)
          plank(u,h+height*.48,step/4-.028,height*.96,.22,k%2 ? oak : split)
          plank(u,h+height-.14,step/4-.02,.1,.263,snow ? 0xd0e5f1 : iron)
        }
        beam(at(b+.12,floor(b)+.15),at(c-.12,floor(c)+height-.18),.064,bark)
      }
      if(t.id==='AG19B'){
        for(let k=0;k<3;k++){
          const u=b+step*(k+.5)/3, h=floor(u)
          const stem=at(u,h+.83)
          beam(at(u-.085,h-.09),stem,.092,0xbfae8b)
          beam(stem,at(u+.15,h+height),.072,0xe0d1ae)
          rock(...at(u,h+.87),.12,.11,.115,0xd9c7a3)
        }
      }
      if (briar || t.id==='AG03A') {
        const r = i%2 ? 1 : -1
        beam(at(m-.52*r,base+.26),at(m+.47*r,base+1.25),.073,bark)
        beam(at(m+.19*r,base+.95),at(m+.67*r,base+1.1),.048,split)
        if (briar) {
          for (let j=0;j<5;j++) {
            const p = b+(j+.5)*step/5
            plank(p,floor(p)+.66,step/5,.84+.11*((j+i)%3),.31,
              [0x566032,0x68733a,0x424e31][(j+i)%3])
          }
          rock(...at(m,base+1.18),.09,.11,.09,accent)
        }
      }
    }
  }
  if (tunnel) {
    // The passage is flush with travel Y. No vines hang into the 2.4 u headroom.
    for (const side of [-1,1]) {
      const a = mid+side*(half+.145)
      plank(a,y+1.18,.29,2.76,.316,masonry ? stone[1] : bark)
      for (const h of [.36,1.7,2.25]) plank(a,y+h,.29,.1,.32,accent)
      beam(at(a,y+1.12),at(a+side*.92,y+1.35),.09,oak)
    }
    if(masonry){
      plank(mid,y+2.56,2*half+.58,.32,.316,snow ? 0xc8ddea : stone[0])
      plank(mid,y+2.6,.35,.36,.32,accent)
    }else beam(at(left-.29,y+2.56),at(right+.29,y+2.56),.16,oak)
    for (let i=0;i<7;i++) {
      const a = left+i*(right-left)/6
      if(!masonry) beam(at(a-.1,y+2.44),at(a+.1,y+2.69),.039,briar ? 0x6d7839 : cord)
      if (briar) rock(...at(a,y+2.71),.15,.17,.15,0x4f6036)
    }
  } else {
    // Grip crest is the authored travel key, independent of the surrounding grade.
    const footing=Math.min(y-.26,floor(mid)-.14,floor(left)-.12,floor(right)-.12)
    if(masonry) plank(mid,(footing+y)/2,2*half,y-footing,.302,stone[0])
    plank(mid,y-.13,2*half,.26,.315,snow ? 0xcce4ef : masonry ? iron : split)
    for (const side of [-1,1]) {
      const a = mid+side*(half+.13), h = Math.min(floor(a),y-.18)
      plank(a,(h+y)/2-.1,.26,y-h+.2,.315,masonry ? iron : bark)
      plank(a,y-.22,.26,.19,.32,accent)
      for (const inset of [.12,.24,.36]) {
        plank(mid+side*(half-inset),y-.13,.065,.26,.32,cord)
      }
    }
  }
}

export function buildShortcuts(d,kit) {
  for (const t of d.survey.ground_shortcuts) {
    const f = frame(t)
    if (!f) continue // Pond crossings belong to district-water.
    landings(t,f,kit)
    barrier(t,f,kit)
  }
}

