import {lowCover} from './district-cover.js'
import {playableTrail} from './district-agility.js'
import {buildCloudArt} from './district-cloud-art.js'

const stone=[0x373b4a,0x676573,0xa39782,0xe2c88e]
const ice=[0x263e58,0x506e92,0x94c6db,0xf1fcff]
const red=[0x542d38,0x984330,0xd57c46,0xffcf84]
const iron=0x34343d, hemp=0xdfa35c
const sides=[-1,1]

// Route data supplies only the plan. Every socket, grip and outcrop sits on
// the finished triangles, including shelf cuts on the opposite side of a turn.
function cairn({ground,rock},x,z,palette,scale=1){
  const y=ground(x,z)
  if(!Number.isFinite(y))return
  for(const [i,[r,h,b]] of [[.64,.03,.36],[.53,.39,.23],[.38,.68,.19],[.26,.93,.16],[.15,1.13,.13]].entries())
    rock(x+.046*scale*Math.cos(i*4),y+h*scale,z+.03*Math.sin(i),r*scale,b*scale,r*.94*scale,palette[Math.min(i,3)])
}

function cleft(kit,trail,palette){
  const {ground,rock,beam}=kit
  const path=trail.waypoints_XZ_trailY_groundY,i=trail.gate_index
  const [x,z]=path[i],[u,v]=path[i+1]
  const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length
  const run=Math.min(10,length*.88),half=trail.width/2
  const point=(d,w,h=0)=>{
    const a=x+d*dx-w*dz,b=z+d*dz+w*dx
    return [a,ground(a,b)+h,b]
  }
  for(const sign of sides){
    // A pair of split buttresses frames the climb. Inner edges stay outside
    // the tread, with the handline just inside the exposed seam.
    const r=half>3?1.54:1.03
    for(let j=0;j<4;j++){
      const d=run*(.08+.24*j),offset=sign*(half+r+.28+.19*Math.sin(j))
      const [a,y,b]=point(d,offset)
      // Uneven spires flank the gate. Vary the silhouette without widening the footprint.
      const fold=Math.sin(x*.33+z*.18+j*2+sign)
      const h=(1.83+.66*fold+.78*(j===1))*r
      rock(a,y+.18*h,b,r,h,r,palette[j%2])
      const [c,l,e]=point(d+.24,offset+sign*r*.64)
      rock(c,l+.24*h,e,r*.74,h*1.16,r*.71,palette[fold>.35?2:1])
      if(palette===ice)rock(c,l+1.13*h,e,r*.58,.31*h,r*.55,ice[3])
    }
    const w=sign*(half-.17)
    let last
    const spans=Math.ceil(run/2.3)
    for(let j=0;j<=spans;j++){
      const d=run*j/spans,foot=point(d,w,-.22),top=point(d,w,1.02)
      beam(foot,top,.068,iron)
      rock(...point(d,w,.08),.21,.21,.21,palette[1])
      const loop=point(d,w,.88)
      for(const h of [.79,.89,.99])beam(point(d,w,h-.027),point(d,w,h+.027),.098,hemp)
      if(last){
        const mid=point(d-run/(2*spans),w,.77)
        beam(last,mid,.052,hemp)
        beam(mid,loop,.052,hemp)
      }
      last=loop
    }
    const [a,,b]=point(-.82,sign*(half+.86))
    cairn(kit,a,b,palette)
  }
  // Low split footholds follow the slope without adding a second floor.
  for(let j=0;j<run/.72;j++){
    const d=.19+j*.72,sign=j%2?1:-1
    for(const w of [sign*.33,sign*(half-.59)]){
      rock(...point(d,w,-.045),.29,.145,.24,palette[2])
      rock(...point(d+.04,w,.031),.18,.068,.16,palette[3])
    }
  }
}

// Three courses of dry stone, with staggered joints and a pale coping.
// Sample each footing independently to seat the foundation on uneven ground.
function parapet({ground,triangle},b,palette){
  const east=b.halfX>b.halfZ,span=2*Math.max(b.halfX,b.halfZ)
  const vertex=(d,w)=>{
    const x=b.x+(east?d:w),z=b.z+(east?w:d)
    return [x,ground(x,z),z]
  }
  const quad=(a,b,c,d,color)=>{triangle(a,b,c,color);triangle(a,c,d,color)}
  for(let row=0;row<3;row++){
    const count=[6,7,5][row],width=span/count
    for(let j=0;j<count;j++){
      const start=width*j-span/2+.006,end=start+width-.012
      const r=[.31,.275,.32][row]
      const corners=[vertex(start,-r),vertex(end,-r),vertex(end,r),vertex(start,r)]
      const layer=h=>corners.map(([x,y,z])=>[x,y+h,z])
      const lower=layer([-.34,.22,.53][row]),upper=layer([.3,.61,b.height][row])
      const color=row===2?palette[3]:palette[(j+row)%3]
      quad(...upper,color)
      for(let k=0;k<4;k++){
        const next=(k+1)%4
        quad(lower[k],lower[next],upper[next],upper[k],color)
      }
    }
  }
}

// The six-sided foot sinks into the finished slope. The crest follows the
// contour, with an exposed ledge only on the downhill side.
function ridgeFacet({ground,triangle},x,y,z,nx,nz,r,h,palette,j,cap,profile){
  const [width,rise,lean]=profile
  const ring=[],shoulder=[]
  const at=(u,v,lift)=>[x+r*(nz*u+nx*v),lift,z+r*(nz*v-nx*u)]
  for(const [u,v] of [[-.91,-.24],[-.31,-.65],[.79,-.39],[.96,.16],[.26,.79],[-.68,.61]]){
    const p=at(u,v,0)
    const bed=ground(p[0],p[2])
    if(!Number.isFinite(bed))return
    p[1]=bed-.34
    ring.push(p)
    // Preserve the broken grain of the adjacent ribs.
    shoulder.push(at(u*width,v*.66,y+h*(.26+lean*u-.12*v)))
  }
  const top=at(.12*j,-.09,y+h*rise)
  for(let i=0;i<6;i++){
    const k=(i+1)%6,a=ring[i],b=ring[k],c=shoulder[k],d=shoulder[i]
    const face=palette[i===4?0:1+(i+j+1)%2]
    triangle(a,d,c,face)
    triangle(a,c,b,i===3?palette[0]:face)
    triangle(d,top,c,cap?palette[palette===ice?3:2]:palette[1+(i%2)])
  }
}

// The monolith backs onto a near-vertical cut. Trace the exposed sandstone
// beds along that cut, pinching both ends back into the textured cliff.
function tuskLedges({ground,triangle}){
  const beds=[
    // Horizontal position, north and south tips, relief, thickness
    [203.71,-59.94,-56.12,.26,.92],
    [203.67,-56.27,-54.61,.21,.53],
    [203.56,-59.23,-57.01,.29,.68],
    [203.39,-57.73,-52.48,.41,.87],
    [203.27,-57.11,-54.74,.35,.35],
    [203.09,-60.10,-56.54,.52,1.19],
    [203.04,-56.65,-54.49,.31,.57],
    [202.82,-55.57,-51.58,.43,.78]
  ]
  for(const [index,[x,north,south,depth,height]] of beds.entries()){
    let prev
    for(const [t,relief] of [[0,-.3],[.17,.79],[.39,1],[.77,.68],[.9,.52],[1,-.3]]){
      const z=north+(south-north)*(index%2?1-t:t)
      const y=ground(x,z)+.13*Math.sin(2*z+index)
      if(!Number.isFinite(y))return
      const rim=x+relief*depth
      const section=[
        [x-.1,y-height*.71,z],[rim-.08,y-height*.31,z],
        [rim,y+height*.21,z],[rim-.05,y+height*.36,z],[x-.16,y+height*.5,z]
      ]
      if(prev){
        const stone=index%3===1?0xb88365:0xa8735c
        const tint=[0x78534b,stone,0xc59370,index===3||index===5?0x827947:0xbd906e]
        for(let i=0;i<4;i++){
          triangle(prev[i],prev[i+1],section[i+1],tint[i])
          triangle(prev[i],section[i+1],section[i],tint[i])
        }
      }
      prev=section
    }
  }
}

export function buildMountainArt(kit,climb){
  const {ground}=kit
  const palette=climb.name==='Red Divide'?red:
    climb.name==='Glacier Spine'||climb.peak.z< -900?ice:stone
  for(const b of lowCover)if(b.name===climb.name)parapet(kit,b,palette)
  for(const trail of climb.trails)if(Number.isInteger(trail.gate_index))cleft(kit,trail,palette)
  if(climb.name==='Cloudstep')return buildCloudArt(kit)
  const tusk=climb.name==='Tusk Crest'
  if(tusk)tuskLedges(kit)

  // Wide sandstone tables, narrow ice fins and swept western spurs.
  const profile=palette===red||climb.name==='Sunwall'?[.81,.54,.055]:
    palette===ice?[.45,.98,-.19]:climb.peak.x<0?[.66,.78,.17]:[.58,.86,-.12]
  const lines=[]
  for(const [index,t] of climb.trails.entries()){
    const path=t.waypoints_XZ_trailY_groundY
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i],dx=u-x,dz=v-z
      const len=Math.hypot(dx,dz)
      if(len)lines.push({x,z,dx:dx/len,dz:dz/len,len,r:t.width/2})
    }
    // Keep the cliff survey, but mark the entrance used by Agility progress.
    const [[x,z],[u,v]]=playableTrail(climb,index),len=Math.hypot(u-x,v-z)
    for(const sign of sides){
      const offset=sign*(t.width/2+1)/len
      cairn(kit,x+(v-z)*offset,z-(u-x)*offset,palette,.85)
    }
  }
  const clear=(x,z,r)=>lines.every(s=>{
    const a=x-s.x,b=z-s.z,d=Math.max(0,Math.min(s.len,a*s.dx+b*s.dz))
    return (a-d*s.dx)**2+(b-d*s.dz)**2>(r+s.r+.45)**2
  })
  // Seek the cliff itself, leaving flat aprons, switchbacks and staging
  // pockets open. Cluster a few large fractured masses along each contour.
  let seed=climb.peak.x*719+climb.peak.z
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const used=[]
  for(const s of lines){
    for(let d=1.5;d<s.len;d+=5){
      const side=random()<.5?-1:1
      for(let k=0;k<4;k++){
        const w=side*(s.r+3+k*2.45)
        const x=s.x+d*s.dx-w*s.dz,z=s.z+d*s.dz+w*s.dx
        const y=ground(x,z)
        if(!Number.isFinite(y)||y<12||Math.hypot(x-climb.peak.x,z-climb.peak.z)<8)continue
        const gx=ground(x+.5,z)-ground(x-.5,z),gz=ground(x,z+.5)-ground(x,z-.5)
        const grade=Math.hypot(gx,gz)
        if(!(grade>1.05)||!clear(x,z,2.6)||used.some(([a,b])=>(a-x)**2+(b-z)**2<17))continue
        used.push([x,z])
        const radius=1.22+random()*1.19
        for(const j of [0,1,-1]){
          const a=x+j*gz/grade*radius*.72,b=z-j*gx/grade*radius*.72
          const h=ground(a,b),r=radius*(j?.61:1),height=r*(1.05+random()*.72)
          if(!Number.isFinite(h)||!clear(a,b,r))continue
          const cap=palette===ice||random()<.33
          // Keep the monolith cut and the terrace camera approach free
          // of tall fins. Consume all rolls so the rest of the ridge stays put.
          if(tusk&&((x>202&&x<204&&z> -60&&z< -54)||
            (x>207&&x<211&&z> -79&&z< -74)))continue
          ridgeFacet(kit,a,h,b,-gx/grade,-gz/grade,r,height,palette,j,cap,profile)
        }
        break
      }
    }
  }
}
