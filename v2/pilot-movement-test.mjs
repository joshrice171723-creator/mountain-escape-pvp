import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {pilotForks,pilotDeck,pilotLanes,pilotTravel} from './pilot-ground.js'

const realm=new Realm()
let game=realm.join('walker','Walker')
const peer=realm.join('observer','Observer')
const [south,north]=pilotForks
const center={x:(south.x+north.x)/2,z:(south.z+north.z)/2}
const dt=.05
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const height=a=>pilotTravel(a.x,a.z,!!a.upper)

function travel(start,end){
  const a=game.hero
  Object.assign(a,start,{upper:false,route:null})
  game.running=true
  game.energy=100
  game.walk(end.x,end.z)
  let time=0,apex=0
  while(distance(a,end)>.0001&&time<22){
    const old={...a}
    // Hold sprint available to isolate travel geometry from energy drain.
    game.energy=100
    game.step(a,game.goal,0,dt)
    const leg=Math.hypot(distance(a,old),height(a)-height(old))
    assert(leg<=6.5*dt+.001,'Exceeded sprint distance at '+a.x+','+a.z)
    if(distance(a,center)<1){
      assert.equal(a.upper,true,'Dropped below deck')
      assert.equal(height(a),pilotDeck(a.x,a.z))
      apex++
    }
    time+=dt
  }
  assert(apex&&distance(a,end)<.0001&&!a.upper,'Did not reach opposite landing')
  assert(time>15.4&&time<15.65,'Unexpected deck travel time '+time)
  return time
}
const times=[travel(south,north),travel(north,south)]
const low=['Widow Glen second exit','Crownspan valley','Flint Ridge second exit']
  .flatMap(name=>pilotLanes.find(l=>l.name===name).points_XZY)
  .map(([x,z,y])=>({x,z,y}))
function valley(points,highTime){
  const a=game.hero
  Object.assign(a,{x:points[0].x,z:points[0].z,upper:false,route:null})
  game.running=true
  let time=0
  for(const p of points.slice(1)){
    if(distance(a,p)<.0001)continue
    game.walk(p.x,p.z)
    while(distance(a,p)>.0001&&time<30){
      game.energy=100
      game.step(a,game.goal,0,dt)
      assert(!a.upper,'Stairs switched to deck at '+a.x+','+a.z)
      time+=dt
    }
    assert(distance(a,p)<.0001&&Math.abs(height(a)-p.y)<.03,'Missed stair station '+JSON.stringify(p))
  }
  assert(time-highTime>=8&&time-highTime<=12,'Unexpected valley travel time '+time)
  return time
}
const lowTimes=[valley(low,times[0]),valley(low.slice().reverse(),times[1])]
for(const start of pilotForks){
  Object.assign(game.hero,start,{upper:false})
  game.step(game.hero,center,0,dt,true)
  assert.equal(game.hero.upper,true,'Manual entry failed at '+start.z)
}
game.walk(center.x,center.z,true)
assert.equal(game.goal.upper,true)
for(let i=0;i<350&&distance(game.hero,center)>.0001;i++)game.step(game.hero,game.goal,0,dt)
assert(distance(game.hero,center)<.0001&&game.hero.upper)
assert.equal(realm.snapshot('observer').rivals.find(r=>r.id==='walker').upper,true)
const profile=realm.profile('walker')
realm.leave('walker')
game=realm.join('walker','Walker',profile)
const a=game.hero,b=peer.hero
assert.equal(a.upper,true)
assert(Math.abs(height(a)-26)<.01)
Object.assign(b,center,{upper:false})
assert(height(a)-height(b)>18)
Object.assign(a,{armed:true,style:'ranged',equipped:{weapon:'bow1'},bag:['arrow','arrow'],cd:0})
game.fight(a,b,dt)
assert.equal(game.pendingStrikes.length,0,'Shot through the bridge')
assert.equal(a.bag.length,2,'Blocked shot consumed ammunition')
Object.assign(a,center,{upper:true,route:null})
Object.assign(b,{x:center.x+.4,z:center.z-1,upper:true})
game.fight(a,b,dt)
assert.equal(game.pendingStrikes.length,1,'Clear shot on deck blocked')
assert.equal(a.bag.length,1)
const cast=game.pendingStrikes[0].castId
Object.assign(b,center,{upper:false})
game.tickStrikes(2)
assert(game.events.some(e=>e.type==='fizzle'&&e.castId===cast),'A moving target received a shot through the deck')
game.teleportTo()
assert.equal(a.upper,false)
console.log('Crownspan deck / valley seconds',times.map(t=>t.toFixed(2)),lowTimes.map(t=>t.toFixed(2)),
  'manual entry, click, reconnect, peer snapshot, cover and recall passed')
