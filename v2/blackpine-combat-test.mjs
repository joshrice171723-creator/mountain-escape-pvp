import {qualifyDungeon} from './dungeon-test-player.mjs'
import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {soloGame} from './solo-profiles.js'
import {DUNGEONS} from './dungeons.js'
import {nearestGrid} from './navigation.js'
import {tickTechnique} from './dungeon-techniques.js'
import {encounterMitigation,resetEncounter} from './dungeon-ai.js'
import {canUseStair,useDungeonObjective,tickDungeonObjectives} from './dungeon-objectives.js'
globalThis.localStorage={getItem:()=>null,setItem:()=>{}}
const realm=new Realm(),solo=soloGame()
solo.save=()=>true
for(const g of [solo,realm.join('keep-check','Scout')]){
  const gate=DUNGEONS[4].gates[0]
  Object.assign(g.hero,{x:gate.x,z:gate.z})
  qualifyDungeon(g,DUNGEONS[4])
  assert(g.dungeonGate(gate))
  const h=g.hero,r=g.run,logs=[]
  g.log=s=>logs.push(s)
  let a
  function setup(name){
    a=r.monsters.find(b=>b.name===name)
    resetEncounter(a,true)
    Object.assign(a,{hp:a.maxHp,foe:h.id,engaged:4,nextSpecial:0})
    Object.assign(h,nearestGrid(h,a.x+3,a.z),{hp:5000,maxHp:5000,immunity:0,shieldTime:0,stun:0})
    logs.length=0
  }
  function step(n){
    while(n--){
      g.worldTick=++r.tick
      tickTechnique(r,a,g,[g],[a],.6,()=>{})
    }
  }
  const stair=letter=>r.d.gates.find(p=>p.letter===letter&&p.nextFloor>p.floor)
  const open=letter=>canUseStair(g,r,stair(letter))
  assert(!open('A')&&logs.at(-1).includes('wheelwright')&&logs.at(-1).includes('Tarn'))
  assert(!open('B')&&logs.at(-1).includes('cart')&&logs.at(-1).includes('Vey'))
  const rescue=()=>useDungeonObjective(g,r,r.d.gates.find(p=>p.name==='Release captive'))
  rescue()
  assert(r.used.has('Release captive'))
  r.resetEncounters()
  rescue()
  assert(logs.at(-1).includes('escaped'))
  assert(!open('A')&&!logs.at(-1).includes('wheelwright'))
  r.monsters.find(m=>m.name==='M1 Gaoler Tarn').hp=0
  assert(open('A'))
  r.monsters.find(m=>m.name==='M2 Captain Vey').hp=0
  assert(!open('B')&&!logs.at(-1).includes('Vey'))
  r.used.add('Shield cart')
  assert(open('B'))
  r.used.delete('Shield cart')
  setup('Iron wardens')
  step(1)
  assert.equal(a.ability?.type,'guard')
  const shown=()=>{
    realm.syncActors()
    return realm.snapshot(h.id,0).rivals.find(other=>other.id===a.id)
  }
  if(g!==solo)assert.deepEqual(shown().guarding,{yaw:a.guarding.yaw,until:a.guarding.until})
  assert.equal(encounterMitigation(h,a),.25)
  assert.equal(encounterMitigation({x:2*a.x-h.x,z:2*a.z-h.z},a),1)
  step(2)
  if(g!==solo){
    assert(!a.warning&&a.guarding)
    assert.deepEqual(shown().guarding,{yaw:a.guarding.yaw,until:a.guarding.until})
  }
  step(3)
  if(g!==solo)assert.equal(shown().guarding,null)
  assert.equal(encounterMitigation(h,a),1)
  setup('M2 Captain Vey')
  step(5)
  assert(a.ability?.repeat)
  const afterFirst=h.hp
  assert(afterFirst<5000)
  r.used.add('Shield cart')
  step(4)
  assert.equal(h.hp,afterFirst)
  assert(!a.warning&&!a.ability)
  assert(logs.some(x=>x.includes('Rear shot cancelled')))
  setup('M2 Captain Vey')
  step(5)
  assert(h.hp<5000&&!a.ability)
  const brake=r.d.gates.find(p=>p.name==='Cart brake')
  Object.assign(h,{x:brake.x,z:brake.z})
  const use=()=>useDungeonObjective(g,r,brake)
  const advance=()=>{r.tick++;tickDungeonObjectives(r,[g])}
  use()
  advance()
  assert(!r.used.has(brake.name))
  h.x++
  advance()
  assert(!r.used.has(brake.name))
  h.x--
  use()
  advance()
  use()
  advance()
  assert(r.used.has(brake.name))
  r.resetEncounters()
  assert(r.used.has(brake.name))
  for(const mode of ['down','turned','expired','blocked','swapped']){
    setup('Marshal Venn')
    h.yaw=Math.atan2(a.x-h.x,a.z-h.z)+(mode==='turned'?Math.PI:0)
    h.shieldTime=mode==='down'?0:5
    h.shieldSource=h.equipped.shield
    step(1)
    if(mode==='expired')h.shieldTime=0
    if(mode==='swapped')h.shieldSource='different'
    step(4)
    assert.equal(h.hp===5000,mode==='blocked',mode)
    if(mode!=='blocked')assert(logs.some(s=>s.includes(mode==='turned'?'Turn toward':mode==='down'?'Shield down':'expired')),mode+JSON.stringify(logs))
  }
  console.log(g===solo?'Solo':'Realm','PASS: warden front/back, late cart, brake interruption/lock/wipe, five shield cases')
}

