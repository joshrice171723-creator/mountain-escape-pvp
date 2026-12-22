import assert from 'node:assert/strict'
import {trainingDeltas} from './training-cues.js'
import {MAX_XP,xpForLevel} from './progression.js'
import {Game} from './game.js'
import {Realm} from './realm.js'
import {miningCommand,tickMining} from './mining.js'
globalThis.localStorage={getItem:()=>null,setItem(){},removeItem(){}}
const realm=new Realm()
for(const g of [new Game(),realm.join('p1','Runner')]){
  const capture=trainingDeltas(),network=g.server||g.shared
  const state=()=>network?{...realm.snapshot('p1'),online:true,connected:true}:g
  const gain=()=>capture(state())
  assert(!gain())
  Object.assign(g.hero,{x:-8.5,z:-1.5})
  assert(miningCommand(g,'mine','west'))
  tickMining(g,4,()=>.99);assert(!gain())
  tickMining(g,4,()=>0)
  const ore=gain()
  assert.equal(ore[0].key,'mine')
  assert.equal(ore[0].level,2)
  assert.equal(ore[0].xp,10)
  assert.equal(ore[0].remaining,xpForLevel(3)-10)
  assert(!gain())
  g.skillXP.attack+=16;g.skillXP.strength+=16;g.skillXP.defence+=16;g.skillXP.hitpoints+=16
  const damage=gain()
  assert.equal(damage.length,4)
  assert(damage.every(d=>d.xp===4/3))
  g.levels.attack+=2;assert(!gain())
  g.agilityXP=40;const legs=gain()
  assert.equal(legs[0].remaining,40)
  g.smithXP=MAX_XP
  assert.equal(gain()[0].fill,1)
  g.smithXP=0;assert(!gain())
  capture({online:true,connected:false})
  g.skillXP.attack=260
  assert(!gain())
  console.log(network?'Realm':'Solo','Skill feedback passed, misses and reconnect silent')
}
