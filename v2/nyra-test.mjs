import assert from 'node:assert/strict'
import {Game} from './game.js'
import {terrainDepth} from './pvp-zones.js'
import {walkable,region} from './navigation.js'
import {fightBoss} from './bosses.js'

const game=new Game({server:true}),h=game.hero
const titan=game.rivals.find(a=>a.boss==='titan')
const oldIds=game.rivals.map(a=>a.id)
game.rivals.splice(-3)
Object.assign(titan,{z:-540,hp:321,warning:{},home:{x:-17,z:-540}})
game.ensureBosses()
game.ensureBosses()
game.actors=[h,...game.rivals]
assert.deepEqual(game.rivals.map(a=>a.id),oldIds)
assert.equal(titan.hp,321)
assert.equal(titan.warning,null)
assert.equal(terrainDepth(titan.z),34)
const n=game.rivals.find(a=>a.boss==='nyra')
assert.equal(n.boss,'nyra')
assert.equal(n.species,'wolf')
for(const a of [n,titan]){
  assert(terrainDepth(a.z)>30)
  for(let u=-5;u<=5;u++)for(let v=-5;v<=5;v++)assert(walkable(a.x+u,a.z+v))
}
Object.assign(h,{x:n.x+8,z:n.z,hp:500,maxHp:500,immortal:false})
const tick=dt=>fightBoss(game,n,dt)
n.cd=0
tick(.01)
assert.equal(n.warning.name,'Moonclaw leap')
const x=h.x
h.z+=5
tick(n.warning.duration-.2)
assert(Math.abs(n.x-(x-4))<.001)
tick(.21)
assert.equal(n.x,x)
assert.equal(h.hp,500)
n.cd=0
tick(.01)
assert.equal(n.warning.name,'Crescent fan')
assert.equal(n.warning.circles.length,5)
h.resistances.slash=200
tick(3)
assert.equal(h.hp,471)
n.hp=1
n.cd=0
h.immortal=true
tick(.01)
tick(3)
assert.equal(h.hp,471)
const loot=game.die(n,h)
assert(loot.items.includes('thornHowl'))
assert.equal(loot.items.filter(id=>id==='arrow').length,20)
game.bot(n,game.rivals.indexOf(n),250)
assert.equal(n.hp,n.maxHp)
assert.equal(n.z,-866)
assert.equal(n.x,-180)
console.log('Nyra migration, clear ground, leap, dodge, slash mitigation, immunity, loot and respawn passed')


for(const [key,zone,first,second,power] of [
  ['selene','frost','Lunar frost','Winter crown',74],
  ['kaia','clay','Sun cleave','Solar cross',54]
]){
  const a=game.rivals.find(r=>r.boss===key)
  assert.equal(region(a.x,a.z),zone)
  assert(terrainDepth(a.z)>30)
  Object.assign(h,{x:a.x,z:a.z+6,immortal:false,hp:500})
  h.resistances.slash=h.resistances.magic=0
  for(const name of [first,second]){
    a.cd=0
    fightBoss(game,a,.01)
    assert.equal(a.warning.name,name)
    const before=h.hp
    fightBoss(game,a,3)
    assert.equal(h.hp,before-power)
  }
}
console.log('Selene and Kaia terrain, warning patterns and overlap damage passed')
