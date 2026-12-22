import assert from 'node:assert/strict'
import {Game} from './game.js'
import {Realm} from './realm.js'
import {pilotForks,pilotTravel} from './pilot-ground.js'

const dt=.05
const fresh=()=>new Game({server:true,shared:true})
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const close=(actual,expected,tolerance,reason)=>
  assert(Math.abs(actual-expected)<=tolerance,reason+' expected '+expected+', got '+actual)
const clean=(record,label)=>assert(!JSON.stringify(record).includes('"ownerMobility"'),label+' leaked owner mobility')

function flat(g,running,speed,manual){
  const h=g.hero
  Object.assign(h,{x:0,z:2.7,route:null,upper:false})
  g.energy=100
  g.running=running
  g.move(0,0)
  if(manual)g.move(1,0)
  else g.walk(1,2.7)
  g.tick(dt,false)
  close(h.x/dt,speed,1e-8,'Flat speed')
  close(h.z,2.7,1e-8,'Heading')
  if(running&&speed===6.5)close(g.energy,100-(8+(h.weight||0)*.18)*dt,1e-8,'Normal sprint cost')
  else assert.equal(g.energy,100,'Unexpected drain')
  g.move(0,0)
}

const owner=fresh(),ordinary=fresh()
owner.ownerMobility=true
for(const manual of [true,false]){
  flat(owner,false,7.2,manual)
  flat(owner,true,13,manual)
  flat(ordinary,false,3.6,manual)
  flat(ordinary,true,6.5,manual)
}
// A privileged game must still use ordinary speeds for other actors.
const other={x:0,z:2.7,merchant:true,route:null,upper:false}
owner.step(other,{x:1,z:2.7},2.5,dt,true)
close(other.x,2.5*dt,1e-8,'Non-owner actor')

function crossing(g,from,to,running,speed){
  const h=g.hero
  Object.assign(h,from,{route:null,upper:false})
  g.energy=100
  g.running=running
  g.walk(to.x,to.z)
  let ticks=0,travel=0,midspan=false
  while(distance(h,to)>.0001&&ticks<650){
    const prev={x:h.x,z:h.z,y:pilotTravel(h.x,h.z,!!h.upper)}
    g.tick(dt,false)
    ticks++
    const y=pilotTravel(h.x,h.z,!!h.upper)
    const leg=Math.hypot(distance(h,prev),y-prev.y)
    assert(leg<=speed*dt+.001,'Exceeded sloped speed limit')
    travel+=leg
    if(distance(h,to)>1&&distance(h,from)>1)assert(h.upper,'Dropped below Crownspan')
    if(y<=26.01&&h.upper)midspan=true
    if(g.ownerMobility)assert.equal(g.energy,100,'Owner lost energy on Crownspan')
  }
  assert(midspan&&!h.upper&&distance(h,to)<.0001,'Failed to traverse full deck')
  close(travel,100.434,.02,'Crownspan surface distance')
  close(ticks*dt,100.434/speed,dt+.002,'Crownspan crossing time')
  return (ticks*dt).toFixed(2)
}
const times=[]
for(const [from,to] of [pilotForks,pilotForks.slice().reverse()]){
  times.push([crossing(owner,from,to,true,13),crossing(owner,from,to,false,7.2),
    crossing(ordinary,from,to,false,3.6)])
}
clean(owner.character(),'Character')
const realm=new Realm()
const reviewer=realm.join('p1','Reviewer')
realm.join('p2','Observer')
reviewer.ownerMobility=true
const profile=realm.profile('p1')
clean(profile,'Profile')
clean(realm.snapshot('p1'),'Private snapshot')
clean(realm.snapshot('p2'),'Peer snapshot')
clean(realm.world(),'World')
realm.leave('p1')
// A supplied profile cannot enable server-only privileges on reconnect.
profile.ownerMobility=profile.hero.ownerMobility=true
const restored=realm.join('p1','Reviewer',profile)
assert(!restored.ownerMobility&&!restored.hero.ownerMobility)
flat(restored,true,6.5,true)
console.log('Owner mobility passed. Crownspan seconds [owner run, owner walk, ordinary walk]',times)
