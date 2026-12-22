import assert from 'node:assert/strict'
import data from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {Game} from './game.js'
import {walkable,clearLine} from './navigation.js'
import {pilotNodes,pilotForks,pilotBounds,pilotShortcut,shortcuts,pilotTravel} from './pilot-ground.js'
import {requiredLevel} from './district-high-gates.js'
import {towers} from './district-towers-04.js'

// M07. Find one common ground component, then prove every selected edge in
// both directions using ordinary hero movement. No map jumps or action links.
const districts=[...data.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
const game=new Game({server:true,shared:true})
game.agilityLevel=1
game.running=false
const hero=game.hero
assert(!game.ownerMobility)
assert.deepEqual(pilotBounds,[-425,-1120,425,0])
assert.equal(new Set(districts.map(d=>d.district)).size,20)
assert.equal(new Set(shortcuts.map(s=>s.id)).size,8)
for(const t of shortcuts)assert(!pilotShortcut(t.id,1,false).ok,t.id+' available at level 1')

const points=[],index=new Map(),buckets=new Map(),targets=[]
const radius=11
const bin=(i,j)=>i+256*j
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function node(x,z){
  const key=x+','+z
  if(index.has(key))return index.get(key)
  if(!walkable(x,z)||requiredLevel(x,z)>1)return null
  const i=Math.floor(x/radius),j=Math.floor(z/radius),k=bin(i,j)
  const p={x,z,i,j,id:points.length}
  points.push(p)
  index.set(key,p)
  if(!buckets.has(k))buckets.set(k,[])
  buckets.get(k).push(p)
  return p
}
function stop(district,label,[x,z]){
  targets.push({district,label,x,z,p:node(x,z)})
}
const town=node(hero.x,hero.z)
assert(town,'Invalid original town spawn')
// The vault itself has a 1.28 u solid half-width. Stand outside it within the 2.3 u transaction radius.
const bank=[game.townVault.x-1.6,game.townVault.z]
stop('Town','Bank interaction',bank)
Object.assign(hero,{x:bank[0],z:bank[1]})
assert(game.atBank)
game.gold=1
assert(game.depositGold(1)&&game.withdrawGold(1))
Object.assign(hero,{x:town.x,z:town.z})
let routes=0,forts=0,peaks=0,gates=0
const river=new Set()
for(const d of districts){
  const {district,survey}=d
  const {structures,water,defense}=survey.construction
  for(const r of d.routes){
    routes++
    stop(district,r.route_id+' start',r.points_XZ[0])
    stop(district,r.route_id+' finish',r.points_XZ.at(-1))
  }
  for(const p of structures){
    const [x,z]=p.opening_XZ
    // Solid records reserve a 3 by 2 interaction area outside the south wall.
    stop(district,p.name+(p.kind==='solid'?' approach':' entrance'),[x,z+(p.kind==='solid'?1:0)])
    if(p.exit_XZ)stop(district,p.name+' return',p.exit_XZ)
  }
  if(defense){
    forts++
    stop(district,'Fort capture',defense.banner_XZ)
  }
  for(const c of water.crossings){
    river.add(c.trial_id)
    stop(district,'River '+c.trial_id+' bank A',c.points_XZY[0])
    stop(district,'River '+c.trial_id+' bank B',c.points_XZY.at(-1))
  }
  for(const c of survey.climbs){
    for(const t of c.trails){
      stop(district,t.name+' foot',t.waypoints_XZ_trailY_groundY[0])
      if(c.agility>1){
        gates++
        stop(district,t.name+' gate',t.gate_XZY)
      }
    }
    if(c.agility<=1){
      peaks++
      stop(district,c.name+' summit',[c.peak.x,c.peak.z])
    }
  }
}
for(const {district,s} of towers)stop(district,'Tower landing',[s.xMin+.75,s.zSouth-.75])
assert.deepEqual([routes,forts,peaks,gates],[43,6,12,6])
assert.deepEqual([...river].sort((a,b)=>a-b),Array.from({length:16},(_,i)=>i+1))
const [south,north]=pilotForks
const mid=[(south.x+north.x)/2,(south.z+north.z)/2]
stop('Widow Glen','Crownspan valley',mid)

// Use survey centerlines for narrow passes and a sparse lattice on open ground.
for(const [x,z] of pilotNodes)node(x,z)
for(let z=0;z>=-1120;z-=7)for(let x=-420;x<=420;x+=7)node(x,z)
for(let z=0;z<=5;z++)for(let x=-7;x<=7;x++)node(x,z)

const edges=new Map()
const keyFor=(a,b)=>Math.min(a.id,b.id)*points.length+Math.max(a.id,b.id)
const blocked=0,candidate=1,verified=2
function passes(a,b){
  const key=keyFor(a,b)
  if(edges.has(key))return edges.get(key)!==blocked
  let ok=clearLine(a.x,a.z,b.x,b.z)&&clearLine(b.x,b.z,a.x,a.z)
  if(ok){
    const n=Math.ceil(distance(a,b)*3)
    for(let j=1;j<n;j++){
      if(requiredLevel(a.x+(b.x-a.x)*j/n,a.z+(b.z-a.z)*j/n)>1){ok=false;break}
    }
  }
  edges.set(key,ok?candidate:blocked)
  return ok
}
function flood(){
  const queue=[town]
  for(const point of points)point.parent=null
  town.parent=town
  for(let k=0;k<queue.length;k++){
    const a=queue[k]
    for(let i=a.i-1;i<=a.i+1;i++)for(let j=a.j-1;j<=a.j+1;j++){
      const nearby=buckets.get(bin(i,j))
      if(!nearby)continue
      for(const b of nearby){
        if(b.parent||distance(a,b)>radius||!passes(a,b))continue
        b.parent=a
        queue.push(b)
      }
    }
  }
  return queue.length
}

let ticks=0
function replay(a,b,deck=false){
  Object.assign(hero,{x:a.x,z:a.z,upper:false,route:null,moving:false})
  delete hero.towerY
  let high=false
  const limit=Math.ceil(distance(a,b)*20)+24
  for(let i=0;i<limit;i++){
    if(distance(hero,b)<1e-6)return !hero.upper&&high===deck
    const x=hero.x,z=hero.z
    game.step(hero,b,0,.05,true)
    ticks++
    if(hero.towerY!=null||game.shortcut||hero.x===x&&hero.z===z)return false
    if(hero.upper){
      if(!deck)return false
      if(Math.hypot(hero.x-mid[0],hero.z-mid[1])<.2)high=true
    }
    if(hero.z<=0&&!Number.isFinite(pilotTravel(hero.x,hero.z,!!hero.upper)))return false
  }
  return false
}

// Discard failed candidate edges and reroute all affected stops together.
// A failed edge never counts as a route. Successful segments are reusable.
let reached=0,attempts=0,rejected=0
for(;attempts<8;attempts++){
  reached=flood()
  let failures=0
  for(const {p} of targets){
    if(!p?.parent)continue
    for(let q=p;q!==town;q=q.parent){
      const a=q.parent,key=keyFor(a,q)
      if(edges.get(key)!==candidate)continue
      const ok=replay(a,q)&&replay(q,a)
      edges.set(key,ok?verified:blocked)
      if(!ok)failures++
    }
  }
  rejected+=failures
  if(!failures)break
}
function proven(p){
  if(!p?.parent)return false
  for(let q=p;q!==town;q=q.parent)if(edges.get(keyFor(q,q.parent))!==verified)return false
  return true
}
const matrix=targets.map(({district,label,x,z,p})=>{
  const ok=proven(p)
  return {district,label,x,z,out:ok,back:ok,...(!ok&&{reason:!p?'blocked stop':!p.parent?'disconnected':'failed replay'})}
})
const connected=[south,north].every(p=>proven(index.get(p.x+','+p.z)))
matrix.push({district:'Flint Ridge',label:'Crownspan deck',x:mid[0],z:mid[1],
  out:connected&&replay(south,north,true),back:connected&&replay(north,south,true)})
const failures=matrix.filter(row=>!row.out||!row.back)
console.log(JSON.stringify({agility:1,shortcuts:0,districts:districts.length,routes,forts,peaks,gates,
  crossings:river.size,nodes:points.length,reached,passes:Math.min(8,attempts+1),rejected,ticks,
  destinations:matrix.length,failures:failures.length,matrix}))
assert.equal(failures.length,0,JSON.stringify(failures.slice(0,15)))
