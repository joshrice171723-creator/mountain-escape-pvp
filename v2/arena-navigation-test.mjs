import assert from 'node:assert/strict'
import {GATES,instanceAt} from './instances.js'
import {COURTS,COURT_X,COURT_Z,OBSTACLES,STARTS,courtAt} from './duel-venue.js'
import {walkable,instanceCenter,pathTo,clearLine,clearShot,clampPoint,nearestGrid,gridSweep} from './navigation.js'
import {STEP} from './gameplay-clock.js'
import {Game} from './game.js'
import {mapPoint} from './map.js'

const lobby={x:0,z:79},gate={x:0,z:72},town={x:0,z:3}
assert.equal(instanceAt(lobby.x),'wild')
assert.equal(instanceCenter(lobby.x),undefined)
assert(!GATES.some(g=>g.id.startsWith('arena')))
assert.equal(COURTS.length,1)
assert(OBSTACLES.length>0)
assert.deepEqual(clampPoint(234,430),{x:230,z:426})
for(const [x,z] of [[-230.01,108],[230.01,108],[0,426.01],[900,-21]])assert(!walkable(x,z))
for(const x of [-16,0,16])assert(clearLine(x,66,x,78))
for(const x of [-18,18]){
  assert(!clearLine(x,66,x,78))
  assert(!clearLine(x,78,x,66))
  verifyRoute({x,z:66},{x,z:78})
  verifyRoute({x,z:78},{x,z:66})
}
for(const k of [-1,1]){
  for(const z of [185,207,229])assert(clearLine(k*180,z,k*222,z))
  for(const z of [184,230])assert(!clearLine(k*180,z,k*222,z))
  verifyRoute(lobby,{x:k*222,z:400})
  verifyRoute({x:k*222,z:400},lobby)
}
verifyRoute({x:-222,z:400},{x:222,z:400})
verifyRoute(town,lobby)
verifyRoute(lobby,town)
verifyRoute({x:-12,z:-12},{x:24,z:123})
verifyRoute({x:24,z:123},{x:-12,z:-12})

function verifyRoute(from,to){
  let route
  for(let i=0;i<128;i++){
    route=pathTo(from.x,from.z,to.x,to.z)
    if(route.reason!=='waiting')break
  }
  assert.deepEqual(route.at(-1),nearestGrid(null,to.x,to.z),JSON.stringify({from,to,reason:route.reason}))
  let a=nearestGrid(null,from.x,from.z)
  for(const b of route){
    assert(Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))<=1&&gridSweep(null,a.x,a.z,b.x,b.z))
    assert(clearLine(a.x,a.z,b.x,b.z))
    const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)*20))
    for(let i=0;i<=steps;i++){
      const p={x:a.x+(b.x-a.x)*i/steps,z:a.z+(b.z-a.z)*i/steps}
      assert(walkable(p.x,p.z))
      assert.equal(courtAt(p),courtAt(from))
    }
    a=b
  }
  return route
}
function blocked(a,b){
  assert(!clearLine(a.x,a.z,b.x,b.z))
  assert.deepEqual(pathTo(a.x,a.z,b.x,b.z),[])
}
for(const c of COURTS){
  const {x,z}=c,w=COURT_X,d=COURT_Z
  verifyRoute({x:x-w+.01,z:z+d-.01},{x:x+w-.01,z:z-d+.01})
  blocked(c,lobby);blocked(lobby,c);blocked(c,gate)
  assert(!clearShot(x,z,lobby.x,lobby.z))
  for(const side of [-1,1]){
    blocked({x:x+side*(w-.02),z},{x:x+side*(w+.02),z})
    blocked({x,z:z+side*(d+.02)},{x,z:z+side*(d-.02)})
  }
  assert(!clearLine(x-w-1,z-d+1,x-w+1,z-d-1))
  assert(verifyRoute({x:x-w-1,z},{x:x+w+1,z}).length>1)
}
for(const x of [-78,-48,0,48,78])for(const z of [207,186,168,150,131,72]){
  if(courtAt({x,z})||!walkable(x,z))continue
  verifyRoute(lobby,{x,z});verifyRoute({x,z},gate)
}
for(const a of STARTS)for(const b of STARTS)verifyRoute(a,b)
for(const {x,z,w,d} of OBSTACLES){
  assert(!walkable(x,z))
  const left=x-w/2,top=z-d/2
  assert(!clearLine(left-.1,top+.1,left+.1,top-.1))
  const a={x:left-.25,z},b={x:x+w/2+.25,z}
  assert(!clearLine(a.x,z,b.x,z))
  assert(clearShot(a.x,z,b.x,z))
  assert(verifyRoute(a,b).length>1)
  verifyRoute(a,clampPoint(x,z))
}
// A click on a booth reaches an interaction tile before the booth itself.
function assertExchangeArrival(walker){
  assert(walker.atExchange)
  assert.equal(walker.events.filter(e=>e.type==='exchangeOpen').length,1)
}
// Auto-walk from town to the lobby, through the market gate, and back.
const walker=new Game({server:true,shared:true})
walker.actors=[walker.hero]
for(const [x,z] of [[0,80],[-50.5,13.5],[0,3]]){
  walker.events.length=0
  walker.walk(x,z)
  for(let t=0;t<900&&walker.goal;t++){
    const {x:a,z:b}=walker.hero
    walker.update(STEP)
    assert(clearLine(a,b,walker.hero.x,walker.hero.z))
  }
  assert.equal(walker.goal,null)
  if(z===80)assert.equal(walker.events.filter(e=>e.type==='arenaOpen').length,1)
  if(x===-50.5)assertExchangeArrival(walker)
  else assert.deepEqual({x:walker.hero.x,z:walker.hero.z},nearestGrid(walker.hero,x,z))
}
// Both journal actions and ground clicks must use the short west passage.
const exchange={x:-50.5,z:13.5}
for(const journal of [true,false]){
  Object.assign(walker.hero,nearestGrid(walker.hero,lobby.x,lobby.z))
  for(const destination of [exchange,{x:0,z:80}]){
    walker.events.length=0
    if(journal)assert(destination===exchange?walker.visitExchange():walker.visitArena())
    else walker.walk(destination.x,destination.z)
    let crossed=false
    for(let t=0;t<900&&walker.goal;t++){
      const {x,z}=walker.hero
      walker.update(STEP)
      assert(clearLine(x,z,walker.hero.x,walker.hero.z))
      if((x+28)*(walker.hero.x+28)<=0&&walker.hero.x!==x){
        const crossing=z+(-28-x)*(walker.hero.z-z)/(walker.hero.x-x)
        assert(crossing>=20-1e-8&&crossing<=24+1e-8);crossed=true
      }
    }
    assert(crossed)
    assert.equal(walker.goal,null)
    if(destination===exchange)assertExchangeArrival(walker)
    else assert.deepEqual({x:walker.hero.x,z:walker.hero.z},nearestGrid(walker.hero,destination.x,destination.z))
  }
}
for(const z of [19.99,24.01]){
  assert(walkable(-27,z))
  assert(!clearLine(-29,z,-25,z))
  assert(clearLine(-27,z,-26,z))
}
for(const p of [{x:-27,z:22},{x:-24,z:85},lobby]){
  verifyRoute(p,exchange);verifyRoute(exchange,p)
}
blocked(COURTS[0],exchange);blocked(exchange,COURTS[0])
// Replan against a moving target, not just a fixed destination.
const game=new Game({server:true}),hero=game.hero
Object.assign(hero,nearestGrid(hero,STARTS[0].x,STARTS[0].z))
let reached=false
for(let i=0;i<520;i++){
  const target={x:-24-Math.sin(i*.05)*4,z:144}
  const {x,z}=hero
  game.worldTick=i
  game.step(hero,target,0,STEP)
  assert(clearLine(x,z,hero.x,hero.z))
  if(Math.hypot(hero.x-target.x,hero.z-target.z)<1.8&&clearLine(hero.x,hero.z,target.x,target.z)){
    reached=true;break
  }
}
assert(reached,'Melee pursuit stalled')
for(const p of [{x:6,z:79},{x:-2,z:79}])verifyRoute(gate,p)
blocked(COURTS[0],town)
const canvas={getBoundingClientRect:()=>({left:0,top:0,width:610,height:610})}
const click=(hero,{x,z},full=true)=>{
  const scale=full?610/1968:610/164*(hero.x<=-26.5?2.45:hero.z>=36?1.86:3.15)
  return mapPoint(canvas,305+(x-(full?0:hero.x))*scale,305+(z-(full?-547:hero.z))*scale,{hero},{},full)
}
for(const full of [true,false]){
  assert.deepEqual(click({x:0,z:70},{x:0,z:80},full),{x:0,z:80})
  assert.deepEqual(click({x:-50.5,z:13.5},{x:-50.5,z:15},full),{x:-50.5,z:13.5})
}
assert.deepEqual(click(lobby,{x:-50.5,z:15}),exchange)
assert.deepEqual(click(exchange,{x:0,z:80}),{x:0,z:80})
verifyRoute({x:-24,z:22},click({x:-24,z:22},{x:-27,z:22},false))
assert.equal(click(lobby,COURTS[0]),null)
assert.equal(click(COURTS[0],gate),null)
verifyRoute(COURTS[0],click(COURTS[0],COURTS[0]))
verifyRoute(lobby,click(lobby,{x:-24,z:77}))
for(const obstacle of OBSTACLES)verifyRoute(COURTS[0],click(COURTS[0],obstacle))
console.log('Shared arena, obstacle detours, shots, pursuit, lobby routes and both map projections passed')

