import assert from 'node:assert/strict'
import {DUNGEONS,dungeonLine,dungeonSight,dungeonWalkable} from './dungeons.js'
import {nearestGrid,pathTo,gridSweep} from './navigation.js'
import {validGateLanding} from './instances.js'
import {useDungeonObjective,canUseStair,tickDungeonObjectives} from './dungeon-objectives.js'
import {elevation} from './passes.js'

let gates=0,paths=0,rail=0,opaque=0,steps=0
function walk(a,b){
  let path
  for(let n=0;n<12;n++){
    path=pathTo(a.x,a.z,b.x,b.z)
    if(path.reason!=='waiting')break
  }
  assert(path.length,JSON.stringify([a.x,a.z,b.x,b.z,b.name,path.reason]))
  let prev=nearestGrid(null,a.x,a.z)
  for(const point of path){
    assert(gridSweep(null,prev.x,prev.z,point.x,point.z))
    assert(Number.isFinite(elevation(point.x,point.z)))
    prev=point
    steps++
  }
  assert(Math.hypot(prev.x-b.x,prev.z-b.z)<=1.5)
  paths++
}
for(const d of DUNGEONS){
  assert.equal(d.min,1)
  assert.equal(d.max,5)
  const entries=new Map([[1,{x:d.gates[0].toX,z:d.gates[0].toZ}]])
  for(const p of d.gates)if(p.kind==='stair'&&p.floor<p.nextFloor)entries.set(p.nextFloor,{x:p.toX,z:p.toZ})
  for(const p of d.gates){
    assert(validGateLanding(p,nearestGrid(null,p.toX,p.toZ)),p.name)
    gates++
    if(p.kind==='entry')continue
    const inside=p.site==='Ac'||p.site==='return'
    const panel=inside&&d.gates.find(q=>q.site==='Ab')
    const start=inside?{x:panel.toX,z:panel.toZ}:entries.get(p.floor)
    walk(start,p)
    if(p.kind==='stair'||p.requiredAgility||p.site==='Ab'||p.site==='return')walk(p,start)
  }
  for(const t of d.cover){
    const {x,z,w,d:depth}=t
    assert(!dungeonWalkable(x,z))
    const dx=w===1&&depth===5?1:0,dz=dx?0:Math.ceil(depth/2)
    assert(!dungeonLine(x-dx,z-dz,x+dx,z+dz))
    if(t.kind==='Rail'){
      assert(dungeonSight(x-dx,z-dz,x+dx,z+dz))
      rail++
    }else{
      assert(!dungeonSight(x-dx,z-dz,x+dx,z+dz))
      opaque++
    }
  }
}
const g={hero:{id:'walker'},log(){}}
const run=d=>({d,members:new Set(['walker']),monsters:d.spawns.map(s=>({...s,hp:0})),tick:0,used:new Set(),activations:new Map()})
const r=run(DUNGEONS[7])
const use=site=>useDungeonObjective(g,r,r.d.gates.find(p=>p.site===site))
assert(!use('Ab'))
use('A2')
assert(!r.used.has('Read witness'))
for(const s of ['A1','A2','A3','Aa'])use(s)
assert(use('Ab')&&use('return'))
assert(!useDungeonObjective(g,run(r.d),r.d.gates.find(p=>p.site==='Ab')))
for(const d of DUNGEONS){
  const r=run(d)
  for(const p of d.gates.filter(p=>p.kind==='stair')){
    if(p.nextFloor<p.floor){assert(canUseStair(g,r,p));continue}
    const objective=d.gates.filter(q=>q.kind==='objective'&&!q.requiredAgility&&q.floor===p.floor)
    for(const q of objective){
      useDungeonObjective(g,r,q)
      if(q.name.endsWith(' anchor')){
        assert(!r.used.has(q.name))
        r.tick+=4
        tickDungeonObjectives(r,[g])
        assert(r.used.has(q.name))
      }
    }
    if(d.index===6&&p.letter==='C')useDungeonObjective(g,r,d.gates.find(q=>q.name==='Bell loft'))
    assert(canUseStair(g,r,p),d.name+' '+p.name)
  }
}
console.log({gates,paths,steps,rail,opaque})
