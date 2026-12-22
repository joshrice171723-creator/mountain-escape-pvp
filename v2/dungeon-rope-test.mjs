import {qualifyDungeon} from './dungeon-test-player.mjs'
import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {soloGame} from './solo-profiles.js'
import {DUNGEONS} from './dungeons.js'
import {nearestGrid} from './navigation.js'
import {STEP} from './gameplay-clock.js'

// Use real queued gate actions and both clocks. Isolate the Juror's bell
// phase from adds and breath damage. The first call is always West.
globalThis.localStorage={getItem:()=>null,setItem(){}}
for(const mode of ['Solo','Realm']){
  const realm=mode==='Realm'?new Realm(null,()=>false,{encounters:true}):null
  const g=realm?realm.join('probe','Scout'):soloGame()
  const d=DUNGEONS[6],entry=d.gates[0],rope=d.gates.find(p=>p.rope===1),h=g.hero
  const advance=()=>realm?realm.step(STEP):g.update(STEP)
  Object.assign(h,nearestGrid(h,entry.x,entry.z))
  qualifyDungeon(g,d)
  assert(g.enterGate(entry.id))
  advance()
  const r=g.run
  assert.equal(r?.d,d)
  const boss=r.monsters.find(p=>p.name==='The Last Juror')
  for(const m of r.monsters)if(m!==boss)m.hp=0
  Object.assign(boss,{hp:Math.floor(boss.maxHp*.35),foe:h.id,engaged:4,nextSpecial:Infinity})
  Object.assign(h,nearestGrid(h,rope.x,rope.z),{hp:5000,maxHp:5000})
  const tick=()=>{
    const before=r.tick
    advance()
    assert.equal(r.tick,before+1,mode+' must advance even on an objective click')
  }
  const until=time=>{while(r.tick<time)tick()}
  const pull=()=>{assert(g.enterGate(rope.id));tick()}
  const job=()=>r.channels?.get(h.id)
  tick()
  const phase=boss.phase,west=phase.due
  assert.equal(west-r.tick,24)
  until(west-5)
  pull()
  assert(!job(),'Too late for a six-tick pull')
  until(west+2)
  assert.equal(phase.losses,1)
  assert(!r.activations.has('West bell'),'A stale ring must not spoil East')
  const east=phase.due
  until(east-6)
  pull()
  assert.equal(job()?.due,east)
  pull()
  assert.equal(job()?.due,east,'Repeating a click must not restart the hold')
  until(east-1)
  assert(!r.activations.has('East bell'))
  tick()
  assert.equal(r.activations.get('East bell'),east)
  assert.equal(phase.losses,1,'A correct answer must protect the next pillar')
  assert.equal(phase.broken.size,1)
  pull()
  assert(job())
  g.move(-1,0)
  tick()
  g.move(0,0)
  assert(!job(),'Walking interrupts the hold')
  until(east+6)
  assert(!r.activations.has('West bell'))
  console.log(mode,'Dusk Court · late rejection, final-tick answer, repeat click and movement passed.')
}
