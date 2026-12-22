import assert from 'node:assert/strict'
import {Game,actor} from './game.js'
import {protectedWinner,combatOpen} from './combat-areas.js'
const real=Date.now
let now=10000
Date.now=()=>now
try{
 for(const x of [5,26]){
  const z=x===5?-81:-49
  const g=new Game({server:true,shared:true}),h=g.hero
  Object.assign(h,{x,z,level:1,hp:100})
  const enemy=actor('enemy','Enemy',x+.5,z,100)
  const victim=actor('victim','Victim',x-.5,z,100)
  g.actors=[h,enemy,victim]
  g.die(victim,h)
  assert(protectedWinner(h))
  for(const species of [null,'wolf']){
    enemy.species=species
    g.fight(enemy,h,.05)
    assert.equal(g.pendingStrikes.length,0)
  }
  assert(!combatOpen(enemy,h,false,now+2999))
  assert(combatOpen(enemy,h,false,now+3000))
  g.fight(h,enemy,.05)
  assert.equal(g.pendingStrikes.length,1)
  assert(!protectedWinner(h))
  g.fight(enemy,h,.05)
  assert.equal(g.pendingStrikes.length,2)
 }
}finally{Date.now=real}
console.log('Winner immunity, expiry, outgoing attack and retaliation passed')
