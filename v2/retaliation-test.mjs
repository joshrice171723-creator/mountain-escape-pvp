import assert from 'node:assert/strict'
import {Game} from './game.js'
import {Realm} from './realm.js'
import {forecast,conditions} from './weather.js'
const realm=new Realm(),a=realm.join('p1','First'),b=realm.join('p2','Second')
for(const g of [a,b])Object.assign(g.hero,{x:0,z:-5})
a.fight(a.hero,b.hero,.05)
assert.equal(b.targetId,null)
b.toggleRetaliate()
a.hero.cd=0
a.fight(a.hero,b.hero,.05)
assert.equal(b.targetId,'p1')
b.walk(1,-5)
a.hero.cd=0
a.fight(a.hero,b.hero,.05)
assert.equal(b.targetId,null)
assert(b.goal)
const copy=new Game({server:true})
assert(copy.restoreCharacter(realm.profile('p2')))
assert.equal(copy.hero.autoRetaliate,true)
b.target(null)
const npc=realm.sim.rivals[0]
Object.assign(npc,{x:1,z:-5})
b.fight(npc,b.hero,.05)
assert.equal(b.targetId,npc.id)
assert(!Array.from({length:36},(_,i)=>forecast(i*90000)).includes('Fog'))
assert.equal(conditions('Rain',{z:-9,style:'ranged'}).accuracy,.9)
console.log('Auto-retaliate, player and fighter attacks, movement priority, persistence and clear weather passed')
