import assert from 'node:assert/strict'
import {Game} from './game.js'
import {MAX_XP,earnedPoints,pvpBuildLevel,pvpDeath,xpForLevel} from './progression.js'

const g=new Game({server:true})
assert.equal(g.points,1)
g.train('attack')
g.gainSkill('attack',12*MAX_XP)
assert.equal(g.skillLabel('attack'),'100/99')
g.xp=MAX_XP
g.points=earnedPoints(g.xp)-1
for(let i=0;i<100;i++)g.train('attack')
assert.equal(pvpBuildLevel(g,'attack'),198)
assert.equal(g.skillLabel('attack'),'198/99')
assert.equal(g.points,0)
assert.equal(g.trainedLevel('attack'),99)
const saved=structuredClone(g.character())
assert.deepEqual(g.readCharacter(saved).levels,g.levels)
for(const change of [{allocations:[]},{xp:0},{skillXP:{}},{levels:{...g.levels,magic:104}}]){
  assert.equal(g.readCharacter({...saved,...change}),null)
}
const result=pvpDeath(g,50,false,g.skillXP)
assert.equal(result.removed.attack,1)
assert.equal(g.skillLabel('attack'),'197/99')
assert.equal(g.points+g.allocations.length,earnedPoints(g.xp))
assert.deepEqual(g.readCharacter(g.character()).levels,g.levels)
g.train('attack')
assert.equal(g.skillLabel('attack'),'197/99')
g.points+=earnedPoints(MAX_XP)-earnedPoints(g.xp)
g.xp=MAX_XP
g.train('attack')
assert.equal(g.skillLabel('attack'),'198/99')
const v=new Game({server:true})
v.xp=xpForLevel(4)
v.points=4
for(const k of ['attack','magic','attack'])v.train(k)
for(const n of [4,3,2]){
  v.xp=xpForLevel(n)
  pvpDeath(v,1,false,v.skillXP)
  assert.deepEqual(v.allocations,['attack','magic','attack'].slice(0,n-2))
  assert.equal(v.points,1)
}
assert.equal(v.levels.attack,1)
assert.equal(v.levels.magic,1)
console.log('198/99, rank loss, training and save checks passed')
