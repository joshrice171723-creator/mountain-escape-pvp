import assert from 'node:assert/strict'
import {Game} from './game.js'
import {isInsideInn} from './shop-sites.js'
const g=new Game({server:true}),now=86400000*10
g.target('innkeeper')
for(let i=0;i<800&&g.goal;i++)g.tick(.05,false)
assert(isInsideInn(g.hero.x,g.hero.z))
assert(g.events.some(e=>e.type==='innOpen'))
g.enterAfterRest({innAt:now-43200000},now)
assert.equal(g.rested,.5)
g.enterAfterRest({innAt:now-3*86400000},now)
assert.equal(g.rested,2)
assert.equal(g.gainSkill('attack',12),1.5)
const saved=g.character(),other=new Game({server:true})
assert(other.restoreCharacter(saved))
assert.equal(other.rested,g.rested)
assert(g.rested<2)
other.hero.z=23
other.enterAfterRest({innAt:now-86400000},now)
assert.equal(other.rested,g.rested)
console.log('Inn path, half day, cap, training, persistence and outside checks passed')

