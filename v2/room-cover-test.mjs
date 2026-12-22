// Runtime-only placement review. No account, saved world, network or rendering.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {DUNGEONS,dungeonWalkable,dungeonLine,dungeonSight} from './dungeons.js'
import {shotClear,meleeContact,combatDistance} from './combat-grid.js'
import {gridSweep} from './navigation.js'
import {gridSize} from './creature-size.js'
import {DungeonRuns} from './dungeon-runs.js'
import {actor} from './game.js'

const runs=new DungeonRuns({solo:true},actor)
const pos=(x,z,gridFootprint=1)=>({x,z,gridFootprint})
const coords=p=>[p.x,p.z]
const routeClear=(from,to)=>gridSweep(from,from.x,from.z,to.x,to.z)
const both=(a,b,test)=>test(a,b)&&test(b,a)
function naturalCorner(cx,cz){
  // A legal peek at a floor/doorway junction. The straight ray crossing
  // missing floor must fail in both directions, the elbow must be traversable.
  const radius=cx===7088?19:13
  for(const [u,v] of [[0,1],[1,0],[0,-1],[-1,0]]){
    const edge=u?radius:cx===7088?17:13
    for(const sign of [-1,1])for(let j=3;j<=10;j++){
      const point=(along,across)=>pos(cx+along*u+across*v,cz+along*v-across*u)
      const a=point(edge+2.5,sign*(j-.5)),turn=point(edge-1.5,sign*(j-.5)),b=point(edge-1.5,sign*(j+3.5))
      if(![a,b,turn].every(p=>routeClear(p,p)))continue
      if(shotClear(a,b,7)||shotClear(b,a,7)||!both(a,turn,routeClear)||!both(turn,b,routeClear))continue
      if(!both(a,turn,shotClear)||!both(turn,b,shotClear))continue
      return [a,turn,b].map(coords)
    }
  }
  return null
}
function probe(fixture){
  const {x,z,w,d,kind,cx,cz}=fixture,low=kind==='Rail'
  const normalX=w<d||w===d&&Math.abs(cx-x)>Math.abs(cz-z)
  const make=(n,s=0,size=1)=>pos(x+(normalX?n:s),z+(normalX?s:n),size)
  const depth=normalX?w:d,width=normalX?d:w
  assert(!dungeonWalkable(x,z))
  const a=make(-(depth+1)/2),b=make((depth+1)/2)
  assert.equal(combatDistance(a,b),depth+1)
  for(const [from,to] of [[a,b],[b,a]]){
    assert(!meleeContact(from,to))
    assert(!routeClear(from,to))
    assert(!dungeonLine(from.x,from.z,to.x,to.z))
    assert.equal(dungeonSight(from.x,from.z,to.x,to.z),low)
    assert.equal(shotClear(from,to,depth+1),low)
    assert(!shotClear(from,to,depth))
  }
  const paths=[]
  for(const size of [1,2])for(const side of [-1,1]){
    const n=(depth+size)/2,s=(width+size)/2*side,offset=(size-1)/2
    const path=[make(-n,offset,size),make(-n,s,size),make(n,s,size),make(n,offset,size)]
    for(let i=1;i<path.length;i++)assert(both(path[i-1],path[i],routeClear),JSON.stringify([fixture,path]))
    const flankTarget=make(n+(size+1)/2,s+(size-1)*.5)
    assert(routeClear(flankTarget,flankTarget))
    assert(both(path[2],flankTarget,meleeContact),JSON.stringify([fixture,path[2],flankTarget]))
    assert(both(path[1],path[2],shotClear))
    paths.push({size,route:path.map(coords),meleeTarget:coords(flankTarget)})
  }
  return {center:[cx,cz],fixture:[x,z,w,d],kind,across:[coords(a),coords(b)],shotsBothWays:low,
    directWalk:false,directMelee:false,flanks:paths,naturalCorner:naturalCorner(cx,cz)}
}
const evidence=[]
for(const d of DUNGEONS){
  const roster=[]
  for(const s of d.spawns)roster.push(runs.createMonster(d,s,'cover',roster.length,roster))
  for(const floor of new Set(d.points.map(p=>p.floor))){
    const pieces=d.cover.filter(t=>t.floor===floor)
    const row={dungeon:d.name,floor,existing:pieces.filter(t=>!t.roomCover).length,rooms:[],bossExclusions:[]}
    for(const t of pieces.filter(t=>t.roomCover)){
      const room=d.points.find(p=>p.x===t.cx&&p.z===t.cz&&p.floor===floor&&p.kind==='Pack')
      assert(room)
      const report=probe(t)
      report.name=room.label
      const homes=roster.filter(a=>a.floor===floor&&Math.max(Math.abs(a.x-t.cx),Math.abs(a.z-t.cz))<12)
      assert(homes.length)
      for(const a of homes){
        assert(routeClear(a,a))
        assert(Math.abs(a.x-t.x)>=(t.w+gridSize(a))/2||Math.abs(a.z-t.z)>=(t.d+gridSize(a))/2)
      }
      report.occupied=homes.length
      row.rooms.push(report)
    }
    for(const boss of roster.filter(a=>a.floor===floor&&(a.kind==='Boss'||a.kind==='Mini-boss'))){
      for(const f of pieces.filter(t=>t.roomCover)){
        const separation=Math.max(Math.abs(f.x-boss.x)-f.w/2,Math.abs(f.z-boss.z)-f.d/2)
        assert(separation>boss.card.leash+boss.card.attack,d.name+' '+boss.name+' '+separation)
      }
      row.bossExclusions.push({name:boss.name,center:coords(boss),leash:boss.card.leash})
      if(boss.name==='M1 Rimehorn'){
        const lanes=[]
        for(const [u,v] of [[-1,0],[1,0],[0,-1],[0,1]]){
          const p=pos(boss.x+u*12,boss.z+v*12,gridSize(boss))
          assert(both(boss,p,routeClear)&&both(boss,p,shotClear))
          lanes.push(coords(p))
        }
        row.rooms.push({name:boss.name,center:coords(boss),kind:'Open',reason:'Preserve charge dodges and the west anchor approach',
          lanes,naturalCorner:naturalCorner(boss.x,boss.z)})
      }
    }
    evidence.push(row)
  }
}
const rooms=evidence.flatMap(f=>f.rooms)
assert.equal(rooms.length,19)
assert.equal(evidence.length,19)
console.log({floors:evidence.length,rooms:rooms.length,rails:rooms.filter(t=>t.kind==='Rail').length,
 screens:rooms.filter(t=>t.kind==='Screen').length,corners:rooms.filter(t=>t.naturalCorner).length})
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(evidence,null,2)+'\n')
