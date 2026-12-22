import {qualifyDungeon} from './dungeon-test-player.mjs'
import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {soloGame} from './solo-profiles.js'
import {DUNGEONS} from './dungeons.js'
globalThis.localStorage={getItem:()=>null,setItem:()=>{}}
const realm=new Realm(),client=realm.join('blackpine-check','Scout'),solo=soloGame()
solo.save=()=>true
const keep=DUNGEONS[4],gate=keep.gates[0]
const stats=r=>r.monsters.map(a=>[a.name,a.level,a.hp,a.maxHp,a.gearPower,a.defence,a.link,a.kind,a.gold])
for(const g of [solo,client]){
  Object.assign(g.hero,{x:gate.x,z:gate.z})
  qualifyDungeon(g,keep)
  assert(g.dungeonGate(gate))
  Object.assign(g.hero,{x:gate.toX,z:gate.toZ})
}
realm.syncActors()
assert.deepEqual(stats(client.run),stats(solo.run))
const packs=client.run.monsters.filter(a=>a.kind==='Pack')
assert.equal(packs.length,100)
const original={'Pine sentries':75,'Cell rats':81,'Bolt crews':90,'Iron wardens':99}
const yard=packs.filter(a=>a.encounterId==='M12R-1-G1')
assert.deepEqual(yard.map(a=>a.link.split(':')[1]),['0','0','1','1','2','2','lead'])
assert(yard[6].card.motion)
for(const a of packs){
  assert.equal(a.maxHp,original[a.name]*3,a.name+' must be elite')
  assert.equal(a.gearPower,Math.ceil(a.level/5)+8)
  assert.equal(a.gold,a.level)
  assert.equal(a.hp,a.maxHp)
}
const commanders=client.run.monsters.filter(a=>a.kind!=='Pack')
assert.deepEqual(commanders.map(a=>a.maxHp),[888,1056,1320])
assert.deepEqual(commanders.map(a=>a.card.clock[3]),[28,28,38].map(v=>v*1.4))
for(const size of [2,4,5]){
  const r=realm.dungeons.createRun(keep,null,new Set(Array.from({length:size},(_,i)=>'test'+i)),'p'+size)
  assert.deepEqual(stats(r),stats(client.run))
}
for(const d of DUNGEONS.filter(d=>d!==keep)){
  const r=realm.dungeons.createRun(d,null,new Set(['test']),'other'+d.index)
  for(const a of r.monsters.filter(a=>a.kind==='Pack')){
    const front=a.style==='melee'&&!a.card.motion
    const base=a.level*3+12
    assert.equal(a.maxHp,front?45+5*a.level:Math.ceil(base*1.5),d.name)
    assert.equal(a.gearPower,Math.max(front?14:0,Math.ceil(a.level/5)),d.name)
    assert.equal(a.gold,a.level)
  }
}
console.log('PASS: Solo/Realm, 100 elites, three pairs + patrol, 2/4/5 roster parity, boss baselines, other standard dungeons')

