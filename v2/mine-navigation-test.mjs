import assert from 'node:assert/strict'
import {shaftOres} from './shaft-ores.js'
import {MINE_GATES,minePath,mineWalkable,mineBanks,mineComponent} from './mines.js'
import {walkable,pathTo,clearLine,gridSweep,nearestGrid} from './navigation.js'
import {shotClear} from './combat-grid.js'
import {instanceAt,GATES} from './instances.js'
import {mineZones} from './mine-cards.js'
import {stands} from './mine-stands.mjs'
import {miningCommand,tickMining,oreTimers,restoreOreTimers} from './mining.js'
import {buildMines} from './mine-art.js'
const point=([x,z])=>({x,z})
const exits=MINE_GATES.filter(g=>g.id.startsWith('mine-out'))
assert.equal(shaftOres.length,101)
assert.equal(new Set(shaftOres.map(r=>r[0])).size,101)
const savings=[]
for(const gate of MINE_GATES){
  assert(GATES.includes(gate))
  assert(walkable(gate.x,gate.z)&&walkable(gate.toX,gate.toZ),gate.name)
  assert.equal(instanceAt(gate.x),gate.x>930?'mine':'wild')
  if(gate.mineCrossing){
    const steps=pathTo(gate.x,gate.z,gate.toX,gate.toZ).length
    const saved=(Math.ceil(steps/2)-Math.ceil((gate.seconds??6)/.6))*.6
    assert(saved>=5,gate.name)
    savings.push(saved.toFixed(1))
  }
}
const guarded=[0,0,0,0]
for(const [node,[x,z],[u,v],exit] of stands){
  const row=shaftOres.find(([,a,b])=>x===a&&z===b)
  assert(row,node)
  const [id]=row
  const gate=exits.find(g=>g.name.endsWith(' - '+exit))
  assert(mineWalkable(x,z)&&mineWalkable(u,v)&&clearLine(x,z,u,v),node)
  assert(minePath(gate.x,gate.z,x,z).length,node)
  let p=nearestGrid(null,gate.x,gate.z)
  let path=pathTo(p.x,p.z,u,v)
  for(let i=0;i<4&&path.reason==='waiting';i++)path=pathTo(p.x,p.z,u,v)
  assert(path.length,node)
  for(const q of path){
    assert(gridSweep(null,p.x,p.z,q.x,q.z),node)
    p=q
  }
  assert.deepEqual(p,{x:u,z:v})
  const index='WXYZ'.indexOf(node[0])
  if(mineZones[index].groups.some(c=>c.pts.some(([a,b])=>Math.max(Math.abs(x-a),Math.abs(z-b))<=3)))guarded[index]++
  const realm={}
  const make=()=>({resourceRealm:realm,hero:{x:u,z:v,hp:10},mineXP:13034431,bag:[],usedSlots:bag=>bag.length})
  const a=make(),b=make()
  assert(miningCommand(a,'mine',id),node)
  assert(miningCommand(b,'mine',id),node)
  for(const g of [a,b,a])tickMining(g,10,()=>0)
  assert.deepEqual(a.bag,Array(row[4]>60?2:1).fill(row[3]),node)
  assert.deepEqual(b.bag,[],node)
  assert.equal(a.miningJob,null)
  b.resourceRealm={}
  restoreOreTimers(b.resourceRealm,oreTimers(realm))
  assert(!miningCommand(b,'mine',id))
}
assert.deepEqual(guarded,[11,13,15,17])
for(const a of exits)for(const b of exits){
  if(a===b)continue
  assert.equal(!!minePath(a.x,a.z,b.x,b.z).length,a.name.split(' - ')[0]===b.name.split(' - ')[0])
}
let patrols=0,rails=0
const homes=new Set()
for(const z of mineZones)for(const c of z.groups){
  for(const p of c.pts){
    assert(mineWalkable(...p)&&!homes.has(String(p)),c.card)
    homes.add(String(p))
  }
  if(c.route){
    assert.equal(pathTo(...c.route.flat()).length,(c.period-8)/2,c.card)
    patrols++
  }
  if(!c.rail)continue
  const [a,b]=c.pull
  assert(shotClear(point(a),point(c.pts[0]),6),c.card)
  assert.equal(pathTo(...a,...b).length,4,c.card)
  assert(c.rail.every(p=>!mineWalkable(...p)),c.card)
  assert(!mineWalkable(...c.screen),c.card)
  const [x,y]=c.screen
  assert(!shotClear({x:x-1,z:y},{x:x+1,z:y},3))
  assert(pathTo(...c.pts[0],...a).length>6,c.card)
  rails++
}
assert.equal(homes.size,556)
for(const p of mineBanks){
  assert(!mineWalkable(p.waterX,p.waterZ)&&mineWalkable(p.mobX,p.mobZ))
  assert(mineWalkable(p.x,p.z)&&clearLine(p.x,p.z,p.mobX,p.mobZ))
  const other=pathTo(p.x,p.z,p.mobX,p.mobZ)
  assert(other.length>=2&&other.length<=4,p.name)
  assert.notEqual(mineComponent(p.x,p.z),null)
}
let primitives=0
function emit(...args){assert(args.flat().every(Number.isFinite));primitives++}
buildMines({beam:emit,box:emit,tri:emit,quad:emit,layer(){}})
console.log({ore:stands.length,guarded,homes:homes.size,patrols,rails,banks:mineBanks.length,savings,primitives})
