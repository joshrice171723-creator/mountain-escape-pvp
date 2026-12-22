import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {Game} from './game.js'
import {xpForLevel,killXP,earnedPoints} from './progression.js'
for(const skull of [0,120])for(const type of ['player','fighter','monster']){
  const r=new Realm(),v=r.join('p1','Victim'),k=r.join('p2','Winner')
  const enemy=type==='player'?k.hero:r.sim.rivals.find(a=>!!a.species===(type==='monster'))
  for(const stat of ['attack','strength','hitpoints','defence'])v.gainSkill(stat,xpForLevel(21)*12)
  v.xp=5000
  v.points=earnedPoints(v.xp)
  while(v.points>1)v.train(v.points%2?'attack':'strength')
  const trained={...v.skillXP},base=v.hero.level
  const reward=killXP(v.hero.maxHp),expected=Math.max(0,v.xp-reward*(skull?20:5))
  v.hero.skull=skull
  v.die(v.hero,enemy)
  assert.equal(v.xp,expected)
  assert.equal(v.hero.hp,0)
  assert.equal(v.hero.level,base)
  assert.deepEqual(v.skillXP,trained)
  assert.equal(v.points+v.allocations.length,earnedPoints(expected))
  assert(v.events.some(e=>e.type==='death'&&e.penalty.includes('PvP XP')))
  if(type==='player')assert.equal(k.xp,reward)
  v.die(v.hero,enemy)
  assert.equal(v.xp,expected)
  v.respawn()
  const restored=new Game({server:true})
  assert(restored.restoreCharacter(r.profile('p1')))
  assert.equal(restored.xp,expected)
  assert.deepEqual(restored.allocations,v.allocations)
}
const r=new Realm(),g=r.join('p1','V'),k=r.join('p2','K')
g.xp=18;g.hero.maxHp=1;g.points=earnedPoints(g.xp);g.train('magic');g.train('attack');g.train('strength');g.hero.maxHp=1
g.die(g.hero,k.hero)
assert.equal(g.xp,13)
assert.equal(g.levels.strength,1)
assert.equal(g.levels.attack,2)
g.respawn();g.hero.skull=120;g.die(g.hero,k.hero)
assert.equal(g.xp,0)
assert.equal(g.levels.attack,1)
assert.equal(g.points,0)
assert.deepEqual(g.allocations,['magic'])
console.log('5x/20x PvP loss, player/rival/monster deaths, point rollback, XP floor and reload passed')
