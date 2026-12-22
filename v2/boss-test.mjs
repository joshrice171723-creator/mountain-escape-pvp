import {boneDrop} from './burial.js'
import assert from 'node:assert/strict'
import {Game} from './game.js'
import {extent,meleeContact} from './combat-grid.js'
import {prepareActor} from './tile-motion.js'
import {bossEffect,updateWarnings} from './boss-art.js'
import {Scene} from 'three'
const g=new Game({server:true}),h=g.hero
const encounters=g.rivals.filter(a=>a.boss||a.dragonType)
assert.equal(encounters.length,9)
const warden=encounters.find(a=>a.name==='Skyhold Warden')
assert.deepEqual(warden.home,{x:325,z:-105})
const scene=new Scene()
for(const a of encounters){
  prepareActor(g,a)
  const i=g.rivals.indexOf(a),r=extent(a)
  const adjacent=[]
  for(let k=-r;k<=r;k++)for(const sign of [1,-1]){
    adjacent.push({x:a.x+k,z:a.z+sign*(r+1)},{x:a.x+sign*(r+1),z:a.z+k})
  }
  const contact=adjacent.find(p=>meleeContact(p,a))
  assert(contact,a.name+' has no accessible edge')
  const reset=()=>Object.assign(h,{...contact,hp:500,maxHp:500,immortal:false,cd:0})
  const start=()=>{a.cd=0;g.bot(a,i,.05);assert(a.warning)}
  const resolve=()=>{for(let j=0;j<60&&a.warning;j++)g.bot(a,i,.05);assert(!a.warning)}
  reset()
  g.fight(h,a,.05)
  assert(h.cd>0,a.name+' melee reach')
  start()
  updateWarnings(scene,[a],0)
  assert(scene.children.some(c=>c.visible))
  g.events=[]
  const marks=structuredClone(a.warning.circles)
  h.x+=12
  resolve()
  assert.equal(h.hp,500)
  const impacts=g.events.filter(e=>e.type==='areaImpact')
  assert.equal(impacts.length,1)
  assert.deepEqual(impacts[0].circles,marks)
  const v={scene:new Scene(),effects:[]}
  assert(bossEffect(v,impacts[0],[a]))
  for(const fx of v.effects){
    for(const t of [0,.25,.65,.99]){
      fx.step(t)
      assert(fx.obj.instanceMatrix.array.every(Number.isFinite))
    }
    fx.dispose()
  }
  assert.equal(v.effects.length,1)
  if(a.dragonType)assert.equal(g.events.filter(e=>e.spell==='Dragonfire').length,{baby:1,twin:2,hydra:3}[a.dragonType])
  updateWarnings(scene,[a],1)
  assert(scene.children.every(c=>!c.visible))
  reset()
  start()
  assert.equal(a.warning.name,({nyra:'Crescent fan',titan:'Earthshatter',selene:'Winter crown',kaia:'Solar cross'})[a.boss]||'Tail sweep')
  resolve()
  assert(h.hp<500)
  reset()
  a.hp=1
  h.immortal=true
  start()
  resolve()
  assert.equal(h.hp,500)
  start()
  g.die(a,h)
  assert(!a.warning&&a.dead&&a.hp===0)
  const p=g.loot.at(-1)
  assert(p.items.includes(boneDrop(a)))
  if(a===warden)assert(!p.items.includes('faultMaul'))
  else if(a.boss)assert(p.items.includes(a.boss==='nyra'?'thornHowl':['dragon','selene'].includes(a.boss)?'nightSpire':'faultMaul'))
  console.log(a.name,a.x,a.z,'ok')
  g.bot(a,i,250)
  assert.equal(a.hp,a.maxHp)
  assert(g.loot.includes(p))
}
g.rivals.splice(-6)
g.ensureBosses()
assert.equal(g.rivals.filter(a=>a.boss).length,6)
import {Realm} from './realm.js'
import {makeMonster} from './monsters.js'
for(const [type,count] of [['baby',1],['twin',2],['hydra',3]]){
  const model=makeMonster('wyrm',type)
  model.update({time:1})
  assert.equal(model.root.children[0].children.filter(n=>n.visible&&/head/i.test(n.name)).length,count)
  model.update({dead:.001})
  assert.equal(model.root.visible,false)
}
const r=new Realm(null,g=>g.hero.id==='p1')
const a=r.sim.rivals.find(a=>a.dragonType==='hydra')
const players=['p1','p2','p3'].map(id=>r.join(id,id))
for(const p of players)Object.assign(p.hero,{x:a.x,z:a.z+5,hp:99,maxHp:99})
r.step(.6);r.step(.6)
const snapshot=r.snapshot('p1',0).rivals.find(b=>b.id===a.id)
assert.equal(snapshot.dragonType,'hydra')
assert.equal(snapshot.warning.circles.length,3)
players[2].hero.z+=7
for(let tick=0;tick<4;tick++)r.step(.6)
assert.equal(players[0].hero.hp,99)
assert.equal(players[1].hero.hp,99-22)
assert.equal(players[2].hero.hp,99)
console.log('Fallback heads, immediate death, network warnings, immunity and simultaneous dodge passed')

for(const id of ['p1','p2','p3']){
  const hits=r.snapshot(id,0).events.filter(e=>e.type==='areaImpact'&&e.actorId===a.id)
  assert(hits.some(e=>e.circles.length===3),id+' missed Hydra triple burst')
}
