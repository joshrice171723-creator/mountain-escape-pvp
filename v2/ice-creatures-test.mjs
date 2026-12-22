import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {makeMonster} from './monsters.js'
import {bandCap} from './depth-levels.js'

const realm=new Realm(null,()=>false,{encounters:true})
const g=realm.join('ice','Ice')
const camps=g.rivals.filter(a=>a.density)
const dragons=camps.filter(a=>a.form==='iceDragon'&&a.home.z>=-1120)
assert.equal(dragons.length,20)
for(const zone of ['17','18','19','20']){
  const local=camps.filter(a=>a.districtId===zone)
  for(const name of ['Ice Giant','Ice Mage','Ice Dragon'])assert(local.some(a=>a.name===name),zone+' '+name)
  assert.equal(local.filter(a=>a.name==='Ice Dragon Captain').length,1)
}
for(const d of dragons){
  assert(d.home.z<=-896&&!d.dragonType&&d.species==='wyrm'&&d.spell==='frost')
  const cap=bandCap(d.home.z)
  assert(d.eliteTier?d.level>cap&&d.level<=2*cap:d.level>cap-10&&d.level<=cap)
}
const d=dragons.find(a=>!a.eliteTier)
const model=makeMonster(d.species,d.dragonType,d.form,d.biome)
model.update({attack:.5})
assert(model.root.getObjectByName('wing1')&&model.root.getObjectByName('wing-1'))
Object.assign(g.hero,{x:d.x+1,z:d.z,hp:500,maxHp:500})
g.fight(d,g.hero,.05)
assert(g.events.some(e=>e.type==='attack'&&e.actorId===d.id&&e.spell==='Frostbind'))
const state=JSON.parse(JSON.stringify(realm.world()))
const old=state.rivals.find(a=>a.id===d.id)
Object.assign(old,{form:'boar',species:'golem',name:'Old',hp:0,wait:9,dead:1})
const loaded=new Realm(state,()=>false,{encounters:true}).sim.rivals.find(a=>a.id===d.id)
assert.deepEqual([loaded.name,loaded.hp,loaded.wait],['Ice Dragon',0,9])
console.log('Four ice nests, 20 dragons, wing animation, Frostbind and save upgrade passed')
for(const beast of [d,dragons.find(a=>a.eliteTier)]){
  const coins=beast.gold,before=g.gold
  g.die(beast,g.hero)
  const pile=g.loot.at(-1)
  assert(pile.items.includes('bones')&&pile.items.some(x=>x==='rune'||x==='voidRune'))
  assert.equal(g.gold-before+pile.gold,coins+3+3*beast.rank)
  assert.equal(beast.wait,beast.eliteTier?60:30)
  g.bot(beast,g.rivals.indexOf(beast),65)
  assert.equal(beast.hp,beast.maxHp)
  assert.equal(beast.species,'wyrm')
  assert.equal(beast.style,'magic')
}
console.log('Ice dragon loot and respawns passed')


