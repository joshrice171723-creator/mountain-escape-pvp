import {qualifyDungeon} from './dungeon-test-player.mjs'
import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {DUNGEONS} from './dungeons.js'
import {tickDungeonObjectives} from './dungeon-objectives.js'
import {gridSweep} from './navigation.js'
import {shotClear} from './combat-grid.js'

const realm=new Realm()
function enter(index){
  const id='site'+index,g=realm.join(id,id),d=DUNGEONS[index]
  Object.assign(g.hero,{x:d.gates[0].x,z:d.gates[0].z})
  qualifyDungeon(g,d)
  assert(g.dungeonGate(d.gates[0]))
  const r=g.run
  function use(name){
    const gate=d.gates.find(p=>p.site===name||p.name===name)
    Object.assign(g.hero,{x:gate.x,z:gate.z})
    return g.dungeonGate(gate)
  }
  function tick(n=1){
    while(n--){r.tick++;tickDungeonObjectives(r,[g])}
  }
  return {g,h:g.hero,r,use,tick}
}
for(const [i,sequence,item,n=1] of [
  [0,['Resonator','Prism'],'voidRune',24],
  [1,['Near wheel','Far wheel','Chute'],'fireRune',16],
  [2,['West latch','East latch','Resin press'],'hide2'],
  [3,['Fish pool','Bait chest'],'riverMeat']
]){
  const {r,g,use}=enter(i)
  const count=()=>g.bag.filter(x=>x===item).length
  const before=count()
  use(sequence.at(-1))
  assert.equal(count(),before)
  for(const name of sequence){
    for(const a of r.monsters)a.hp=0
    use(name)
  }
  for(const name of sequence)use(name)
  assert.equal(count(),before+n,item)
  if(i===0)assert.equal(r.monsters.length,r.d.spawns.length+4)
}
const {r,h,g,use,tick}=enter(7)
tick()
const blocked=()=>!gridSweep(h,7894.5,-237.5,7895.5,-237.5)
const sight=()=>shotClear({x:7894.5,z:-237.5,gridOverlay:h.gridOverlay},{x:7896.5,z:-237.5})
assert(blocked()&&!sight())
use('Ga');tick(2);assert(blocked())
use('Gb');tick(2);assert(!blocked()&&sight())
use('Tc');tick(2);assert.equal(r.vaultView.next,8119.5)
Object.assign(h,{x:8119.5,z:-333.5});tick();assert.equal(r.vaultView.cart,8118.5)
Object.assign(h,{x:8119.5,z:-330.5});tick(6);assert.equal(r.vaultView.cart,8124.5)
use('Ja');tick();assert(!r.activations.has('Ja'));tick();assert.equal(r.activations.get('Ja'),r.tick)
Object.assign(h,{x:8139.5,z:-217.5,hp:100,maxHp:100});tick()
assert.equal(r.vaultView.warnings[0].remaining,6)
tick(6)
assert.equal(h.hp,90)
assert(!r.vaultView.rubble.includes(h.z))
assert.equal(r.vaultView.rubble.length,5)
tick(12);assert(!r.vaultView.rubble.length)
use('A1');tick();assert(r.vaultView.warnings.length)
use('A2');use('A3');tick();assert(!r.vaultView.warnings.length)
use('Aa');assert(use('Ab'));use('Ac');use('Ac')
assert.equal(g.bag.filter(x=>x==='witnessLeaf').length,1)
use('Ca')
r.cache={count:2,pending:new Set()}
r.spawnAlarm();r.spawnAlarm()
tick();assert.equal(r.challengeEnd,r.tick+24)
use('Cc');tick(2);assert.equal(r.challengeEnd,r.tick+26)
for(const a of r.monsters)if(a.alarmGuard)a.hp=0
tick(2)
assert.equal(g.bag.filter(x=>x==='brassCounterweight').length,1)
console.log('Training awards, optional wave, cover, cart occupancy, channel timing, collapse, Archive and challenge passed.')
