import assert from 'node:assert/strict'
import {monsterDetect} from './monster-ranges.js'
import {extent} from './combat-grid.js'
import {Realm} from './realm.js'
import {clearLine,walkable} from './navigation.js'
import {requiredLevel} from './district-high-gates.js'
import {districtPursuitLimit,districtReturnLimit} from './district-patrol.js'

const realm=new Realm(null,()=>false,{encounters:true})
const game=realm.join('p1','Runner'),hero=game.hero
const guards=game.rivals.filter(a=>a.districtRole==='reinforcement')
assert(guards.length>0)
for(const a of guards){
  assert.equal(districtPursuitLimit(a),20)
  assert.equal(districtReturnLimit(a),20)
}
const a=guards.find(m=>m.summitName==='Cloudstep')
assert(a?.hostile&&a.species)
const index=game.rivals.indexOf(a)
const away=()=>Math.hypot(a.x-a.home.x,a.z-a.home.z)
function tick(n=1){
  for(let k=0;k<n;k++){
    game.bot(a,index,.05)
    assert(away()<=20+1e-8,'left home territory')
    assert(clearLine(a.x,a.z,a.home.x,a.home.z),'lost clear path home')
  }
}
// Isolate a single live guard on known walkable parts of the real mesh.
// No timers, combat rolls or other players are needed for these boundary checks.
function place(x,z){
  assert(walkable(x,z))
  Object.assign(a,{home:{x,z},x,z,foe:null,pursuing:false,returning:false,aggro:{},
    dest:null,route:null,attack:0,retreat:0,cd:100,root:0,hp:a.maxHp})
}
function runner(x,z=-886){
  assert(walkable(x,z))
  Object.assign(hero,{x,z,upper:false,towerY:undefined,shortcutY:undefined})
}
place(193,-886)
tick()
const edge=a.x+extent(a)+monsterDetect(a)
runner(edge+1,a.z)
tick()
assert.equal(a.foe,null,'detected past the creature radius')
runner(edge,a.z)
tick()
assert.equal(a.foe,hero.id,'missed the edge of the creature detection field')
runner(213)
tick(20)
assert.equal(a.foe,hero.id,'dropped a runner still inside 20 u')
assert(away()>1)
const farthest=away()
a.aggro[hero.id]=15
runner(213.1)
tick()
assert.equal(a.foe,null)
assert.deepEqual(a.aggro,{})
assert(a.returning&&!a.pursuing&&away()<farthest)
assert.equal(a.route?.x,a.home.x,'stale pursuit route')
runner(198)
while(a.returning&&away()>.001){
  const before=away()
  tick()
  assert.equal(a.foe,null,'reacquired before reaching home')
  assert(away()<before,'return stalled')
}
assert(away()<.001)
tick(2)
assert.equal(a.foe,hero.id,'failed to resume detection at home')
tick(4)
a.foe=null // Realm.leave clears the disconnected player's ID.
tick()
assert(a.returning&&!a.pursuing)

// A physically clear ascent still needs the guard's own summit access.
place(156,-886)
runner(158)
assert(clearLine(a.x,a.z,hero.x,hero.z))
assert(requiredLevel(hero.x,hero.z)>requiredLevel(a.x,a.z))
tick()
assert.equal(a.foe,null,'pursued through an Agility gate')
// The solid Column ruin still blocks sight across its narrow axis.
const [x,z,u,v]=[97,-257,97,-249]
place(x,z);runner(u,v)
assert(Math.hypot(u-x,v-z)<13&&!clearLine(x,z,u,v))
tick()
assert.equal(a.foe,null,'detected through a closed obstacle')
place(193,-886)
for(const layer of [{upper:true},{towerY:110},{shortcutY:112}]){
  runner(197)
  Object.assign(hero,layer)
  tick()
  assert.equal(a.foe,null,'pursued another travel layer')
}
console.log('Mountain leash passed', {guards:guards.length,detection:monsterDetect(a),territory:20})
