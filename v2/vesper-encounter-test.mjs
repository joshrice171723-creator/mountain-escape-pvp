import {ritual} from './vesper-ritual-check.mjs'
import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {fightBoss} from './bosses.js'
import {combatDistance} from './combat-grid.js'
import {iceAccess} from './ice-access.js'
import {gridSize,monsterScale} from './creature-size.js'
import {gateRemaining} from './prison.js'

const room=new Realm(null,()=>false,{encounters:true,iceMembers:new Set(['a','b'])})
const g=room.join('a','Leader'),peer=room.join('b','Ally'),guest=room.join('c','Guest')
const s=room.prison,v=room.vesper
assert.deepEqual([v.x,v.z,gridSize(v),monsterScale(v)],[-13,-865,5,6.2])
for(const p of [g,peer,guest])Object.assign(p.hero,{x:-12.5,z:-848.5,hp:2000,maxHp:2000})
s.start(guest.hero,s.mages[0])
assert.equal(s.phase,'bound')
ritual(g,v,()=>room.step(.6))
assert(!s.allowed(guest.hero,v))
for(const [index,technique] of ['Dragonfire','Tail sweep','Falling stars','Skyfall slam'].entries()){
  Object.assign(v,{sequence:index,cd:0,hp:v.maxHp,warning:null})
  for(const p of [g,peer,guest]){
    Object.assign(p.hero,{x:-12.5,z:-861.5,hp:2000})
    p.events=[]
  }
  fightBoss(g,v,.6)
  assert.equal(v.warning.name,technique)
  const marks=structuredClone(v.warning.circles)
  assert(marks.some(c=>combatDistance(c,g.hero)<=c.r))
  const net=room.snapshot('b',0,false).rivals.find(a=>a.id===v.id)
  assert.deepEqual(net.warning.circles,marks)
  g.hero.x=-29.5
  g.hero.z=-862.5
  assert(!marks.some(c=>combatDistance(c,g.hero)<=c.r))
  for(let i=0;i<6&&v.warning;i++)fightBoss(g,v,.6)
  assert(!v.warning)
  assert.equal(g.hero.hp,2000)
  assert.equal(guest.hero.hp,2000)
  assert(peer.hero.hp<2000)
  const hits=g.events.filter(e=>e.type==='areaImpact'&&e.vesper)
  assert.equal(hits.length,1)
  assert.deepEqual(hits[0].circles,marks)
  assert.equal(g.events.filter(e=>e.type==='damage'&&e.actorId==='b').length,1)
  const launches=g.events.filter(e=>e.vesper&&e.type==='attack'&&e.flight)
  if(index===0||index===2){
    assert.deepEqual(launches.map(e=>[e.impactX,e.impactZ]),(index===0?marks.slice(-1):marks).map(c=>[c.x,c.z]))
    assert(launches.every(e=>Math.abs(e.flight-(index===0?.6:1.2))<1e-8))
  }
}
// Losing every target must not cancel a locked attack or redirect it at a late arrival.
Object.assign(v,{sequence:0,cd:0})
fightBoss(g,v,.6)
const committed=structuredClone(v.warning.circles)
for(const p of [g,peer])p.hero.z=-838.5
for(let i=0;i<4;i++)s.step(.6)
assert.deepEqual(g.events.filter(e=>e.type==='areaImpact').at(-1).circles,committed)
assert(!v.warning)
Object.assign(g.hero,{x:-12.5,z:-861.5})
g.die(v,g.hero)
assert.equal(s.phase,'open')
assert.equal(g.icefallTime(),60000)
assert.equal(gateRemaining(v,room.worldTick+99),600)
assert.equal(gateRemaining(v,room.worldTick+100),0)
assert(!iceAccess(guest,-13,-896,true))
console.log('Realm ritual, 4 fixed footprints, peer hits, dodge, guest denial, full disengage and gate passed')

