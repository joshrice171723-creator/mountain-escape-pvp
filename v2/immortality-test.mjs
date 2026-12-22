import assert from 'node:assert/strict'
import {Realm} from './realm.js'
const r=new Realm(null,g=>g.hero.id==='p1')
const v=r.join('p1','Tester'),k=r.join('p2','Opponent'),h=v.hero
assert.equal(v.running,true)
assert.equal(v.energy,100)
for(const g of [v,k]){
 g.running=true
 g.hero.weight=120
 g.move(1,0)
 for(let i=0;i<8;i++)g.tick(.05,false)
 g.move(0,0)
}
assert.equal(v.energy,100)
assert.ok(k.energy<100)
v.toggleRun()
assert.equal(v.running,false)
v.toggleRun()
Object.assign(h,{x:1,z:-1,poison:3.01})
Object.assign(k.hero,{x:0,z:-1})
v.tickActor(h,.05)
assert.equal(h.hp,h.maxHp)
const random=Math.random
try{
  Math.random=()=>.1
  const monster=r.sim.rivals.find(a=>a.species)
  Object.assign(monster,{x:0,z:-1,style:'melee',cd:0})
  for(const [g,a] of [[k,k.hero],[r.sim,monster],[k,k.hero]]){
    if(g===k&&a.cd){a.style='magic';a.bag.push('rune');g.spell='spark'}
    a.cd=0
    v.events=[]
    g.fight(a,h,.05)
    g.tickStrikes(2)
    assert(v.events.some(e=>e.type==='damage'&&e.actorId===h.id&&e.amount===0))
    assert.equal(h.hp,h.maxHp)
  }
}finally{Math.random=random}
v.xp=500
r.sim.die(h,k.hero)
assert.equal(v.xp,500)
assert.equal(h.hp,h.maxHp)
assert.equal(k.kills,0)
const profile=r.profile('p1')
assert(!('immortal' in profile.hero))
Object.assign(profile.hero,{hp:0,dead:1,immortal:true})
r.leave('p1')
const restored=r.join('p1','Tester',profile).hero
assert.equal(restored.hp,restored.maxHp)
assert.equal(restored.dead,0)
assert.equal(restored.immortal,true)
assert.equal(new Realm().join('p1','Ordinary',profile).hero.immortal,false)
k.die(k.hero,restored)
assert.equal(k.hero.hp,0)

