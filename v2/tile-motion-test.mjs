import assert from 'node:assert/strict'
import {Game} from './game.js'
import {claimTile} from './tile-motion.js'
import {gridCenter} from './navigation.js'
import {combatDistance} from './combat-grid.js'
import {greedyStep} from './monster-pursuit.js'

const game=new Game({server:true,shared:true})
const hero=game.hero
Object.assign(hero,{x:.5,z:2.5})
game.dx=1
game.update(.55)
assert.equal(hero.x,.5)
game.update(.05)
assert.equal(hero.x,1.5)
game.dx=game.dz=0
game.update(.6)
assert.equal(hero.moving,false)
game.walk(7.4,2.1)
for(let i=0;i<8;i++)game.update(.6)
assert.deepEqual([hero.x,hero.z,game.goal],[7.5,2.5,null])
game.dx=-1
game.dz=1
game.update(.6)
assert.deepEqual([hero.x,hero.z],[6.5,3.5])
game.dz=0
game.running=true
game.update(.6)
assert.deepEqual(hero.tileTrail,[{x:5.5,z:3.5}])
assert.equal(hero.tileBlocked,true)
Object.assign(hero,{x:.5,z:2.5})
game.dx=1
game.update(.6)
assert.deepEqual(hero.tileTrail,[{x:1.5,z:2.5},{x:2.5,z:2.5}])
game.dx=0
game.update(.6)
assert.deepEqual([hero.x,hero.z,hero.moving,hero.running],[2.5,2.5,false,false])

const a={id:'a',species:'spider',hp:5,x:.5,z:.5},b={id:'b',species:'spider',hp:5,x:2.5,z:.5}
const arena={actors:[a,b],routeTime:1}
const target={x:1.5,z:.5}
assert.ok(claimTile(arena,a,target,false))
a.gridMotion={fromX:a.x,fromZ:a.z,...target,progress:.2}
assert.equal(claimTile(arena,b,target,false),false)
assert.ok(claimTile(arena,b,target,true))
delete a.gridMotion
arena.routeTime+=.05
assert.equal(claimTile(arena,a,target,false),false)
assert.ok(claimTile(arena,b,target,false))
const troll={id:'t',hp:5,species:'troll',x:-3,z:0}
assert.deepEqual(gridCenter(troll,-3.1,.1),{x:-3,z:0})
assert.equal(claimTile(arena,troll,{x:0,z:0},false),false)
const giant={id:'g',species:'giant',hp:10,x:-46.5,z:2.5}
const player={id:'p',hp:10,x:-48.5,z:2.5}
const field={actors:[giant,player],worldTick:0}
for(const x of [-47.5,-46.5]){
  assert.ok(claimTile(field,player,{x,z:player.z},false))
  player.x=x
  field.worldTick++
}
for(const expected of [0,1]){
  assert.equal(combatDistance(giant,player),0)
  const next=greedyStep(giant,player)
  assert.ok(next)
  assert.ok(claimTile(field,giant,next,false))
  Object.assign(giant,next)
  assert.equal(combatDistance(giant,player),expected)
  field.worldTick++
}
console.log('Tile movement, diagonal, run, stop, queue priority, cancellation, floor, footprint and walk-under checks passed.')
