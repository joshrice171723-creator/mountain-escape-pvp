import assert from 'node:assert/strict'
import {Game} from './game.js'
import {fightBoss} from './bosses.js'
import {extent} from './combat-grid.js'
const g=new Game({server:true}), h=g.hero
for(const a of g.rivals.filter(a=>a.boss||a.dragonType)){
  const limit=a.boss==='dragon'||a.dragonType?15:10
  Object.assign(a,{foe:h.id,warning:null,cd:0})
  Object.assign(h,{x:a.x,z:a.z+extent(a)+limit+1,upper:a.upper})
  fightBoss(g,a,.6)
  assert(!a.warning,a.name+' out of range')
  h.z-=1
  a.foe=h.id
  fightBoss(g,a,.6)
  assert(a.warning,a.name+' at boundary')
}
for(const form of ['binder','iceMage']){
  const m=g.rivals[0]
  Object.assign(m,{x:.5,z:-48.5,style:'magic',wardIndex:0,form,species:'wolf',gridFootprint:1,
    hp:80,level:1,equipped:{},cd:0,spell:'spark',dormant:false})
  Object.assign(h,{x:11.5,z:-48.5,level:1,hp:50,upper:false})
  g.fight(m,h,.6)
  assert.equal(m.cd,0)
  h.x=10.5
  g.fight(m,h,.6)
  assert(m.cd>0,form)
}
console.log('Boss and ward cast boundaries passed')
