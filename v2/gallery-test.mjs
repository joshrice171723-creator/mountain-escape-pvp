import assert from 'node:assert/strict'
import {Renown} from './renown.js'
import {Realm} from './realm.js'
import {pathTo,clearLine,walkable,nearestGrid} from './navigation.js'
for(const sign of [-1,1]){
  assert(!walkable(sign*204,126))
  assert(!clearLine(sign*180,126,sign*230,126))
  for(const z of [186,207,228])assert(clearLine(sign*180,z,sign*230,z))
  let path
  for(let i=0;i<24;i++){
    path=pathTo(0,80,sign*230,400)
    if(path.reason!=='waiting')break
  }
  assert.deepEqual(path.at(-1),nearestGrid(null,sign*230,400),path.reason)
  assert(path.length)
  let start=nearestGrid(null,0,80)
  for(const p of path){
    assert(clearLine(start.x,start.z,p.x,p.z))
    start=p
  }
}
const r=new Realm(),[a,b,c]=['a','b','p1'].map(id=>r.join(id,id))
for(const g of [a,b,c])Object.assign(g.hero,{x:0,z:122})
const walk=()=>{for(let i=0;i<1200;i++)c.tick(.05,false)}
assert(!c.tomato(a.hero.id))
c.galleryStairs(4);walk()
assert.equal(c.hero.galleryY,5)
c.galleryStairs(6);walk()
assert.equal(c.hero.galleryY,10)
c.walk(60,170);walk()
assert.equal(c.hero.x,60)
for(let i=1;i<=5;i++){
  c.walk(62.6+(i-.5)*2.4,170);walk()
  assert.equal(c.hero.galleryY,10+.4*i)
}
const bag=JSON.stringify(c.bag),victim=JSON.stringify(a.hero)
const fruit=new Set()
for(let i=0;i<5;i++){
  assert(c.tomato(a.hero.id))
  assert(!c.tomato(a.hero.id))
  fruit.add(c.events.at(-1).fruit)
  for(let j=0;j<25;j++)c.tick(.05,false)
}
assert.equal(fruit.size,5)
assert.equal(JSON.stringify(c.bag),bag)
assert.equal(JSON.stringify(a.hero),victim)
assert(!c.tomato(c.hero.id))
assert(!c.tomato(c.arenaMerchant.id))
Object.assign(a.hero,{x:-164,z:251})
assert(!c.tomato(a.hero.id))
Object.assign(a.hero,{x:0,z:122})
c.move(1,0);walk();c.move(0,0)
assert(c.hero.x<=73.9&&c.hero.x>72)
c.walk(0,226);walk()
assert.equal(c.hero.galleryY,11.2)
c.walk(48.6,167.1);walk()
c.walk(0,168);walk()
assert.equal(c.hero.x,48.6)
const stats={duelWins:4,arenaKills:0}
r.renown=new Renown()
r.renown.people.set('p1',stats)
r.renown.people.set('p2',{duelWins:51})
c.galleryStairs(12);walk()
assert.equal(c.hero.galleryY,10)
stats.duelWins=5
c.galleryStairs(12);c.tick(.05,false);c.tick(.05,false)
stats.duelWins=0;walk()
assert.equal(c.hero.galleryY,10)
stats.duelWins=5
c.galleryStairs(12);walk()
assert.equal(c.hero.galleryY,37)
stats.duelWins=4
assert(!c.tomato(a.hero.id))
stats.duelWins=5
assert(c.tomato(a.hero.id))
c.walk(74,177);walk()
assert.equal(c.hero.x,74)
for(const [x,z] of [[195,222],[213,153],[108,63],[108,138],[0,330],[-213,294],[-213,153],[-108,63],[74,177]]){
  c.walk(x,z)
  for(let i=0;i<3600&&c.goal;i++)c.tick(.05,false)
  assert(Math.hypot(c.hero.x-x,c.hero.z-z)<.01,'Terrace access '+x+','+z)
}
for(const [x,z] of [[0,168],[198,87],[90,372],[213,216],[0,384]]){
  c.walk(x,z);walk()
  assert.equal(c.hero.x,74)
}
c.galleryStairs(14);walk()
assert.equal(c.hero.galleryY,37)
stats.duelWins=20
c.galleryStairs(14);walk()
assert.equal(c.hero.galleryY,45)
for(const x of [42.9,73.1,58]){
  c.walk(x,177);walk()
  assert.equal(c.hero.x,x)
}
assert.equal(c.skywatchAccess,false)
c.galleryStairs(16);walk()
assert.equal(c.hero.galleryY,45)
stats.duelWins=52;r.renown.arenaPlaces=null
assert.equal(c.skywatchAccess,true)
c.galleryStairs(16)
for(let i=0;i<1200;i++){
  c.tick(.05,false)
  if(c.hero.galleryY>51&&c.hero.galleryY<114)assert(c.hero.x>=71.99)
}
assert.equal(c.hero.galleryY,114)
Object.assign(a.hero,{x:180,z:324})
assert(c.tomato(a.hero.id))
assert.equal(c.events.at(-1).targetY,0)
assert.equal(a.events.at(-1).type,'tomato')
c.walk(-7,176.5);walk()
assert.equal(c.hero.x,-7)
c.walk(0,180.5);walk()
assert.equal(c.hero.x,-7)
c.walk(11,177);walk()
assert.equal(c.hero.x,-7)
stats.duelWins=20;r.renown.arenaPlaces=null
assert.equal(c.skywatchAccess,false)
assert(!c.tomato(a.hero.id))
Object.assign(a.hero,{x:0,z:122})
c.galleryStairs(17);walk()
assert.equal(c.hero.galleryY,45)
const profile=r.profile('p1')
assert.equal(profile.hero.galleryY,undefined)
const rejoined=r.join('d','d',profile)
assert.equal(rejoined.hero.z,120.5)
assert.equal(rejoined.hero.galleryY,undefined)
r.leave('d')
for(const [x,z] of [[0,235],[-58,177],[0,119],[58,177]]){
  c.walk(x,z);walk()
  assert(Math.hypot(c.hero.x-x,c.hero.z-z)<.01)
}
stats.duelWins=0
assert(!c.tomato(a.hero.id))
c.galleryStairs(15);walk()
assert.equal(c.hero.galleryY,37)
c.galleryStairs(13);walk()
assert.equal(c.hero.galleryY,10)
c.walk(48.6,198);walk()
assert(Math.abs(c.hero.z-198)<.01)
for(const [x,z] of [[205,198],[48,71],[48,379]]){
  Object.assign(a.hero,{x,z})
  assert(!c.tomato(a.hero.id))
}
Object.assign(a.hero,{x:0,z:122})
assert(r.social.command(a,['duel','b',{stake:0,style:'melee',food:true}]))
assert(r.social.command(b,['acceptDuel','a',r.social.snapshot('b').duel.id]))
const target=[a,b].sort((u,v)=>v.hero.x-u.hero.x)[0]
const before=JSON.stringify(target.hero)
assert(c.tomato(target.hero.id))
assert(!c.tomato(target.hero.id))
assert.equal(JSON.stringify(target.hero),before)
assert(target.events.some(e=>e.type==='tomato'))
assert(!target.combatTimer&&!target.targetId)
c.galleryStairs(7);walk()
assert.equal(c.hero.galleryY,5)
c.galleryStairs(5);walk()
assert.equal(c.hero.galleryY,undefined)
assert.equal(c.hero.z,120.5)
console.log('Gallery stairs, exterior routes and harmless castle fruit throws passed')
