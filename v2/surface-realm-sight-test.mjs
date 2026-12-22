import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {combatDistance,shotClear} from './combat-grid.js'
import {monsterDetect} from './monster-ranges.js'

const shadow={x:-135.5,z:-45.5},open={x:-143.5,z:-39.5},town={x:0,z:2.5}
for(const [name,near,far,expected] of [
  ['hidden neighbour',shadow,open,'runner'],
  ['both hidden',shadow,shadow,null],
  ['control',town,open,'runner'],
  ['retain target',{x:-140.5,z:-46.5},open,'runner']
]){
  const realm=new Realm(null,()=>false,{encounters:true})
  const first=realm.join('first','First'),runner=realm.join('runner','Runner')
  const wolf=realm.sim.rivals.find(a=>a.id==='r103')
  assert.equal(wolf.name,'Ironpine wolf')
  Object.assign(first.hero,near)
  Object.assign(runner.hero,far)
  assert.equal(shotClear(wolf,runner.hero),far===open)
  if(near!==town){
    assert(first.canFight(wolf))
    assert.equal(shotClear(wolf,first.hero),near!==shadow)
    assert(combatDistance(wolf,first.hero)<=combatDistance(wolf,runner.hero))
  }
  assert(combatDistance(wolf,runner.hero)<=monsterDetect(wolf))
  if(name==='retain target')wolf.foe=runner.hero.id
  realm.step(.6)
  assert.equal(wolf.foe,expected,name)
  console.log(name,'passed')
}

import {exposedRunStep} from './game.js'
{
  const realm=new Realm(null,()=>false,{encounters:true})
  const runner=realm.join('runner','Runner')
  const wolf=realm.sim.rivals.find(a=>a.id==='r103')
  Object.assign(runner.hero,{x:-143.5,z:-53.5})
  Object.assign(runner,{running:true,energy:100,dx:-1,dz:1})
  const hp=runner.hero.hp
  realm.step(.6)
  const h=runner.hero
  assert.deepEqual(h.tileTrail,[{x:-144.5,z:-52.5},{x:-145.5,z:-51.5}])
  assert.equal(wolf.foe,h.id)
  assert.equal(h.hp,hp)
  assert(!exposedRunStep(wolf,h,runner.worldTick+1))
  assert(!exposedRunStep(wolf,{...h,x:h.x+3},runner.worldTick))
  console.log('two-step detection, stale and displaced trails passed')
}
