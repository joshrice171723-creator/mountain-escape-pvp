import {WALL_X,WALL_END} from './duel-venue.js'
const X=48.6,N=127.6
export const stairs=[-1,1].flatMap(s=>[
  // The courtyard endpoint must be a reachable tile center in both directions.
  [{x:s*40+.5,z:120.5,y:0},{x:s*40,z:N,y:5}],
  [{x:s*X,z:140,y:5},{x:s*X,z:152,y:10}]
].flatMap(([a,b])=>[{...a,to:b},{...b,to:a}]))

export const floorName=y=>({0:'Courtyard',5:'Floor 2',10:'Floor 3',37:'Lower roof',45:'Upper roof',114:'Skywatch'})[y]
for(const sign of [-1,1]){
  for(const [a,b] of [
    [{x:sign*X,z:167.1,y:10},{x:sign*68,z:177,y:37}],
    [{x:sign*65.08,z:157.28,y:37},{x:sign*58,z:177,y:45}]
  ])stairs.push({...a,to:b},{...b,to:a})
}
const launch={x:58,z:166,y:45},landing={x:8,z:177,y:114}
stairs.push({...launch,to:landing,sky:true},{...landing,to:launch,sky:true})
function moveSkyLift(h,t){
  // Clear the gold rim before rising, then cross the dome above its crown.
  const u=Math.min(1,t/.09),v=Math.min(1,Math.max(0,(t-.09)/.62)),w=Math.max(0,(t-.71)/.29)
  h.x=launch.x+14*u-64*w
  h.z=launch.z+11*w
  h.galleryY=launch.y+5*u+64*v+1.6*Math.sin(Math.PI*w)
}
export const requiredRank=a=>a.y>=a.to.y?0:a.to.y===37?1:a.to.y===45?2:0
export const rankName=['','Vanguard · 5 wins','Champion · 20 wins']
export const galleryFloor=y=>y>=10&&y<=12?10:y||0
function permitted(g,a){
  if(a.to.y===114){
    if(g.skywatchAccess===true)return true
    g.log('Skywatch requires a place in the top 5%.')
    return false
  }
  const rank=requiredRank(a)
  if(!rank||Number.isInteger(g.arenaRank)&&g.arenaRank>=rank&&g.arenaRank<=3)return true
  g.log('Requires '+rankName[rank])
  return false
}
const dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
const roofRadius=y=>y===37?68:y===45?58:0
const centre={x:0,z:177}
const mirrored=rows=>rows.flatMap(([x,z,r])=>[-1,1].map(sign=>({x:x*sign,z,r})))
const solidTowers=[{x:0,z:384,r:28.5},...mirrored([
  [63,72,24.9],[156,72,19.8],[198,87.75,21.6],[198,372,21.6],[90,381,17.55]
])]
const flatTowers=mirrored([[108,72,13.05],[204,153,15.3],[204,294,15.3]])
export const skyOrb={x:0,z:141,galleryY:114}
export const skyScopes=[-5.8,5.8].map(x=>({x,z:141,galleryY:114,angle:Math.PI}))
const onSky=(x,z)=>Math.hypot(x,z-177)<=9.9||Math.abs(x)<=8.4&&z>=139&&z<=173
const skyPosts=mirrored([[4.2,179.5,.8]])
function onTerrace(x,z){
  const side=Math.abs(x)
  if(side>202.5||z<73.5||z>376.5){
    if(!flatTowers.some(t=>Math.hypot(x-t.x,z-t.z)<=t.r))return false
  }
  if(side<49.5&&z<78||Math.hypot(x,z-centre.z)<59.2)return false
  return !solidTowers.some(t=>Math.hypot(x-t.x,z-t.z)<t.r)
}
export function walkHeight(x,z,y){
  if(y===114){
    if(!onSky(x,z)||Math.abs(x)<2.8&&z>178.5||skyPosts.some(t=>Math.hypot(x-t.x,z-t.z)<t.r))return null
    return y
  }
  if(y===37)return onTerrace(x,z)?y:null
  const radius=roofRadius(y)
  if(radius)return Math.abs(Math.hypot(x,z-177)-radius)<=15.2?y:null
  if(y!==5&&y!==10)return null
  if(z<114.3||Math.abs(x)<46.5&&z>129.7&&z<204.5)return null
  const outside=Math.max(Math.abs(x)-62.6,z-220.6)
  if(outside>(y===10?11.3:-.7))return null
  return y+.4*Math.max(0,Math.ceil(outside/2.4))
}
// Clip a movement segment to a rectangle. Open edges allow travel along a rail.
function interval(a,dx,dz,left,right,near,far,open=false){
  let lo=0,hi=1
  for(const [v,d,min,max] of [[a.x,dx,left,right],[a.z,dz,near,far]]){
    if(!d){
      if(open?v<=min||v>=max:v<min||v>max)return null
      continue
    }
    const t=(min-v)/d,u=(max-v)/d
    lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u))
  }
  return (open?lo<hi:lo<=hi)?[lo,hi]:null
}
function direct(a,b,y){
  const dx=b.x-a.x,dz=b.z-a.z,length2=dx*dx+dz*dz||1
  function crosses({x,z,r}){
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/length2))
    return Math.hypot(a.x+t*dx-x,a.z+t*dz-z)<r
  }
  if(y===114){
    // The deck overlaps the circular lookout. Check each edge of the overlap.
    for(const t of [(173-a.z)/dz,(-8.4-a.x)/dx,(8.4-a.x)/dx]){
      if(t>0&&t<1&&Math.hypot(a.x+t*dx,a.z+t*dz-177)>9.9&&
        !(Math.abs(a.x+t*dx)<=8.40001&&a.z+t*dz<173&&Math.abs(b.x)<=8.4&&Math.abs(a.x)<=8.4))return false
    }
    return !skyPosts.some(crosses)&&!interval(a,dx,dz,-2.8,2.8,178.5,Infinity,true)
  }
  if(y===45)return !crosses({...centre,r:42.8})
  if(y!==37)return !interval(a,dx,dz,-46.5,46.5,129.7,204.5,true)
  if(crosses({...centre,r:59.2})||solidTowers.some(crosses)||
    interval(a,dx,dz,-49.5,49.5,-Infinity,78,true))return false
  // Outside the rectangle, each continuous span must stay on one flat tower.
  // The tower disks are disjoint and convex, so both endpoints suffice.
  const span=interval(a,dx,dz,-202.5,202.5,73.5,376.5)
  const covered=(u,v)=>u===v||flatTowers.some(({x,z,r})=>
    Math.hypot(a.x+u*dx-x,a.z+u*dz-z)<=r&&Math.hypot(a.x+v*dx-x,a.z+v*dz-z)<=r)
  return span?covered(0,span[0])&&covered(span[1],1):covered(0,1)
}
const corners=[[-47.1,129.1],[47.1,129.1],[47.1,205.1],[-47.1,205.1]].map(([x,z])=>({x,z}))
function ringNodes(r){
  return Array.from({length:32},(_,i)=>({x:r*Math.cos(i*Math.PI/16),z:centre.z+r*Math.sin(i*Math.PI/16)}))
}
const paths=new Map()
function visibilityGraph(y){
  if(paths.has(y))return paths.get(y)
  const r=roofRadius(y)
  const nodes=y===114?[{x:0,z:177},{x:0,z:171},{x:-7,z:171},{x:7,z:171},...[-1,1].flatMap(s=>[177.5,180.5,183.5].flatMap(z=>[3.1,5.5].map(x=>({x:x*s,z}))))]:r?ringNodes(r):corners
  if(y===37){
    for(const t of flatTowers){
      nodes.push(t,t.z===72?{x:t.x,z:84}:{x:Math.sign(t.x)*192,z:t.z})
    }
    for(const t of solidTowers)for(let i=0;i<12;i++){
      const x=t.x+(t.r+2.1)*Math.cos(i*Math.PI/6),z=t.z+(t.r+2.1)*Math.sin(i*Math.PI/6)
      if(onTerrace(x,z))nodes.push({x,z})
    }
  }
  const edges=nodes.map(()=>[])
  for(let i=0;i<nodes.length;i++)for(let j=0;j<i;j++)if(direct(nodes[i],nodes[j],y)){
    const d=dist(nodes[i],nodes[j])
    edges[i].push([j,d]);edges[j].push([i,d])
  }
  const graph={nodes,edges}
  paths.set(y,graph)
  return graph
}
function route(h,p,y){
  if(walkHeight(p.x,p.z,y)==null)return []
  if(direct(h,p,y))return [p]
  const {nodes,edges}=visibilityGraph(y)
  const cost=nodes.map(q=>direct(h,q,y)?dist(h,q):Infinity)
  const previous=nodes.map(()=>-1),closed=new Set()
  let best=Infinity,last=-1
  for(;;){
    let i=-1
    for(let j=0;j<nodes.length;j++)if(!closed.has(j)&&cost[j]<(i<0?best:cost[i]))i=j
    if(i<0)break
    closed.add(i)
    const total=cost[i]+dist(nodes[i],p)
    if(total<best&&direct(nodes[i],p,y)){best=total;last=i}
    for(const [j,d] of edges[i])if(cost[i]+d<cost[j]){
      cost[j]=cost[i]+d;previous[j]=i
    }
  }
  if(last<0)return []
  const path=[p]
  for(let i=last;i>=0;i=previous[i])path.push(nodes[i])
  return path.reverse()
}
export function useGallery(g,index){
  const a=stairs[index],h=g.hero
  if(!a||!h.hp||h.root||g.shortcut||g.inDuel()||g.shortcutBusy?.()||g.flightOfStairs||
    galleryFloor(h.galleryY)!==a.y||dist(h,a)>68||!h.galleryY&&h.z<72||!permitted(g,a))return
  g.targetId=h.route=null
  g.goal={...a,galleryStair:true}
}
// The wire action stays named tomato so existing clients can still throw.
const fruit=['tomato','orange','lemon','plum','melon']
export function fruitTarget(a){
  if(!a?.player||!(a.hp>0)||a.inactive)return false
  if(a.galleryY)return walkHeight(a.x,a.z,galleryFloor(a.galleryY))===a.galleryY
  return Math.abs(a.x)<=WALL_X&&a.z>=72&&a.z<=WALL_END
}
export function fruitRange(y){
  return y===114||y===37||y===45?360:120
}
export function throwTomato(g,id){
  const h=g.hero,y=h.galleryY
  if(!y||g.flightOfStairs||g.inDuel()||g.tomatoWait>0||!fruitTarget(h)||id===h.id)return false
  if(y===114&&!g.skywatchAccess||y===45&&!(g.arenaRank>=2)||y===37&&!(g.arenaRank>=1))return false
  const b=g.rivals.find(a=>a.id===id)
  if(!fruitTarget(b)||dist(h,b)>fruitRange(y))return false
  g.tomatoWait=1.2
  const index=g.nextFruit||0
  g.nextFruit=(index+1)%fruit.length
  g.emit('tomato',h,{fruit:fruit[index],galleryY:y,targetId:id,targetX:b.x,targetY:b.galleryY||0,targetZ:b.z})
  return true
}
export function galleryStep(g,dt){
  const h=g.hero,p=g.goal
  if(!h.galleryY&&!g.flightOfStairs&&!p?.galleryStair)return false
  if(h.root)return true
  if(g.inDuel()||g.shortcutBusy?.()&&p?.galleryStair){
    g.goal=null
    return true
  }
  const stride=(g.running&&g.energy>0?6.5:3.6)*dt
  if(g.flightOfStairs){
    const a=g.flightOfStairs,b=a.to,lift=Math.abs(b.y-a.y)>20
    if(!permitted(g,a)){
      h.x=a.x;h.z=a.z;h.galleryY=a.y;g.flightOfStairs=g.goal=null
      return true
    }
    const t=Math.min(1,a.progress+=a.sky?dt/10:stride/Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z))
    h.x=a.x+t*(b.x-a.x);h.z=a.z+t*(b.z-a.z)
    h.galleryY=lift?a.y+t*(b.y-a.y):Math.ceil((a.y+t*(b.y-a.y))*4)/4
    if(a.sky)moveSkyLift(h,a.y===45?t:1-t)
    h.moving=!lift;h.yaw=Math.atan2(b.x-a.x,b.z-a.z)
    if(t===1){
      g.flightOfStairs=null
      Object.assign(h,{x:b.x,z:b.z,galleryY:b.y})
      if(!b.y)delete h.galleryY
      else g.log(floorName(b.y)+' · Click a player in the castle to throw fruit. Throws cause no damage.')
    }
    return true
  }
  if(p?.galleryStair&&dist(h,p)<.06){
    if(permitted(g,p))g.flightOfStairs={...p,progress:0}
    g.goal=h.route=null
    return true
  }
  if(!h.galleryY)return false
  const y=galleryFloor(h.galleryY),manual=g.dx||g.dz
  let target
  if(manual){
    target={x:h.x+g.dx,z:h.z+g.dz}
  }else if(p){
    if(g.galleryPath?.goal!==p)g.galleryPath={goal:p,points:route(h,p,y)}
    const points=g.galleryPath.points
    while(points.length&&dist(h,points[0])<.001)points.shift()
    target=points[0]
    if(!target){g.goal=null;return true}
  }else return true
  const t=Math.min(1,stride/(dist(h,target)||1))
  const dx=(target.x-h.x)*t,dz=(target.z-h.z)*t
  for(const [u,v] of [[dx,dz],[dx,0],[0,dz]]){
    if(!u&&!v)continue
    const x=h.x+u,z=h.z+v,height=walkHeight(x,z,y)
    if(height==null||!direct(h,{x,z},y))continue
    h.yaw=Math.atan2(u,v);h.x=x;h.z=z;h.moving=true;h.galleryY=height
    if(g.running)g.energy=Math.max(0,g.energy-8*dt)
    break
  }
  return true
}
