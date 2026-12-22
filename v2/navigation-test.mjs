import {ridges} from './scenic-data.js'
import {inPilot,pilotPonds} from './pilot-ground.js'
import pilot from './pilot-data.json' with {type:'json'}
import districts from './district-data.json' with {type:'json'}
import './mountain-cliff-test.mjs'
import {GATES,validGateLanding} from './instances.js'
import {combatLayer} from './combat-grid.js'
import {STEP} from './gameplay-clock.js'
import assert from 'node:assert/strict'
import {pathTo,walkable,riverX,BRIDGES,clearLine,clampPoint,instanceCenter,region,LANDMARKS,WILD_HALF,WILD_DEPTH,nearestGrid,gridSweep} from './navigation.js'
import {mapPoint} from './map.js'
import {Game} from './game.js'
// The renderer omits legacy boxes inside the surveyed terrain.
for(const ridge of ridges)if(!inPilot(ridge.x,ridge.z))assert(!walkable(ridge.x,ridge.z))
const focused=process.argv.includes('--focused')
for(const [x,z,name,kind] of LANDMARKS)if(kind!=='mine'&&(!focused||['Briar Camp','The Rift','Blackpine Keep'].includes(name)))check({x:0,z:3},{x,z})
console.log('Landmark routes passed')
for(let z=-1;z>=-140;z-=5)for(let x=-140;x<=140;x+=5)assert(['scrub','pine'].includes(region(x,z)))
// A crowd across the narrow bridge must never push a walker off the route.
for(const manual of [true,false]){
  const g=new Game({server:true,shared:true})
  Object.assign(g.hero,{x:4.5,z:-13.5})
  g.actors=[g.hero,...Array.from({length:9},(_,i)=>({x:6.5,z:-14.5+i%2,hp:20,player:true}))]
  if(manual)g.move(1,0)
  else g.walk(8,-14)
  for(let i=0;i<4;i++){
    g.worldTick=i
    g.tick(STEP,false)
    assert.equal(g.hero.z,-13.5)
    assert.equal(g.hero.x,5.5+i)
  }
  assert.ok(g.hero.x>7.9)
}
assert(clearLine(-60,-94,-50,-94)) // The old mine box is gone on surveyed terrain.
for(const [x,z,u,v] of [[-54,15,-47,15],[1,3.65,6,3.65],[-25,16,-7,16],[-5,20,5,20],[54.5,-257.5,79.5,-257.5],[3,-12,9,-12]]){
  assert(!clearLine(x,z,u,v))
  check({x,z},{x:u,z:v})
  const g=new Game({server:true,shared:true})
  Object.assign(g.hero,nearestGrid(g.hero,x,z));g.move(1,0)
  for(let i=0;i<60;i++)g.update(STEP)
  assert(g.hero.x<u&&walkable(g.hero.x,g.hero.z))
}
for(const z of [6,8,10])assert(clearLine(-33,z,-15,z))
for(const [x,z] of [[0,20],[21,49],[-21.9,37],[74,49],[125,9],[133,17]])assert(!walkable(x,z))
for(const point of [{x:53,z:35},{x:53,z:4},{x:36,z:20},{x:-27,z:35}]){
  check({x:-50.5,z:13.5},point)
  check(point,{x:0,z:80})
  check({x:0,z:80},point)
}
assert(clearLine(-8,25,9,25))
assert(!clearLine(-8,20,9,20))
for(const z of [2,5.99,10.01,14]){
  assert(walkable(-27,z))
  assert(!clearLine(-30,z,-1,z))
  check({x:-30,z},{x:-1,z})
  check({x:-1,z},{x:-30,z})
}
for(const x of [-73,-28])for(const z of [0,30]){
  check({x,z},{x:0,z:79})
  check({x:0,z:79},{x,z})
}
assert(!walkable(-73.01,8)&&!walkable(-40,30.01)&&walkable(-16,8))
assert(!clearLine(-50,-1,-50,1))
assert(!clearLine(-50,1,-50,-1))
for(const [a,b] of [[-.5,.5],[.5,-.5]])assert(!gridSweep(null,-50.5,a,-50.5,b))
assert(clearLine(.5,-.5,.5,.5)&&clearLine(.5,.5,.5,-.5))
for(const z of [20,22,24])assert(clearLine(-28,z,-26,z))
for(const z of [19.99,24.01])assert(!clearLine(-29,z,-26,z))
for(const [x,z] of [[-50.5,15],[-39,8],[-39,22],[-62,8],[-62,22]]){
  assert(!walkable(x,z))
  assert(!clearLine(x-2,z,x+2,z))
  check({x:x-2,z},{x:x+2,z})
  check({x:0,z:3},clampPoint(x,z))
}
const north={x:0,z:focused?-80:-1000}
check({x:-50.5,z:13.5},north)
check(north,{x:-50.5,z:13.5})
console.log('Crowded bridge, manual movement, bank, inn, fountain, mine and river passed')
let seed=93822
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function point(){
  const z=rng()<.24?16*rng():-(rng()<.5?88:WILD_DEPTH)*rng()
  return clampPoint(rng()<.45?riverX(z)+rng()*4-2:(rng()*2-1)*(z>0?10:WILD_HALF+5),z)
}
function check(a,b){
  let route
  for(let attempt=0;attempt<128;attempt++){
    route=pathTo(a.x,a.z,b.x,b.z)
    if(route.reason!=='waiting')break
  }
  assert.deepEqual(route.at(-1),nearestGrid(null,b.x,b.z),JSON.stringify({from:[a.x,a.z],to:b,reason:route.reason}))
  a=nearestGrid(null,a.x,a.z)
  for(const p of route){
    assert(Math.max(Math.abs(a.x-p.x),Math.abs(a.z-p.z))<=1&&gridSweep(null,a.x,a.z,p.x,p.z))
    assert(clearLine(a.x,a.z,p.x,p.z))
    const count=Math.ceil(Math.hypot(p.x-a.x,p.z-a.z)/.09)
    for(let i=1;i<count;i++)assert(walkable(a.x+(p.x-a.x)*i/count,a.z+(p.z-a.z)*i/count))
    if(b.z<0&&a.z<0)assert(p.z<=0)
    a=p
  }
}
for(const z of BRIDGES)if(!inPilot(riverX(z),z))assert(clearLine(riverX(z)-1,z,Math.min(8.5,riverX(z)+1),z))
const surveyed=[...districts.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
const crossings=surveyed.flatMap(d=>d.survey.construction.water.crossings)
assert.equal(crossings.length,16)
for(const {x,z,name} of crossings){
  assert(clearLine(x-1,z,x+1,z),name)
  check({x:x-1,z},{x:x+1,z})
}
assert(!clearLine(-6,-1,-6,1))
assert(!clearLine(-17,-76,-13,-76))
assert(!clearLine(-17,-76.1,-13,-76.1))
function shore(x,z,dx,dz){
  for(let i=0;i<=32;i++,x+=dx,z+=dz){
    if(walkable(x,z)&&nearestGrid(null,x,z))return {x,z}
  }
  assert.fail('No accessible shore at '+x+','+z)
}
assert.equal(pilotPonds.length,45)
for(const {x,z,width_X,depth_Z,name} of pilotPonds){
  const w=width_X/2,d=depth_Z/2
  assert(!walkable(x,z))
  assert(!clearLine(x-w-1,z,x+w+1,z))
  if(!focused||['P01','P15','P17'].includes(name)){
    check(shore(x-w-1,z,-1,0),shore(x+w+1,z,1,0))
    check(shore(x,z-d-1,0,-1),clampPoint(x,z))
  }
}
for(const gate of GATES.filter(g=>g.toX===700)){
  assert(clearLine(gate.x,gate.z,gate.x,gate.z+3))
}
console.log('Bridges, gate and ponds passed')

const canvas={getBoundingClientRect:()=>({left:0,top:0,width:610,height:610})}
const span=Math.max(2*(WILD_HALF+15),WILD_DEPTH+448),mid=(426-WILD_DEPTH)/2
for(const x of [-WILD_HALF,WILD_HALF]){
  const g=new Game({server:true,shared:true})
  Object.assign(g,{iceMember:true,fireKey:true,icefallTime:()=>60000,agilityLevel:99})
  if(focused)Object.assign(g.hero,nearestGrid(g.hero,x-Math.sign(x)*12,-WILD_DEPTH+10))
  g.actors=[g.hero]
  const p=mapPoint(canvas,305+x*610/span,305+(-WILD_DEPTH-mid)*610/span,g,{},true)
  assert(p&&Math.abs(p.x-x)<1e-6&&Math.abs(p.z+WILD_DEPTH)<1e-6)
  assert(!walkable(x*1.001,-WILD_DEPTH)&&!walkable(x,-WILD_DEPTH-.01))
  check(g.hero,{x,z:-WILD_DEPTH})
  g.walk(x,-WILD_DEPTH)
  for(let i=0;i<9000&&g.goal;i++)g.update(STEP)
  assert.equal(g.goal,null)
  assert.deepEqual({x:g.hero.x,z:g.hero.z},nearestGrid(g.hero,x,-WILD_DEPTH))
}
console.log(focused?'Regional map corners and local approaches passed':'Regional map corners and long-distance auto-walk passed')

for(const gate of GATES){
  assert(walkable(gate.x,gate.z),gate.id)
  assert(walkable(gate.toX,gate.toZ),gate.id)
  const landing=nearestGrid(null,gate.toX,gate.toZ)
  assert(validGateLanding(gate,landing),gate.id)
  if(combatLayer(gate)!==combatLayer(landing)){
    assert(!clearLine(gate.x,gate.z,gate.toX,gate.toZ),gate.id)
    assert.deepEqual(pathTo(gate.x,gate.z,gate.toX,gate.toZ),[],gate.id)
  }else check(gate,landing)
  const game={hero:{x:gate.x,z:gate.z}}
  const point=mapPoint(canvas,305,305,game,{},false)
  assert.deepEqual(point,{x:gate.x,z:gate.z})
  if(!instanceCenter(gate.x)&&!focused)check({x:0,z:3},point)
}
for(const origin of [500,700]){
  const game={hero:{x:origin,z:-21}}
  assert(!mapPoint(canvas,305+27*610/62,305,game,{},true))
  assert.deepEqual(clampPoint(origin+29,-90),{x:origin+26,z:-66})
  check({x:origin-26,z:-66},{x:origin+26,z:-14})
}
console.log('All gates, instance boundaries and isolated routes passed')
const cases=focused?0:4000
for(let i=0;i<cases;i++)check(point(),point())
if(cases)console.log(cases+' random routes passed')



