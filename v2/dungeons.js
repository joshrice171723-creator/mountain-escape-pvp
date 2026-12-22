import {entryLayout,connectRoom} from './entry-layout.js'
import {vaultLayout,vaultRails} from './ashen-hall/layout.js'
import {furnishLayout} from './dungeon-layout.js'
import {encounterSpawns} from './dungeon-encounters.js'
import data from './dungeon-data.js'
import {RIFTS} from './geography.js'

import {dungeonTiers,dungeonLevel} from './dungeon-tiers.js'
const arenas={4:[96,78],5:[122,102],6:[112,94],8:[134,112]}
export const DUNGEONS=data.map((rows,index)=>{
  const [sx,sz,name]=RIFTS[index],gateId='rift-'+index,min=1,max=5
  const {minCombat,recommended}=dungeonTiers[index]
  const points=rows.map(([floor,kind,label,x,z,level,count])=>({
    floor,kind,label,x:5000+400*index+x,z:z-380*floor,level:count?dungeonLevel(['M12Q','M12S','M12O','M12P','M12R','M12U','M12T','M12M','M12V'][index],level):level,count
  }))
  const entry=points.find(p=>p.kind==='Portal')
  const gates=[],spawns=encounterSpawns(index),tiles=[]
  function gate(kind,id,label,p,to){
    gates.push({id,name:label,x:p.x,z:p.z,toX:to.x,toZ:to.z,dungeon:index,kind,floor:p.floor})
  }
  gate('entry',gateId,name+' · Private PvE · '+(min===max?min:min+'–'+max),{x:sx,z:sz},{...entry,z:entry.z-2})
  const levels=spawns.map(s=>s.level)
  gates[0].minCombat=minCombat
  gates[0].recommended=recommended
  gates[0].foeRange=Math.min(...levels)+'–'+Math.max(...levels)
  gate('exit','rift-out-'+index,'Leave '+name,entry,{x:sx,z:sz+2})
  for(const [i,p] of points.entries()){
    if(p.kind==='Stair'){
      const other=points.find(q=>p!==q&&q.kind==='Stair'&&q.label===p.label)
      gate('stair',gateId+'-stair-'+i,'Stair '+p.label+' · Floor '+other.floor,p,other)
      Object.assign(gates.at(-1),{letter:p.label,nextFloor:other.floor})
    }
    if(p.kind==='Objective'||/valve|anchor/i.test(p.label)&&!p.count)
      gate('objective',gateId+'-use-'+i,p.label,p,p)
    if(p.kind==='Boss')gate('lift',gateId+'-lift','Return lift',{...p,x:p.x+7},entry)
  }
  // Join nearest chambers with two perpendicular passages. Add a second route around each floor.
  for(const floor of new Set(points.map(p=>p.floor))){
    if(index===7)continue
    const rooms=points.filter(p=>p.floor===floor&&p.kind!=='Hazard'&&p.kind!=='Cover / station')
    const rect=(x,z,w,d)=>tiles.push({x,z,w,d,floor})
    for(const p of rooms){
      const size=p.kind==='Boss'?arenas[index]:p.kind==='Mini-boss'?[38,34]:[26,26]
      rect(p.x,p.z,...size)
    }
    const connected=[rooms.shift()]
    while(rooms.length){
      let best=Infinity,a,b
      for(const p of connected)for(const q of rooms){
        const d=Math.hypot(p.x-q.x,p.z-q.z)
        if(d<best){best=d;a=p;b=q}
      }
      rect((a.x+b.x)/2,a.z,Math.abs(a.x-b.x)+11,11)
      rect(b.x,(a.z+b.z)/2,11,Math.abs(a.z-b.z)+11)
      connected.push(b)
      rooms.splice(rooms.indexOf(b),1)
    }
    const a=connected[0],b=connected.at(-1)
    rect(a.x,(a.z+b.z)/2,11,Math.abs(a.z-b.z)+11)
    rect((a.x+b.x)/2,b.z,Math.abs(a.x-b.x)+11,11)
  }
  if(index===7){
    vaultLayout(tiles,gate)
    for(const g of gates)if(g.name==='Vault rappel')g.requiredAgility=60
    connectVault(tiles)
  }
  const room=entryLayout(index,entry)
  if(room){
    connectRoom(room,tiles)
    entry.z=gates[1].z=room.z+22
    gates[0].toZ=room.z+13
    for(const g of gates)if(g.kind==='lift')g.toZ=entry.z
  }
  const {cover,deckTiles,floors}=furnishLayout(index,tiles,points,gates,gate)
  const sightTiles=[...tiles,...(index===7?vaultRails:cover.filter(t=>t.kind==='Rail'))]
  return {cover,deckTiles,floors,room,index,name,gateId,min,max,minCombat,recommended,entry,points,gates,tiles,sightTiles,spawns}
})
export const dungeonAt=x=>DUNGEONS[Math.floor((x-5000)/400)]??null
// Static floor rectangles. The index only filters candidates. The original
// clipping tests still decide movement and projectile visibility.
const spatial=new WeakMap()
function floorIndex(tiles){
  if(spatial.has(tiles))return spatial.get(tiles)
  function split(list){
    let l=Infinity,r=-Infinity,n=Infinity,b=-Infinity
    for(const t of list){
      l=Math.min(l,t.x-t.w/2);r=Math.max(r,t.x+t.w/2)
      n=Math.min(n,t.z-t.d/2);b=Math.max(b,t.z+t.d/2)
    }
    if(list.length<=8)return {l,r,n,b,list}
    const axis=r-l>b-n?'x':'z',mid=list.length>>1
    list.sort((a,b)=>a[axis]-b[axis])
    return {l,r,n,b,left:split(list.slice(0,mid)),right:split(list.slice(mid))}
  }
  const root=split(tiles.slice())
  spatial.set(tiles,root)
  return root
}
function candidates(tiles,x,z,u=x,v=z){
  const out=[],dx=u-x,dz=v-z
  function visit(t){
    if(Math.max(x,u)<t.l||Math.min(x,u)>t.r||Math.max(z,v)<t.n||Math.min(z,v)>t.b)return
    if(dx&&dz){
      const a=(dx>0?t.l-x:t.r-x)/dx,b=(dx>0?t.r-x:t.l-x)/dx
      if(a>(dz>0?t.b-z:t.n-z)/dz||b<(dz>0?t.n-z:t.b-z)/dz)return
    }
    if(t.list)out.push(...t.list)
    else {visit(t.left);visit(t.right)}
  }
  visit(floorIndex(tiles))
  return out
}
// A single convex floor rectangle certifies every point between two interior positions.
export function pursuitFloor(x,z,r){
  const d=dungeonAt(x)
  return d&&candidates(d.tiles,x,z).find(t=>Math.abs(x-t.x)<=t.w/2-r&&Math.abs(z-t.z)<=t.d/2-r)
}
// Floor numbers are local to one dungeon. A stair is the only link between floors.
export function dungeonFloor(x,z){
  // Breaking a pillar changes movement, never the floor an actor belongs to.
  const d=dungeonAt(x)
  return d?candidates(d.deckTiles,x,z).find(t=>Math.abs(x-t.x)<=t.w/2&&Math.abs(z-t.z)<=t.d/2)?.floor??null:null
}
export function dungeonWalkable(x,z,r=0,removed){
  if(removed?.some(t=>Math.abs(x-t.x)<=t.w/2-r&&Math.abs(z-t.z)<=t.d/2-r))return true
  const d=dungeonAt(x)
  return !!d&&candidates(d.tiles,x,z).some(t=>Math.abs(x-t.x)<=t.w/2-r&&Math.abs(z-t.z)<=t.d/2-r)
}
// Clip the segment to every floor rectangle. A gap of any length blocks
// travel, even when both endpoints fall on legal ground in one tick.
export function dungeonLine(x,z,u,v,sight=false,removed){
  const d=dungeonAt(x)
  if(!d||d!==dungeonAt(u)||!Number.isFinite(x+z+u+v))return false
  const dx=u-x,dz=v-z,spans=[]
  const surfaces=candidates(sight?d.sightTiles:d.tiles,x,z,u,v)
  if(removed?.length)surfaces.push(...removed)
  for(const t of surfaces){
    const l=t.x-t.w/2,r=t.x+t.w/2,n=t.z-t.d/2,s=t.z+t.d/2
    if(Math.max(x,u)<l||Math.min(x,u)>r||Math.max(z,v)<n||Math.min(z,v)>s)continue
    const a=Math.max(0,dx?(dx>0?l-x:r-x)/dx:0,dz?(dz>0?n-z:s-z)/dz:0)
    const b=Math.min(1,dx?(dx>0?r-x:l-x)/dx:1,dz?(dz>0?s-z:n-z)/dz:1)
    if(a===0&&b===1)return true
    if(a<b)spans.push([a,b])
  }
  spans.sort((a,b)=>a[0]-b[0])
  let through=0
  for(const [a,b] of spans){
    if(a>through+1e-10)return false
    if(a>0&&Math.abs(a-through)<1e-10&&dx&&dz){
      // Never squeeze diagonally between two blocked corners.
      const px=x+a*dx,pz=z+a*dz,k=Math.sign(dx*dz)*1e-5
      if(!dungeonWalkable(px+1e-5,pz-k,0,removed)&&!dungeonWalkable(px-1e-5,pz+k,0,removed))return false
    }
    through=Math.max(through,b)
    if(through===1)return true
  }
  return false
}

// Open water and trenches allow a shot. Door jambs, columns and the
// room's monument still block it, even at very short attack ranges.
export function dungeonSight(x,z,u,v,removed){
  const d=dungeonAt(x)
  if(!d||d!==dungeonAt(u))return false
  if(d.index===7)return dungeonLine(x,z,u,v,true,removed)
  const p=d.room
  if(!p||dungeonFloor(x,z)!==1||dungeonFloor(u,v)!==1||Math.max(Math.abs(x-p.x),Math.abs(u-p.x))>19.5||
    Math.max(Math.abs(z-p.z),Math.abs(v-p.z))>24.5)return dungeonLine(x,z,u,v,true,removed)
  const dx=u-x,dz=v-z
  const hits=(cx,cz,r)=>{
    const a=p.x+cx-x,b=p.z+cz-z
    const t=Math.min(1,Math.max(0,(a*dx+b*dz)/(dx*dx+dz*dz||1)))
    return (a-t*dx)**2+(b-t*dz)**2<r*r
  }
  return !hits(p.cx,p.cz,4.45)&&!p.pillars.some(([a,b])=>hits(a,b,1.65))&&
    !p.lamps.some(([a,b])=>hits(a,b,.75))
}
export function dungeonClamp(x,z){
  if(dungeonWalkable(x,z))return {x,z}
  let best=Infinity,point
  for(const t of dungeonAt(x).tiles){
    const u=t.x+Math.max(-t.w/2,Math.min(t.w/2,x-t.x)),v=t.z+Math.max(-t.d/2,Math.min(t.d/2,z-t.z))
    const d=Math.hypot(x-u,z-v)
    if(d<best){point={x:u,z:v};best=d}
  }
  return point
}
// Cache only static links. Each search measures travel distance through
// the overlapping doorways, so a long corridor cannot win on tile count.
const links=new WeakMap()
export function prepareDungeons(){
  for(const d of DUNGEONS){
    floorIndex(d.tiles);floorIndex(d.sightTiles);neighbors(d.tiles)
  }
}
function neighbors(tiles){
  if(links.has(tiles))return links.get(tiles)
  const graph=tiles.map(()=>[])
  // Sweep only overlapping X ranges, then restore tile order for tie breaks.
  const order=tiles.map((t,i)=>({i,left:t.x-t.w/2,right:t.x+t.w/2})).sort((a,b)=>a.left-b.left)
  for(let m=0;m<order.length;m++)for(let k=m+1;k<order.length&&order[k].left<=order[m].right;k++){
    const i=order[m].i,j=order[k].i
    const a=tiles[i],b=tiles[j]
    if(a.floor!==b.floor)continue
    const l=Math.max(a.x-a.w/2,b.x-b.w/2),r=Math.min(a.x+a.w/2,b.x+b.w/2)
    const n=Math.max(a.z-a.d/2,b.z-b.d/2),s=Math.min(a.z+a.d/2,b.z+b.d/2)
    if(l>r||n>s||l===r&&n===s)continue
    const dx=Math.min(.42,(r-l)/2),dz=Math.min(.42,(s-n)/2)
    const port={l:l+dx,r:r-dx,n:n+dz,s:s-dz}
    graph[i].push({...port,to:j});graph[j].push({...port,to:i})
  }
  for(const edges of graph)edges.sort((a,b)=>a.to-b.to)
  links.set(tiles,graph)
  return graph
}
// Only static dungeon geometry is cached. Each mover owns its waypoint list.
const routes=new Map()
export function dungeonPath(x,z,u,v){
  const key=x+','+z+','+u+','+v
  const hit=routes.get(key)
  if(hit)return hit.map(p=>({...p}))
  const steps=findRoute(x,z,u,v)
  if(steps.length>1){
    if(routes.size>=256)routes.delete(routes.keys().next().value)
    routes.set(key,steps.map(p=>({...p})))
  }
  return steps
}
// Reuse exact visibility between static corners across different paths.
const seamLines=new Map()
function seamClear(x,z,p){
  const key=x+','+z+','+p.x+','+p.z
  const known=seamLines.get(key)
  if(known!==undefined)return known
  const result=dungeonLine(x,z,p.x,p.z)
  if(seamLines.size>=4096)seamLines.delete(seamLines.keys().next().value)
  seamLines.set(key,result)
  return result
}
function findRoute(x,z,u,v){
  const d=dungeonAt(x)
  if(!d||d!==dungeonAt(u)||!Number.isFinite(x+z+u+v))return []
  const end=dungeonClamp(u,v)
  if(dungeonLine(x,z,end.x,end.z))return [end]
  const tiles=d.tiles,graph=neighbors(tiles),queue=[],best=new Float64Array(tiles.length).fill(Infinity)
  // Stable ties preserve the previous route choice through symmetric doorways.
  let order=0
  const before=(a,b)=>a.f<b.f||a.f===b.f&&a.order<b.order
  function push(node){
    node.order=order++
    let i=queue.length
    while(i){
      const parent=(i-1)>>1
      if(!before(node,queue[parent]))break
      queue[i]=queue[parent];i=parent
    }
    queue[i]=node
  }
  function pop(){
    const first=queue[0],last=queue.pop()
    if(queue.length){
      let i=0
      while(2*i+1<queue.length){
        let k=2*i+1
        if(k+1<queue.length&&before(queue[k+1],queue[k]))k++
        if(!before(queue[k],last))break
        queue[i]=queue[k];i=k
      }
      queue[i]=last
    }
    return first
  }
  const inside=(p,t)=>Math.abs(p.x-t.x)<=t.w/2&&Math.abs(p.z-t.z)<=t.d/2
  const remaining=(x,z)=>Math.hypot(end.x-x,end.z-z)
  for(let i=0;i<tiles.length;i++)if(inside({x,z},tiles[i])){
    best[i]=0;push({i,x,z,g:0,f:remaining(x,z)})
  }
  while(queue.length){
    const a=pop()
    if(best[a.i]<a.g)continue
    if(inside(end,tiles[a.i])){
      const corners=[end]
      for(let b=a;b.prev;b=b.prev)corners.push({x:b.x,z:b.z})
      // Remove artificial bends at seams without cutting across a wall.
      const path=[]
      for(let k=corners.length-1;k>=0;){
        let j=0
        while(j<k&&!seamClear(x,z,corners[j]))j++
        const p=corners[j]
        if(p.x!==x||p.z!==z)path.push(p)
        x=p.x;z=p.z;k=j-1
      }
      return path
    }
    for(const {to:i,l,r,n,s} of graph[a.i]){
      const px=Math.min(r,Math.max(l,a.x)),pz=Math.min(s,Math.max(n,a.z))
      const g=a.g+Math.hypot(a.x-px,a.z-pz)
      if(best[i]<=g)continue
      best[i]=g
      push({i,x:px,z:pz,g,f:g+remaining(px,pz),prev:a})
    }
  }
  return []
}
// Keep the existing two dungeon approaches. Merge walkable strips into
// rectangles so the same pathfinder serves both clients and the realm.
function connectVault(tiles){
  const add=(x,z,w,d,hall=false)=>tiles.push({x:8114+x,z:-115.5+z,w,d,floor:1,hall})
  for(let z of [-14,14]){
    add(-31,z,14,7,true)
    add(31,z,14,7,true)
  }
  add(0,-28.5,10,15,true)
  add(0,-39,15,9,true)
  const blocks=[[0,0,5.35],[-12,-22,3.5],[14,19,2.3]]
  for(let side of [-1,1]){
    for(let z of [-26,-13,0,13,26])blocks.push([side*16,z,2])
    for(let z of [-16,0,16,29])blocks.push([side*10,z,1.3])
  }
  for(let [x,z,y,len] of [[-11,-6,-.27,4.8],[10,-9,.759,3.1],[-10,9,.825,4.2],[10,10,-1.12,2.8]])
    for(let i=-len/2;i<=len/2;i+=.5)blocks.push([x+i*Math.cos(y),z-i*Math.sin(y),1.12])
  const strips=new Map()
  for(let z=-33;z<=33;z++){
    let start=null
    for(let x=-24;x<=25;x++){
      const free=x<=24&&(Math.abs(x)<20||Math.abs(Math.abs(z)-14)<4)&&
        !(z<=-22&&Math.abs(x)<8&&Math.abs(x)>4)&&
        !blocks.some(([u,v,r])=>(u-x)**2+(v-z)**2<r*r)
      if(free&&start===null)start=x
      if(!free&&start!==null){
        const id=start+':'+x,t=strips.get(id)
        if(t&&t.z+t.d/2===z-116){t.z+=.5;t.d++}
        else {add((start+x-1)/2,z,x-start,1,true);strips.set(id,tiles.at(-1))}
        start=null
      }
    }
  }
}


