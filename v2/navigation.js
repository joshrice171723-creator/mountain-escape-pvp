import {oreSites} from './ore-fields.js'
import {miningForges} from './forge-sites.js'
import {dungeonSight,dungeonAt,dungeonClamp,dungeonLine,dungeonPath,dungeonWalkable} from './dungeons.js'
import {isMineX,mineWalkable,mineClamp,mineLine,minePath} from './mines.js'
import {NORTH_Z,OLD_NORTH,northBiome} from './north-land.js'
import {cloudPaths} from './district-cloud.js'
import {castle,castleSolids} from './castle-site.js'
import {inPilot,pilotBlocked,pilotClear,pilotClip,pilotCover,pilotDeck,pilotForks,
  pilotNodes,pilotStairs,pilotTravel,pilotLanes,trunkAt} from './pilot-ground.js'
import {passes,highPasses,skyTrail} from './passes.js'
import {instanceAt} from './instances.js'
import {COURTS,COURT_X,COURT_Z,OBSTACLES,courtAt,VENUE_X,VENUE_END,WALL_X,WALL_END,POSTERN_Z,POSTERN_HALF} from './duel-venue.js'
const centers={mine:500,rift:700}
export const instanceCenter=x=>centers[instanceAt(x)]
import {SHOP_SITES,INN} from './shop-sites.js'
import {alders,planters,gateGroves} from './town-sites.js'
import {trunks} from './trunks.js'
export const WILD_HALF=425,WILD_DEPTH=-NORTH_Z
import {ridges} from './scenic-data.js'
export const LANDMARKS=[...SITES,...RIFTS.map(([x,z,name])=>[x,z,name,'rift'])]
import {COURSE,BRIDGES,riverX,riverHalf,PONDS,RIFTS,SITES} from './geography.js'
export {COURSE,BRIDGES,riverX,PONDS}
const EPS=1e-8, deck=1.1
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
const gateHalf=16.1,wallHalf=3.9
const curtain=[{x:0,z:WALL_END,rx:WALL_X+wallHalf,rz:wallHalf},{x:0,z:WALL_END+6,rx:24,rz:24}]
for(const sign of [-1,1]){
  curtain.push({x:sign*(WALL_X+gateHalf)/2,z:72,rx:(WALL_X-gateHalf)/2,rz:wallHalf})
  for(const [a,b] of [[72,POSTERN_Z-POSTERN_HALF+.4],[POSTERN_Z+POSTERN_HALF-.4,WALL_END]])
    curtain.push({x:sign*WALL_X,z:(a+b)/2,rx:wallHalf,rz:(b-a)/2})
  for(const [x,z,r] of [[198,87.75,18],[204,153,15],[204,294,15],[198,372,18],[90,381,14.4]])
    curtain.push({x:x*sign,z,rx:r,rz:r})
}
const walls=COURTS.map(({x,z})=>({x,z,rx:COURT_X,rz:COURT_Z})).concat(curtain)
const barriers=OBSTACLES.map(({x,z,w,d})=>({x,z,rx:w/2,rz:d/2}))
const onBarrier=(x,z)=>barriers.some(b=>Math.abs(x-b.x)<=b.rx&&Math.abs(z-b.z)<=b.rz)
export const wildLevel=z=>z>=0?0:Math.min(9,1+Math.floor(-z/10))
function onDeck(z){return BRIDGES.some(b=>Math.abs(b-z)<=deck+EPS)}
// Only fixed scenery is solid. Keep narrow bridge decks and the gate open.
const solids=[],bins=Array.from({length:WILD_DEPTH+73},()=>[])
function solid(x,z,w,d){
  const box={l:x-w,r:x+w,t:z-d,b:z+d}
  solids.push(box)
  for(let i=Math.floor(box.t)+WILD_DEPTH;i<=Math.floor(box.b)+WILD_DEPTH;i++)bins[i]?.push(box)
}
for(const site of [...SHOP_SITES,INN]){
  const {cx,cz,w,d,s,c,lampX,lampZ}=site
  const a=s?d:w,b=s?w:d
  const block=(x,z,u,v)=>solid(cx+c*x+s*z,cz-s*x+c*z,s?v:u,s?u:v)
  block(0,-b+.4,a,.4)
  for(const k of [-1,1]){
    block(k*(a-.4),0,.4,b)
    block(k*(a+1.68)/2,b-.4,(a-1.68)/2,.4)
    if(site===INN)block(k*4.24,-1.1,1.32,2.36)
    else block(k*3.18,-.64,1.06,1.9)
  }
  if(site!==INN)solid(lampX,lampZ,.37,.37)
}
// The north face projects into town. Use the same jamb limits on both sides.
for(const sign of [-1,1])solid(sign*(WALL_X+gateHalf)/2,72,(WALL_X-gateHalf)/2,wallHalf)
solid(0,20,3.6,3.6)
for(const [x,z,w,d] of castleSolids)solid(castle.x+x,castle.z+z,w/2,d/2)
for(const [x,z] of planters)solid(x,z,2.4,2.4)
solid(105,19,3.01,9)
solid(3.75,3.65,1.28,1.03)
for(const [x,z] of [[-50.5,15],[-39,8],[-39,22],[-62,8],[-62,22]])solid(x,z,1.3,.72)
const townTrees=[...alders,...gateGroves].map(([x,z,h])=>({x,z,walkRadius:.42+h*.045}))
for(const {x,z,walkRadius:r} of townTrees)solid(x,z,r,r)

solid(-55,-94,3.35,2.46)
for(const {x,z,w,d} of ridges)solid(x,z,w,d)
for(const {x,z} of passes)for(const side of [-1,1])solid(x+side*7.65,z,4.35,14.1)
// Approximate each rocky shoulder in bands. Leave the ten-unit saddle open.
for(const {x,z,w,d} of highPasses)for(const side of [-1,1]){
  if(d<110){
    // Overlap bands so a walker cannot slip sideways through a shared edge.
    for(const [t,end] of [[0,.4],[.4,.7],[.7,.9],[.9,1]]){
      const edge=Math.max(7,w*Math.sqrt(1-t*t))
      solid(x+side*(5+edge)/2,z,(edge-5)/2,d*end)
    }
    continue
  }
  for(const [depth,fraction] of [[104,.29],[94,.49],[80,.67],[60,.82],[38,.93]]){
    const edge=w*fraction
    if(edge>5)solid(x+side*(5+edge)/2,z,(edge-5)/2,depth)
  }
}
for(const [x,z,h] of trunks)solid(x,z,.22+h*.055,.22+h*.055)
for(let i=0;i<8;i++){
  const x=-55+i*2.45,z=-97+Math.sin(i)*.35
  if(Math.abs(x-riverX(z))>=1.8)solid(x,z,.88,.88)
}
for(const [x,z,,kind] of LANDMARKS)for(const sign of [-1,1]){
  if(kind==='camp')solid(x+sign*2.9,z,1.43,1.5)
  else if(kind!=='mine')for(let i=0;i<4;i++)solid(x+sign*(i?3.68:1.74),z+(i<2?-2.55:i===2?0:2.55),.8,.8)
}
const pondRows=bins.map((_,i)=>PONDS.filter(([,z,,d])=>Math.abs(i-WILD_DEPTH-z)<=d+1))
// Segment distance in each pond's unit circle also handles a stationary point.
function inPond(x,z,u=x,v=z){
  for(const [a,b,w,d] of z===v?pondRows[Math.floor(z)+WILD_DEPTH]:PONDS){
    if(Math.max(z,v)<=b-d||Math.min(z,v)>=b+d||Math.max(x,u)<=a-w||Math.min(x,u)>=a+w)continue
    const px=(x-a)/w,pz=(z-b)/d,dx=(u-x)/w,dz=(v-z)/d
    const t=clamp(-(px*dx+pz*dz)/(dx*dx+dz*dz||1),0,1)
    if((px+dx*t)**2+(pz+dz*t)**2<1-EPS)return true
  }
  return false
}
function inside(x,z){
  for(const o of bins[Math.floor(z)+WILD_DEPTH]||[])if(x>o.l&&x<o.r&&z>o.t&&z<o.b)return o
}
// Segment against open boxes. Walking along an edge is legal.
function blocked(x,z,u,v){
  const dx=u-x,dz=v-z
  for(let i=Math.floor(z)+WILD_DEPTH;i<=Math.floor(v)+WILD_DEPTH;i++)for(const o of bins[i]){
    if(i>Math.floor(z)+WILD_DEPTH&&o.t<i-WILD_DEPTH||x<=o.l&&u<=o.l||x>=o.r&&u>=o.r||v<=o.t||z>=o.b)continue
    const a=dx?(o.l-x)/dx:-Infinity,b=dx?(o.r-x)/dx:Infinity
    if(Math.max(0,Math.min(a,b),dz?(o.t-z)/dz:-Infinity)<Math.min(1,Math.max(a,b),dz?(o.b-z)/dz:Infinity))return true
  }
  return false
}
const market=(x,z)=>x>=-73&&x<=-28&&z>=0&&z<=30
const square=(x,z)=>x>=-28&&x<=108&&z>0&&z<=72
export const westPass=(x,z)=>x>=-28&&x<=-26&&z>=20&&z<=24
const arena=(x,z)=>z>=72&&Math.abs(x)<=VENUE_X&&z<=VENUE_END
export function walkable(x,z,upper=false,removed){
  if(dungeonAt(x))return dungeonWalkable(x,z,0,removed)
  if(isMineX(x))return mineWalkable(x,z)
  if(inPilot(x,z))return !pilotBlocked(x,z,upper)
  const cx=instanceCenter(x)
  if(cx)return Math.abs(x-cx)<=26&&Math.abs(z+40)<=26
  if(market(x,z))return !inside(x,z)
  if(arena(x,z))return !onBarrier(x,z)&&!curtain.some(b=>Math.abs(x-b.x)<=b.rx&&Math.abs(z-b.z)<=b.rz)
  if(z>0)return square(x,z)&&!inside(x,z)&&(z>=14||Math.abs(x-riverX(z))>=riverHalf(z)-EPS||onDeck(z))
  if(!Number.isFinite(x+z)||z< -WILD_DEPTH||Math.abs(x)>(z<0?WILD_HALF:4.1))return false
  return !inside(x,z)&&!inPond(x,z)&&(Math.abs(x-riverX(z))>=riverHalf(z)-EPS||onDeck(z))
}
export function clampPoint(x,z,upper=false){
  if(dungeonAt(x))return dungeonClamp(x,z)
  if(isMineX(x))return mineClamp(x,z)
  if(!Number.isFinite(x+z))return {x:0,z:3}
  const cx=instanceCenter(x)
  if(cx){
    x=clamp(x,cx-26,cx+26)
    z=clamp(z,-66,-14)
    return {x,z}
  }
  const plaza=x<=-28&&z>=0&&z<=30
  if(z>72||arena(x,z)){
    x=clamp(x,-VENUE_X,VENUE_X)
    z=Math.min(z,VENUE_END)
    const court=courtAt({x,z})
    if(walkable(x,z))return {x,z}
    // A click on a barrier should finish at its nearest accessible face.
    let nearest,dist=Infinity
    function considerFace(a,b){
      const d=(a-x)**2+(b-z)**2
      if(d<dist&&walkable(a,b)&&b>=72&&courtAt({x:a,z:b})===court){nearest={x:a,z:b};dist=d}
    }
    for(const b of court?barriers:curtain)for(const side of [-1,1]){
      considerFace(b.x+side*(b.rx+.02),clamp(z,b.z-b.rz,b.z+b.rz))
      considerFace(clamp(x,b.x-b.rx,b.x+b.rx),b.z+side*(b.rz+.02))
    }
    return nearest
  }
  if(plaza)x=Math.max(x,-73)
  else if(!square(x,z)){
    z=clamp(z,-WILD_DEPTH,72)
    if(z===0&&Math.abs(x)>4.1)z=-.05
    x=z>0?clamp(x,-28,108):clamp(x,-WILD_HALF,WILD_HALF)
  }
  if(walkable(x,z,upper))return {x,z}
  if(inPilot(x,z)){
    // Find a nearby dry point on the same shore or a valid deck edge.
    for(let r=.125;r<18;r+=.25)for(let i=0;i<32;i++){
      const a=x+r*Math.cos(i*Math.PI/16),b=z+r*Math.sin(i*Math.PI/16)
      if(inPilot(a,b)&&walkable(a,b,upper))return {x:a,z:b}
    }
  }
  let best,dist=Infinity
  function consider(a,b){
    const d=(x-a)**2+(z-b)**2
    if(d<dist&&walkable(a,b)){best={x:a,z:b};dist=d}
  }
  for(const o of solids){
    const a=clamp(x,o.l-.01,o.r+.01),b=clamp(z,o.t-.01,o.b+.01)
    consider(o.l-.01,b);consider(o.r+.01,b);consider(a,o.t-.01);consider(a,o.b+.01)
  }
  // Orthogonal projections onto banks, bridge edges, and ponds.
  for(let i=1;i<COURSE.length;i++){
    const [a,b]=COURSE[i-1],[u,v]=COURSE[i],dz=v-b
    for(const side of [-1,1]){
      const k=side*riverHalf(b),dx=u-a+side*riverHalf(v)-k
      const t=clamp(((x-a-k)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1)
      consider(a+k+dx*t,b+dz*t)
    }
  }
  for(const b of BRIDGES)consider(x,clamp(z,b-deck,b+deck))
  for(const [a,b,w,d] of PONDS){
    if(Math.abs(x-a)>w||Math.abs(z-b)>d)continue
    const angle=Math.atan2((z-b)/d,(x-a)/w)
    consider(a+w*Math.cos(angle),b+d*Math.sin(angle))
  }
  return best
}
// Split the channel into convex trapezoids, excluding bridge decks.
const cuts=[14,...COURSE.map(p=>p[1]),...BRIDGES.flatMap(z=>[z-deck,z+deck])].sort((a,b)=>a-b)
const water=[]
for(let i=1;i<cuts.length;i++){
  const a=cuts[i-1],b=cuts[i]
  if(a<14&&!onDeck((a+b)/2))water.push({a,b,x:riverX(a),s:(riverX(b)-riverX(a))/(b-a)})
}
const waterStart=bins.map((_,i)=>{const n=water.findIndex(w=>w.b>i-WILD_DEPTH);return n<0?water.length:n})
function clearVenue(x,z,u,v){
  const start=courtAt({x,z}),end=courtAt({x:u,z:v})
  if(start!==end)return false
  // Check all three separating axes so even a diagonal through a corner
  // is blocked. A route on the concourse can never cut through the court.
  const dx=u-x,dz=v-z
  for(const b of start?barriers:walls){
    if(Math.max(x,u)<b.x-b.rx||Math.min(x,u)>b.x+b.rx||
       Math.max(z,v)<b.z-b.rz||Math.min(z,v)>b.z+b.rz)continue
    if(Math.abs(dx*(b.z-z)-dz*(b.x-x))<=b.rz*Math.abs(dx)+b.rx*Math.abs(dz)+EPS)return false
  }
  return true
}
// Keep a second entry for colliding movement edges. Shots use one slot.
// Exact endpoints, direction and level must match. Dynamic actor checks
// (smoke, pursuit, gates and skill requirements) remain in their callers.
function staticQuery(test,keepPrevious=false){
  const slots=new Array(65536)
  const previous=keepPrevious?new Array(slots.length):null
  return function(x,z,u,v,upper=false,targetUpper=false){
    const hash=(Math.imul(x*16,73856093)^Math.imul(z*16,19349663)^
      Math.imul(u*16,83492791)^Math.imul(v*16,15485863))
    // Tile centres share low bits. Mix high bits before selecting a slot.
    const index=Math.imul(hash^(hash>>>16),0x9e3779b1)>>>16
    let hit=slots[index]
    if(hit&&hit.x===x&&hit.z===z&&hit.u===u&&hit.v===v&&hit.upper===upper&&hit.targetUpper===targetUpper)return hit.value
    if(previous&&hit){
      const older=previous[index]
      if(older&&older.x===x&&older.z===z&&older.u===u&&older.v===v&&older.upper===upper&&older.targetUpper===targetUpper){
        previous[index]=hit
        slots[index]=older
        return older.value
      }
      hit=older
    }
    const value=test(x,z,u,v,upper,targetUpper)
    if(previous)previous[index]=slots[index]
    if(hit){hit.x=x;hit.z=z;hit.u=u;hit.v=v;hit.upper=upper;hit.targetUpper=targetUpper;hit.value=value;slots[index]=hit}
    else slots[index]={x,z,u,v,upper,targetUpper,value}
    return value
  }
}
const staticShot=staticQuery(surfaceShot)
export function clearShot(x,z,u,v,upper=false,targetUpper=false,removed){
  if(dungeonAt(x)||dungeonAt(u))return dungeonSight(x,z,u,v,removed)
  if(isMineX(x)||isMineX(u))return mineLine(x,z,u,v)
  return staticShot(x,z,u,v,upper,targetUpper)
}
function surfaceShot(x,z,u,v,upper=false,targetUpper=false){
  if(inPilot(x,z)&&inPilot(u,v))return walkable(x,z,upper)&&walkable(u,v,targetUpper)&&
    !pilotCover(x,pilotTravel(x,z,upper)+1.46,z,u,pilotTravel(u,v,targetUpper)+1.12,v)
  // Water and ponds interrupt travel, but are below the projectile.
  if(z<0&&v<0&&Math.max(Math.abs(x),Math.abs(u))<=WILD_HALF&&Math.min(z,v)>=-WILD_DEPTH)
    return z<=v?!blocked(x,z,u,v):!blocked(u,v,x,z)
  const court=courtAt({x,z})
  if(court&&court===courtAt({x:u,z:v}))return walkable(x,z)&&walkable(u,v)
  return clearLine(x,z,u,v)
}
const staticLine=staticQuery(surfaceLine,true)
export function clearLine(x,z,u,v,upper=false,removed){
  if(removed?.length&&x>=5000)return dungeonLine(x,z,u,v,false,removed)
  if(x>=5000||u>=5000||isMineX(x)||isMineX(u))return surfaceLine(x,z,u,v,upper)
  return staticLine(x,z,u,v,upper)
}
function surfaceLine(x,z,u,v,upper=false){
  if((x>=5000||u>=5000)&&(dungeonAt(x)||dungeonAt(u)))return dungeonLine(x,z,u,v)
  if(isMineX(x)||isMineX(u))return mineLine(x,z,u,v)
  if(upper&&inPilot(x,z))return walkable(x,z,true)&&inPilot(u,v)&&pilotClear(x,z,u,v,true)
  if(!walkable(x,z)||!walkable(u,v))return false
  if(instanceAt(x)!==instanceAt(u))return false

  if(instanceCenter(x))return true
  return clearWild(x,z,u,v)
}
// Static graph nodes and the clamped destination already passed walkable().
function clearWild(x,z,u,v){
  if(z>v)return clearWild(u,v,x,z)
  if(arena(x,z)&&arena(u,v))return clearVenue(x,z,u,v)
  if(arena(x,z))return false
  if(arena(u,v)){
    if(z>=72)return false
    const cross=x+(u-x)*(72-z)/(v-z)
    return Math.abs(cross)<gateHalf&&clearVenue(cross,72,u,v)&&clearTownAndWild(x,z,cross,72)
  }
  return clearTownAndWild(x,z,u,v)
}
function clearTownAndWild(x,z,u,v){
  // clearWild orders the endpoints southward. Preserve the wilderness side
  // before clipping turns it into a point on the market's north boundary.
  if(z<0&&market(u,v))return false
  // A segment with both ends inside the rectangular survey never needs clipping.
  if(inPilot(x,z)&&inPilot(u,v))return pilotClear(x,z,u,v)
  const clip=pilotClip(x,z,u,v)
  if(!clip)return clearLegacy(x,z,u,v)
  const [start,end]=clip,dx=u-x,dz=v-z
  const a=x+dx*start,b=z+dz*start,c=x+dx*end,d=z+dz*end
  return (!start||clearLegacy(x,z,a,b))&&pilotClear(a,b,c,d)&&(end===1||clearLegacy(c,d,u,v))
}
function clearLegacy(x,z,u,v){
  // Two arches connect the market to the square.
  if(market(x,z)||market(u,v)){
    if(z<0)return false
    if(Math.max(x,u)<=-28){
      if(v>30&&x< -28)return false
      return !blocked(x,z,u,v)
    }
    const cross=z+(v-z)*(-28-x)/(u-x)
    if(Math.abs(cross-8)>2+EPS&&Math.abs(cross-22)>2+EPS)return false
  }
  if(blocked(x,z,u,v)||inPond(x,z,u,v))return false
  if(z===72&&v===72&&Math.min(x,u)<-26&&Math.max(x,u)>26)return false
  if(z>=14)return true
  if(z===v)return onDeck(z)||(x-riverX(z))*(u-riverX(z))>=0
  const slope=(u-x)/(v-z)
  if(z<=0&&v>=0&&!market(x,z)&&Math.abs(x-slope*z)>4.1+EPS)return false
  for(let i=waterStart[Math.floor(z)+WILD_DEPTH];i<water.length;i++){
    const {a,b,x:r,s}=water[i]
    if(v<a)break
    if(z>=b||v===a)continue
    const lo=Math.max(z,a),hi=Math.min(v,b)
    const dl=x+slope*(lo-z)-r-s*(lo-a),dh=x+slope*(hi-z)-r-s*(hi-a)
    const l=riverHalf(lo),h=riverHalf(hi)
    if(Math.min(dl-l,dh-h)<-EPS&&Math.max(dl+l,dh+h)>EPS)return false
  }
  return true
}
// Static routing landmarks. The shore polygon circumscribes each ellipse.
const cornerSolids=solids.slice()
// Skyhold has one entrance. Overlapping strips seal the seams at each bend.
for(const k of [-1,1]){
  solid(325+k*33,-105,11,18.01)
  for(let i=1;i<skyTrail.length;i++){
    const a=skyTrail[i-1],b=skyTrail[i]
    const edge=(a.x+b.x)/2+k*2.65,foot=325+k*44
    solid((edge+foot)/2,b.z+.501,Math.abs(edge-foot)/2,.501)
  }
}
solid(325,-134,44,11)
const nodes=[]
function add(x,z){if(walkable(x,z))nodes.push({x,z})}
for(const [x,z] of pilotNodes)add(x,z)
for(const [x,z,w,d] of PONDS)for(let i=0;i<16;i++){
  const a=i*Math.PI/8
  add(x+1.03*w*Math.cos(a),z+1.03*d*Math.sin(a))
}
for(const k of [-1,1]){
  for(const z of [...cuts,...BRIDGES])add(riverX(z)+k*(riverHalf(z)+.02),z)

  add(k*4.04,0)
  for(const z of [-.18,.18])add(k*4.04,z)
}
for(const z of [20,22,24])add(-28,z)
for(let x=-26;x<=108;x+=12)for(let z=5;z<72;z+=12)add(x,z)
add(0,71.8)
for(const z of [6,8,10])for(const x of [-28,-15.5])add(x,z)
for(const o of cornerSolids)for(const x of [o.l-.015,o.r+.015])for(const z of [o.t-.015,o.b+.015])add(x,z)
for(const k of [-1,1]){
  for(let z=-145;z<=-9;z+=16)add(325+k*44.1,z)
  for(let x=281;x<=369;x+=11)add(x,k<0?-145.1:-8.9)
}
for(const {x,z} of skyTrail)add(x,z)
for(const x of [305,315,325,335,345])for(const z of [-89,-105,-121])add(x,z)
// Keep the moat banks connected within the 22-unit routing radius.
for(const r of [30.5,50])for(let i=-3;i<=3;i++){
  for(const side of [-r,r]){
    add(castle.x+side,castle.z+i*r/3)
    add(castle.x+i*r/3,castle.z+side)
  }
}
for(const dz of [15,25,40])add(castle.x,castle.z+dz)
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const visible=(a,b)=>clearLine(a.x,a.z,b.x,b.z)
function routeGraph(nodes){
  const costs=nodes.map(a=>Float64Array.from(nodes,b=>visible(a,b)?distance(a,b):Infinity))
  const next=nodes.map(()=>Uint16Array.from(nodes,(_,i)=>i))
  const n=nodes.length
  for(let k=0;k<n;k++)for(let i=0;i<n;i++){
    const row=costs[i],via=costs[k],step=next[i],base=row[k],first=step[k]
    if(base===Infinity||i===k)continue
    for(let j=0;j<n;j++){
      const d=base+via[j]
      if(d<row[j]-EPS){row[j]=d;step[j]=first}
    }
  }
  return {nodes,costs,next,n}
}
// Bound visibility checks to nearby cells. Cache static edges on first use.
// The small arena graphs below still use the original all-pairs solution.
const cell=22,grid=new Map()
const bucket=(x,z)=>Math.floor(x/cell)+100*Math.floor(z/cell)
for(let x=5-WILD_HALF;x<=WILD_HALF;x+=15)for(let z=5+OLD_NORTH;z<0;z+=15)add(x,z)
for(let x=5-WILD_HALF;x<=WILD_HALF;x+=15)for(let z=OLD_NORTH-10;z>=NORTH_Z;z-=15)add(x,z)
for(const [i,p] of nodes.entries()){
  const key=bucket(p.x,p.z)
  if(!grid.has(key))grid.set(key,[])
  grid.get(key).push(i)
}
// Index the actual trail segments once. The two pilot lanes predate the climb flag.
// A click near a switchback must connect to a visible section on the same shelf.
const trailCells=new Map()
for(const lane of pilotLanes){
  if(!lane.climb&&!/^(Flint Spine|Copper Crown) .* (Ascent|Escape)$/.test(lane.name))continue
  const points=lane.name.startsWith('Cloudstep ')?
    cloudPaths[lane.name.endsWith('Escape')?1:0]:lane.points_XZY
  const line=points.map(([x,z])=>({x,z}))
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],dx=b.x-a.x,dz=b.z-a.z
    if(!dx&&!dz)continue
    const edge={line,i,a,dx,dz,len2:dx*dx+dz*dz}
    for(let x=Math.floor((Math.min(a.x,b.x)-8)/cell);x<=Math.floor((Math.max(a.x,b.x)+8)/cell);x++)
      for(let z=Math.floor((Math.min(a.z,b.z)-8)/cell);z<=Math.floor((Math.max(a.z,b.z)+8)/cell);z++){
        const key=x+100*z
        if(!trailCells.has(key))trailCells.set(key,[])
        trailCells.get(key).push(edge)
      }
  }
}
function attachments(p,edges){
  const nearest=new Map()
  for(const {line,i,a,dx,dz,len2} of edges){
    const t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/len2,0,1)
    const q={x:a.x+t*dx,z:a.z+t*dz},d=distance(p,q)
    if(d>8||d>=(nearest.get(line)?.d??Infinity))continue
    nearest.set(line,{q,d,index:i-1+t})
  }
  return nearest
}
function trailPath(start,end){
  const left=trailCells.get(bucket(start.x,start.z)),right=trailCells.get(bucket(end.x,end.z))
  if(!left||!right)return
  const exits=attachments(end,right)
  let best,score=Infinity
  for(const [line,a] of attachments(start,left)){
    const b=exits.get(line)
    if(!b||a.d+b.d>=score)continue
    const dir=a.index<b.index?1:-1
    const path=[]
    const append=p=>{
      const prev=path.at(-1)??start
      if(distance(prev,p)<EPS)return true
      if(!visible(prev,p))return false
      path.push({x:p.x,z:p.z})
      return true
    }
    if(!append(a.q))continue
    let valid=true
    for(let j=dir>0?Math.floor(a.index)+1:Math.ceil(a.index)-1;(b.index-j)*dir>EPS;j+=dir){
      if(!append(line[j])){valid=false;break}
    }
    if(!valid||!append(b.q)||!append(end)||!path.length)continue
    // Keep the measured turns and gate marks. Remove only redundant straight
    // checkpoints, and test the longer leg against the same collision function.
    for(let i=path.length-2;i>=0;i--){
      const p=i?path[i-1]:start,q=path[i],r=path[i+1]
      if(distance(p,q)+distance(q,r)-distance(p,r)<1e-6&&visible(p,r))path.splice(i,1)
    }
    best=path
    score=a.d+b.d
  }
  return best
}

// Candidate lists are bounded by the fixed landmark grid. Do not raycast until
// a candidate actually reaches the head of the search queue.
function candidates(p,radius=cell){
  const edges=[],key=bucket(p.x,p.z),span=Math.ceil(radius/cell)
  for(let r=-span;r<=span;r++)for(let c=-span;c<=span;c++){
    const ids=grid.get(key+r*100+c)
    if(!ids)continue
    for(const i of ids){
      const q=nodes[i]
      if(q===p||Math.abs(q.x-p.x)>radius||Math.abs(q.z-p.z)>radius)continue
      const d=distance(p,q)
      if(d<=radius)edges.push({i,d,clear:undefined})
    }
  }
  return edges
}
function staticEdges(i){
  return nodes[i].edges??=candidates(nodes[i])
}
const staticReach=staticQuery(clearWild)
function canReach(p,q){
  return staticReach(p.x,p.z,q.x,q.z)
}
const failedPaths=new Set(),isolatedGoals=new Set()
function remember(cache,key){
  if(cache.size>=512)cache.delete(cache.values().next().value)
  cache.add(key)
}
function wildPath(start,end,maxExpanded=Infinity){
  const key=start.x+','+start.z+'>'+end.x+','+end.z
  const goal=end.x+','+end.z
  if(failedPaths.has(key)||isolatedGoals.has(goal))return []
  function failed(){
    remember(failedPaths,key)
    return []
  }
  const costs=new Map(),from=new Map(),tails=new Map()
  const open=[]
  function tail(i){
    if(!tails.has(i))tails.set(i,canReach(nodes[i],end))
    return tails.get(i)
  }
  // A disconnected destination previously forced an exhaustive search from
  // the populated side. Prove isolation via incoming edges, or fall back to
  // the full forward search. A probe limit never rejects an unexamined route.
  function isolated(){
    const seen=new Set()
    const entry=i=>costs.has(i)||distance(start,nodes[i])<=cell&&canReach(start,nodes[i])
    for(const {i} of candidates(end,2*cell)){
      if(!tail(i))continue
      if(entry(i))return false
      seen.add(i)
      if(seen.size>16)return false
    }
    if(!seen.size)remember(isolatedGoals,goal)
    for(const i of seen){
      for(const edge of staticEdges(i)){
        const j=edge.i
        if(seen.has(j))continue
        const reverse=staticEdges(j).find(e=>e.i===i)
        if(!(reverse.clear??=canReach(nodes[j],nodes[i])))continue
        if(entry(j))return false
        seen.add(j)
        if(seen.size>16)return false
      }
    }
    return true
  }
  function push(edge,g,parent){
    const i=edge.i
    if(edge.clear===false||g>=(costs.get(i)??Infinity)-EPS)return
    const f=g+1.08*distance(nodes[i],end)
    let k=open.length
    while(k>0){
      const up=(k-1)>>1
      if(open[up].f<=f)break
      open[k]=open[up];k=up
    }
    open[k]={i,g,f,edge,parent}
  }
  function pop(){
    const first=open[0],last=open.pop()
    if(open.length){
      let k=0
      while(k*2+1<open.length){
        let j=k*2+1
        if(j+1<open.length&&open[j+1].f<open[j].f)j++
        if(last.f<=open[j].f)break
        open[k]=open[j];k=j
      }
      open[k]=last
    }
    return first
  }
  for(const edge of candidates(start))push(edge,edge.d,-1)
  let expanded=0
  while(open.length){
    const {i,g,edge,parent}=pop()
    if(g>=(costs.get(i)??Infinity)-EPS)continue
    if(!(edge.clear??=canReach(parent===-1?start:nodes[parent],nodes[i])))continue
    costs.set(i,g)
    from.set(i,parent)
    if(distance(nodes[i],end)<=2*cell&&tail(i)){
      const path=[end]
      for(let j=i;j!==-1;j=from.get(j)){
        const prev=from.get(j)===-1?start:nodes[from.get(j)]
        if(!visible(prev,path.at(-1)))path.push({x:nodes[j].x,z:nodes[j].z})
      }
      return path.reverse()
    }
    if(++expanded>maxExpanded)return []
    if(expanded===48&&isolated())return failed()
    for(const next of staticEdges(i))push(next,g+next.d,i)
  }
  return failed()
}
function around(boxes,margin){
  const corners=[]
  for(const b of boxes)for(const i of [-1,1])for(const j of [-1,1]){
    const x=b.x+i*(b.rx+margin),z=b.z+j*(b.rz+margin)
    if(z>=72&&walkable(x,z))corners.push({x,z})
  }
  return routeGraph(corners)
}
const lobbyRoutes=around(walls,.32),courtRoutes=around(barriers,.12)
// Try both shoulders before spending a graph search on a local trunk.
export function blockingTree(x,z){
  if(inPilot(x,z))return trunkAt(x,z)
  if(z>0&&z<60&&x>=-104&&x<=100)
    return townTrees.find(t=>Math.abs(x-t.x)<t.walkRadius&&Math.abs(z-t.z)<t.walkRadius)
}
function treeBypass(a,b){
  const d=distance(a,b)
  if(d<.01)return
  const dx=(b.x-a.x)/d,dz=(b.z-a.z)/d
  for(let k=0;k<=d;k+=.38){
    const t=blockingTree(a.x+k*dx,a.z+k*dz)
    if(!t)continue
    const span=t.walkRadius*(t.z>0?1.44:1)+.09
    const near=(a.x-t.x)*dz-(a.z-t.z)*dx>0?1:-1
    for(const side of [near,-near]){
      const x=t.x+side*dz*span,z=t.z-side*dx*span
      const mid={x,z}
      if(visible(a,mid)&&visible(mid,b))return [mid,b]
      const left={x:x-dx*span,z:z-dz*span},right={x:x+dx*span,z:z+dz*span}
      if(visible(a,left)&&visible(left,right)&&visible(right,b))return [left,right,b]
    }
    return
  }
}
const surfaceRoutes=new Map()
import {corridor} from './grid-regions.js'
import {tileSearch,directTiles,tileDistance} from './tile-search.js'
import {dungeonFloor} from './dungeons.js'
import {mineComponent} from './mines.js'

export const gridStats={tileNodes:0,regionNodes:0,regionHits:0,exactHits:0,replans:0,blocked:0,waiting:0,disconnected:0}
import {gridSize} from './creature-size.js'
export {gridSize}
export function gridCenter(a,x,z){
  const shift=gridSize(a)%2*.5
  return {x:Math.round(x-shift)+shift,z:Math.round(z-shift)+shift}
}
const cells=new Map(),paths=new Map(),jobs=new Map()
const rememberGrid=(m,k,v,limit)=>{
  m.delete(k)
  if(m.size>=limit)m.delete(m.keys().next().value)
  m.set(k,v)
  return v
}
function layerAt(x,z,upper){
  return upper?'deck':dungeonAt(x)?'d'+dungeonAt(x).index+'f'+dungeonFloor(x,z):isMineX(x)?'mine'+mineComponent(x,z):instanceCenter(x)?instanceAt(x):'surface'
}
// Rocks remain after depletion. Block ground tiles, leaving mining sight lines open.
// A deposit on a grid boundary can occupy two or four tiles.
const resourceTiles=new Set()
const resourceKey=(x,z)=>Math.floor(x)*65536+Math.floor(z)
// The two furnaces each occupy four cells. A ray may still reach the
// hearth for crafting. A character in an old save can step out normally.
for(const {x,z} of miningForges)for(const i of [-1,0])for(const j of [-1,0])
  resourceTiles.add(resourceKey(x+i,z+j))
for(const [,x,z] of oreSites){
  for(let i=Math.floor(x)-1;i<=Math.floor(x)+1;i++)
    for(let j=Math.floor(z)-1;j<=Math.floor(z)+1;j++)
      if((i+.5-x)**2+(j+.5-z)**2<=1)resourceTiles.add(resourceKey(i,j))
}
function fits(a,x,z,upper){
  const size=gridSize(a),r=(size-1)/2
  for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)
    if(!upper&&resourceTiles.has(resourceKey(x+i,z+j))||!walkable(x+i,z+j,upper,a?.gridOverlay?.removed)||a?.gridOverlay?.blocked?.(x+i,z+j,upper))return false
  return true
}
export function gridSweep(a,x,z,u,v,upper=false){
  if(!Number.isFinite(x+z+u+v))return false
  const size=gridSize(a),r=(size-1)/2
  if(x===u&&z===v)return fits(a,u,v,upper)
  const dx=u-x,dz=v-z
  if(Math.max(Math.abs(dx),Math.abs(dz))>1.000001){
    const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz)))
    if(n>4096)return false
    for(let i=0;i<n;i++)if(!gridSweep(a,x+dx*i/n,z+dz*i/n,x+dx*(i+1)/n,z+dz*(i+1)/n,upper))return false
    return true
  }
  if(!fits(a,u,v,upper)||dx&&dz&&(!fits(a,x,v,upper)||!fits(a,u,z,upper)))return false
  const edge=a?.gridOverlay?.edge
  if(edge&&(!edge(x,z,u,v)||dx&&dz&&(!edge(x,z,x,v)||!edge(x,z,u,z)||!edge(x,v,u,v)||!edge(u,z,u,v))))return false
  const diagonal=dx!==0&&dz!==0,removed=a?.gridOverlay?.removed
  for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
    const X=x+i,Z=z+j,U=u+i,V=v+j
    if(!clearLine(X,Z,U,V,upper,removed)||diagonal&&(!clearLine(X,Z,X,V,upper,removed)||!clearLine(X,Z,U,Z,upper,removed)||
       !clearLine(X,V,U,V,upper,removed)||!clearLine(U,Z,U,V,upper,removed)))return false
  }
  return true
}
export function nearestGrid(a,x,z,upper=false){
  if(!Number.isFinite(x+z))return null
  const p=gridCenter(a,x,z),layer=layerAt(x,z,upper),valid=walkable(x,z,upper,a?.gridOverlay?.removed)
  for(let r=0;r<=8;r++){
    let best,d=Infinity
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
      if(Math.max(Math.abs(i),Math.abs(j))!==r)continue
      const u=p.x+i,v=p.z+j,cost=(u-x)**2+(v-z)**2
      if(cost>=d||!fits(a,u,v,upper)||valid&&(layerAt(u,v,upper)!==layer||!clearLine(x,z,u,v,upper,a?.gridOverlay?.removed)))continue
      best={x:u,z:v};d=cost
    }
    if(best)return best
  }
  return null
}
function edgeCheck(a,upper,profile){
  let map=cells.get(profile)
  if(!map)map=rememberGrid(cells,profile,new Map(),64)
  const singleStatic=gridSize(a)===1&&!a?.gridOverlay
  return function step(x,z,u,v){
    const key=(x*32768+z)*16+(u-x+1)*3+(v-z+1)
    if(a?.gridOverlay?.edge&&!a.gridOverlay.edge(x,z,u,v))return false
    const hit=map.get(key)
    if(hit!==undefined)return hit
    // Each directed cardinal sweep checks its landing tile. Together the
    // four sides cover both corners and the destination of a diagonal.
    if(singleStatic&&Math.abs(u-x)===1&&Math.abs(v-z)===1){
      const clear=step(x,z,x,v)&&step(x,z,u,z)&&step(x,v,u,v)&&step(u,z,u,v)&&clearLine(x,z,u,v,upper)
      return rememberGrid(map,key,clear,64000)
    }
    return rememberGrid(map,key,gridSweep(a,x,z,u,v,upper),64000)
  }
}
// Complete geometry work off the decision boundary. The actor still has to
// request the same start, destination and permissions on its next turn.
const pendingRoutes=new Map()
export function serviceRoutes(limit=2){
  const stop=performance.now()+limit
  for(const [actor,task] of [...pendingRoutes]){
    if(performance.now()>=stop)break
    pendingRoutes.delete(actor)
    if(jobs.has(task.key))task.resume()
  }
}
function noPath(reason){
  gridStats[reason]++
  return Object.defineProperty([],'reason',{value:reason})
}
export function pathTo(x,z,tx,tz,upper=false,targetUpper=false,maxExpanded=Infinity,actor=null){
  if(!Number.isFinite(x+z+tx+tz)||instanceAt(x)!==instanceAt(tx)||dungeonAt(x)!==dungeonAt(tx))return noPath('disconnected')
  if(upper!==targetUpper)return surfacePath(x,z,tx,tz,upper,targetUpper,maxExpanded,actor)
  const start=nearestGrid(actor,x,z,upper),end=nearestGrid(actor,tx,tz,upper)
  if(!start||!end)return noPath('blocked')
  const layer=layerAt(start.x,start.z,upper)
  if(layer!==layerAt(end.x,end.z,upper))return noPath('disconnected')
  const overlay=actor?.gridOverlay
  const profile=[layer,gridSize(actor),overlay?.instance??'',overlay?.revision??0,actor?.agilityLevel??0].join(':')
  const key=[profile,start.x,start.z,end.x,end.z].join('/')
  const copy=route=>route.map(p=>({...p}))
  const hit=paths.get(key)
  if(hit){
    const valid=!overlay?.edge||hit.every((to,i)=>{
      const from=i?hit[i-1]:start
      return overlay.edge(from.x,from.z,to.x,to.z)
    })
    if(valid){gridStats.exactHits++;return copy(hit)}
    paths.delete(key)
  }
  const step=edgeCheck(actor,upper,profile)
  const save=route=>{
    if(!route.length)route=[end]
    if(route.length<=512)rememberGrid(paths,key,copy(route),512)
    return route
  }
  let job=jobs.get(key)
  // A suspended static search already tested the straight route.
  if(!job||overlay){
    const straight=directTiles(start,end,step)
    if(straight)return save(straight)
  }
  const budget={left:Math.min(maxExpanded,actor?192:16000)}
  if(!job){
    const route=tileDistance(start,end)>=32&&
      (!Number.isFinite(maxExpanded)||actor?.rosterId)&&corridor(start,end,profile,step,gridStats)
    job={via:route||[],nodes:[],from:start,work:{}}
  }else gridStats.replans++
  while(true){
    const goal=job.via[0]??end
    // Only new corridor legs need another line check. Recheck live overlays.
    const checkLine=overlay||(!job.work.queue&&(job.via.length||job.nodes.length))
    const leg=(checkLine?directTiles(job.from,goal,step):null)??tileSearch(job.from,goal,step,budget,gridStats,job.work)
    if(leg===undefined){
      rememberGrid(jobs,key,job,512)
      if(actor){
        const owner=actor.routeOwner??actor
        const old=pendingRoutes.get(owner)
        if(old&&old.key!==key)jobs.delete(old.key)
        if(pendingRoutes.size>=512&&!old)pendingRoutes.delete(pendingRoutes.keys().next().value)
        pendingRoutes.set(owner,{key,resume:()=>pathTo(x,z,tx,tz,upper,targetUpper,32,actor)})
      }
      return noPath('waiting')
    }
    if(!leg){
      if(job.via.length||job.nodes.length){
        job={via:[],nodes:[],from:start,work:{}}
        gridStats.replans++
        continue
      }
      jobs.delete(key)
      return noPath('disconnected')
    }
    job.nodes.push(...leg)
    if(!job.via.length){jobs.delete(key);return save(job.nodes)}
    job.from=job.via.shift();job.work={}
  }
}

function surfacePath(x,z,tx,tz,upper,targetUpper,maxExpanded,actor){
  const start={x,z},end=clampPoint(tx,tz,targetUpper)
  if(upper||targetUpper){
    if(upper&&pilotDeck(x,z)===null||targetUpper&&pilotDeck(end.x,end.z)===null)return []
    if(upper&&targetUpper)return [end]
    // A change of layer requires a real trip to a fork, even at identical X,Z.
    const score=f=>tileDistance(start,f)+tileDistance(end,f)
    const ordered=pilotForks.slice().sort((a,b)=>score(a)-score(b))
    for(const f of ordered){
      const leg=upper?pathTo(f.x,f.z,end.x,end.z,false,false,maxExpanded,actor):pathTo(x,z,f.x,f.z,false,false,maxExpanded,actor)
      if(leg.reason==='waiting')return leg
      if(leg.length)return upper?[{...f},...leg]:[...leg,end]
    }
    return []
  }
  if(inPilot(x,z)&&inPilot(end.x,end.z)){
    const down=pilotStairs(start,end)
    if(down)return down
    const up=pilotStairs(end,start)
    if(up)return [...up.slice(0,-1).reverse(),end]
  }
  const nearby=distance(start,end)<=12
  if(nearby&&visible(start,end))return [end]
  if(nearby&&!arena(x,z)){
    const around=treeBypass(start,end)
    if(around)return around
  }
  if(inPilot(x,z)&&inPilot(end.x,end.z)){
    const climb=trailPath(start,end)
    if(climb)return climb
  }
  if(!nearby&&visible(start,end))return [end]
  if(instanceCenter(x)||!walkable(x,z))return []
  const court=courtAt(start)
  if(court!==courtAt(end))return []
  const fromArena=arena(x,z),toArena=arena(end.x,end.z)
  if(!fromArena&&!toArena)return wildPath(start,end,maxExpanded)
  if(fromArena!==toArena){
    // Route each side to the same point in the open south gate.
    const gate={x:0,z:72}
    const leg=(a,b)=>visible(a,b)?[b]:!arena(a.x,a.z)||!arena(b.x,b.z)?wildPath(a,b):venuePath(a,b,lobbyRoutes)
    const first=leg(start,gate),last=leg(gate,end)
    return first.length&&last.length?[...first,...last]:[]
  }
  return venuePath(start,end,court?courtRoutes:lobbyRoutes)
}
function venuePath(start,end,{nodes,costs,next,n}){
  const tails=[]
  for(let j=0;j<n;j++)if(visible(nodes[j],end))tails.push({j,d:distance(nodes[j],end)})
  let best=Infinity,first,last
  for(let i=0;i<n;i++){
    if(!visible(start,nodes[i]))continue
    const d=distance(start,nodes[i])
    for(const tail of tails){
      const j=tail.j,total=d+costs[i][j]+tail.d
      if(total<best){best=total;first=i;last=j}
    }
  }
  if(!Number.isFinite(best))return []
  const path=[]
  for(let i=first;;i=next[i][last]){
    if(distance(start,nodes[i])>EPS&&distance(end,nodes[i])>EPS)path.push({...nodes[i]})
    if(i===last)break
  }
  path.push(end)
  return path
}

// Keep the starting valley within the scrub and pine belts.
export function region(x,z){
  if(z>=0)return 'town'
  if(z<OLD_NORTH)return northBiome(z)
  const depth=-z+16*Math.sin(x*.019)+8*Math.sin(x*.051+z*.013)
  const east=x+23*Math.sin(z*.016)+7*Math.cos(x*.028-z*.041)
  if(depth>930)return 'frost'
  if(depth>710)return east< -115?'moor':east>160?'clay':'pine'
  if(depth>425)return east< -150?'pine':east>185?'scrub':'moor'
  if(depth>220)return east< -35?'pine':east>100?'clay':'scrub'
  return east< -65||east>105||depth>165?'pine':'scrub'
}

