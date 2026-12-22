import assert from 'node:assert/strict'
import {Game,actor} from './game.js'
import {combatOpen,multiAreas,multiAt} from './combat-areas.js'
import {RIFTS} from './geography.js'
import {clearLine} from './navigation.js'
for(const p of multiAreas){
  assert(multiAt(p))
  assert(!multiAt({x:p.x+p.r+.01,z:p.z}))
}
for(const species of [null,'wolf'])for(const multi of [false,true]){
  const g=new Game({server:true,shared:true}),h=g.hero
  const [x,z]=multi?RIFTS[0].slice(0,2).map(v=>v+.5):[26.5,-48.5]
  Object.assign(h,{x,z,level:1,hp:100})
  const a=actor('a','A',x+1,z,100),b=actor('b','B',x-1,z,100)
  g.actors=[h,a,b]
  g.worldTick=1
  for(const p of [a,b]){
    p.species=species
    p.hostile=true
    p.gridFootprint=1
    p.player=!species
    p.home={x:p.x,z}
    assert(clearLine(x,z,p.x,z))
    g.fight(p,h,.05)
  }
  // Adjacent melee strikes resolve this tick. Count real attacks, even on a miss.
  assert.equal([a,b].filter(p=>p.attackTick===g.worldTick).length,multi?2:1)
  assert(combatOpen(h,a))
  assert.equal(combatOpen(h,b),multi)
  assert(combatOpen(h,b,false,Date.now()+6100))
}
for(const species of [null,'wolf']){
  const g=new Game({server:true,shared:true})
  const a=species?actor('wolf','Wolf',171,-51,100):g.hero
  Object.assign(a,{x:171,z:-51,species,home:{x:171,z:-51}})
  g.actors=[a]
  for(let i=0;i<20;i++)g.step(a,{x:172,z:-51},3.6,.05,true)
  assert(a.x<=171.001)
}
console.log('Combat areas, locks and cliff movement passed')
