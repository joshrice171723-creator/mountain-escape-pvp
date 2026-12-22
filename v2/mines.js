import {shaftX,shaftZ,worksFootprints,tramRun} from './wheelshaft-layout.js'
import {mineZones} from './mine-cards.js'
import {floors} from './mine-floor.js'
export const isMineX=x=>x>=930&&x<=1590
// Suggested combat levels for hunting. Never restrict entry for a skiller.
const mineLevels={'Briar workings':'3–15',Wheelshaft:'15–35','Deep Ledger':'30–55','Nightfall depths':'50–75'}
export const MINE_GATES=[
  ['A',-150,-128,'Briar workings'],['B',-55,-90.8,'Briar workings'],
  ['C',72,-157,'Wheelshaft'],['D',182,-262,'Wheelshaft'],
  ['G',182,-470,'Deep Ledger'],['E',260,-738,'Deep Ledger'],['F',-185,-800,'Nightfall depths']
].flatMap(([key,x,z,name])=>{
  // Only Wheelshaft's tram has a continuous tunnel through the ridge.
  const ladder=key!=='D'
  const u=key==='D'?shaftX:x+1200,v=key==='D'?shaftZ:z
  return [
    {ladder,recommended:mineLevels[name],id:key==='B'?'mine-in':'mine-in-'+key,x,z,toX:u,toZ:v+2,name:name+' - '+key},
    {ladder,id:key==='B'?'mine-out':'mine-out-'+key,x:u,z:v,toX:x,toZ:z+2,name:'Leave '+name+' - '+key}
  ]
})

// Each triangle connects only across an entire shared side. Boundary edges
// include the interior rock pillars. Keep insertion order for points on shared sides.
const tiles=new Map(),queue=[],walls=[],wallRows=new Map()
const side=([a,b],[c,d],x,z)=>(c-a)*(z-b)-(d-b)*(x-a)
for(const [component,{rings,faces}] of floors.entries()){
  const points=rings.flat(),edges=new Map()
  for(const face of faces){
    const p=face.map(i=>points[i]),zs=p.map(q=>q[1])
    const cell={component,p,adj:[],seen:0,parent:null,mid:null}
    const xs=p.map(q=>q[0])
    // Allow for the tolerance in the triangle test at tile boundaries.
    const first=Math.floor((Math.min(...xs)-.001)/8),last=Math.floor((Math.max(...xs)+.001)/8)
    for(let k=Math.floor(Math.min(...zs)/8);k<=Math.floor(Math.max(...zs)/8);k++){
      for(let j=first;j<=last;j++){
        const key=k*1024+j
        if(!tiles.has(key))tiles.set(key,[])
        tiles.get(key).push(cell)
      }
    }
    face.forEach((i,k)=>{
      const j=face[(k+1)%3],key=Math.min(i,j)*10000+Math.max(i,j)
      const a=points[i],b=points[j],other=edges.get(key)
      if(!other){edges.set(key,{cell,a,b});return}
      const mid={x:(a[0]+b[0])/2,z:(a[1]+b[1])/2}
      cell.adj.push([other.cell,mid])
      other.cell.adj.push([cell,mid])
      edges.delete(key)
    })
  }
  for(const edge of edges.values()){
    walls.push(edge)
    const {a,b}=edge
    for(let k=Math.floor(Math.min(a[1],b[1])/16);k<=Math.floor(Math.max(a[1],b[1])/16);k++){
      if(!wallRows.has(k))wallRows.set(k,[])
      wallRows.get(k).push(edge)
    }
  }
}
function locate(x,z){
  return tiles.get(Math.floor(z/8)*1024+Math.floor(x/8))?.find(({p:[a,b,c]})=>
    side(a,b,x,z)>=-1e-7&&side(b,c,x,z)>=-1e-7&&side(c,a,x,z)>=-1e-7)
}
// The four floor meshes are disjoint. Shared entrances use the same component.
export const mineComponent=(x,z)=>locate(x,z)?.component??null
// The same surveyed cells drive navigation, line of sight and the visible props.
const cover=new Set(),screens=new Map()
const tileKey=(x,z)=>Math.floor(x)*4096+Math.floor(z)
for(const zone of mineZones)for(const group of zone.groups){
  if(!group.rail)continue
  for(const p of [...group.rail,group.screen])cover.add(tileKey(...p))
  const row=Math.floor(group.screen[1]/16)
  if(!screens.has(row))screens.set(row,[])
  screens.get(row).push(group.screen)
}
for(const [l,n,r,s,solid] of worksFootprints){
  for(let i=l;i<=r;i++)for(let j=n;j<=s;j++)cover.add(tileKey(shaftX+i,shaftZ+j))
  if(solid)for(let k=Math.floor((shaftZ+n-.5)/16);k<=Math.floor((shaftZ+s+.5)/16);k++){
    if(!screens.has(k))screens.set(k,[])
    screens.get(k).push([shaftX+(l+r)/2,shaftZ+(n+s)/2,(r-l+1)/2,(s-n+1)/2])
  }
}
export const mineWalkable=(x,z)=>!!locate(x,z)&&!cover.has(tileKey(x,z))
// The low rails stop feet only. A solid brace occupies the entire cell.
function screenIntersects(x,z,u,v,cx,cz,w=.5,h=.5){
  if(Math.max(x,u)<cx-w||Math.min(x,u)>cx+w||Math.max(z,v)<cz-h||Math.min(z,v)>cz+h)return false
  const dx=u-x,dz=v-z
  return Math.abs(dx*(cz-z)-dz*(cx-x))<=Math.abs(dx)*h+Math.abs(dz)*w
}
// Index nearby rock faces once. The largest pursuit radius is 2.5 units.
const rockBins=new Map()
for(const {a:[x,z],b:[u,v]} of walls){
  const dx=u-x,dz=v-z,edge={x,z,dx,dz,len:dx*dx+dz*dz||1}
  for(let i=Math.floor((Math.min(x,u)-2.5)/8);i<=Math.floor((Math.max(x,u)+2.5)/8);i++)
    for(let j=Math.floor((Math.min(z,v)-2.5)/8);j<=Math.floor((Math.max(z,v)+2.5)/8);j++){
      const key=j*1024+i
      if(!rockBins.has(key))rockBins.set(key,[])
      rockBins.get(key).push(edge)
    }
}
export function mineClearance(x,z,r){
  if(!mineWalkable(x,z))return false
  for(const e of rockBins.get(Math.floor(z/8)*1024+Math.floor(x/8))??[]){
    const dx=x-e.x,dz=z-e.z,t=Math.max(0,Math.min(1,(dx*e.dx+dz*e.dz)/e.len))
    if((dx-t*e.dx)**2+(dz-t*e.dz)**2<r*r)return false
  }
  return true
}
export function mineClamp(x,z){
  if(locate(x,z))return {x,z}
  let best=Infinity,result
  for(const {a:[u,v],b:[s,t]} of walls){
    const dx=s-u,dz=t-v,k=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)))
    const px=u+k*dx,pz=v+k*dz,d=(px-x)**2+(pz-z)**2
    if(d<best){result={x:px,z:pz};best=d}
  }
  return result
}
export function mineLine(x,z,u,v){
  const component=mineComponent(x,z)
  if(component===null||component!==mineComponent(u,v))return false
  const start=[x,z],end=[u,v]
  const first=Math.floor(Math.min(z,v)/16),last=Math.floor(Math.max(z,v)/16)
  for(let k=first;k<=last;k++)for(const [cx,cz,w,h] of screens.get(k)??[]){
    if(screenIntersects(x,z,u,v,cx,cz,w,h))return false
  }
  for(let k=first;k<=last;k++)for(const {a,b} of wallRows.get(k)??[]){
    if((a[0]<x&&b[0]<x&&a[0]<u&&b[0]<u)||(a[0]>x&&b[0]>x&&a[0]>u&&b[0]>u))continue
    if(side(a,b,x,z)*side(a,b,u,v)<-1e-9&&side(start,end,...a)*side(start,end,...b)<=0)return false
  }
  return !!locate((x+u)/2,(z+v)/2)
}
let search=0
export function minePath(x,z,tx,tz){
  const end=mineClamp(tx,tz),start=locate(x,z),goal=locate(end.x,end.z)
  if(!start||!goal||start.component!==goal.component)return []
  if(mineLine(x,z,end.x,end.z))return [end]
  // Reuse the breadth-first queue. Each search marks its own visited cells.
  search++
  start.seen=search
  queue[0]=start
  let count=1
  for(let i=0;i<count&&goal.seen!==search;i++){
    const cell=queue[i]
    for(const [next,mid] of cell.adj)if(next.seen!==search){
      next.seen=search
      next.parent=cell
      next.mid=mid
      queue[count++]=next
    }
  }
  if(goal.seen!==search)return []
  const steps=[end],path=[]
  for(let c=goal;c!==start;c=c.parent)steps.push(c.mid)
  while(steps.length){
    let i=steps.length-1
    while(i>0&&mineLine(x,z,steps[i-1].x,steps[i-1].z))i--
    const p=steps[i]
    path.push({...p});x=p.x;z=p.z;steps.length=i
  }
  return path
}

export const CABLE=[{x:1384.2,z:-473.4},{x:1460,z:-590}]
for(const [i,point] of CABLE.entries()){
  const other=CABLE[1-i]
  MINE_GATES.push({...point,id:i?'mine-cable-M':'mine-cable-G',name:'Ore cable - Agility 48',
    requiredAgility:48,toX:other.x,toZ:other.z+2})
}

export const mineBanks=[]
for(const [i,zone] of mineZones.entries()){
  const [shelf,deep,[[x,z],name],start,end]=zone.features
  for(const [[bx,bz],title] of [shelf,deep]){
    const shallow=title.endsWith('shelf')
    // Recess the water into the rock, keeping both dry casting tiles accessible.
    const [dx,dz]=[[0,-1],[-1,0],[0,1],[1,0]].find(([u,v])=>
      mineWalkable(bx+3*u,bz+3*v)&&mineLine(bx,bz,bx+3*u,bz+3*v))
    mineBanks.push({id:'fish-'+zone.id+(shallow?'-shelf':'-deep'),name:title,level:[5,20,38,54][i],fishTier:i+1,catchId:['rawFish1','rawFish2','rawFish6','rawFish7'][i],
      x:bx,z:bz,waterX:bx+(shallow?0:1),waterZ:bz+(shallow?1:0),
      mobX:bx+3*dx,mobZ:bz+3*dz,shallow,mine:true})
  }
  MINE_GATES.push({id:'mine-note-'+zone.id,x,z,toX:x,toZ:z,name:'Inspect '+name,mineNote:zone.id})
  for(const [j,[[u,v]]] of [start,end].entries()){
    const [toX,toZ]=j?start[0]:end[0]
    MINE_GATES.push({id:'mine-cross-'+zone.id+'-'+j,x:u,z:v,toX,toZ,mineCrossing:true,
      requiredAgility:Number(start[1].split(' ').at(-1)),name:start[1].replace(/ (\d+)$/,' · Agility $1')})
  }
}

mineBanks.push({id:'fish-wheelrace',name:'Wheelrace bream',mine:true,works:true,shallow:true,level:20,fishTier:2,catchId:'rawFish2',
  x:shaftX+7,z:shaftZ+24,waterX:shaftX+9,waterZ:shaftZ+24,mobX:shaftX+4,mobZ:shaftZ+24})
for(const [i,z] of [tramRun.near,tramRun.far].entries()){
  MINE_GATES.push({id:'mine-cross-gantry-'+i,name:'Wheelshaft service gantry · Agility 28',
    x:tramRun.x,z,toX:tramRun.x,toZ:i?tramRun.near:tramRun.far,
    mineCrossing:true,gantry:true,seconds:tramRun.seconds,requiredAgility:28})
}
