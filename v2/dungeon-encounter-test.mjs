import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {DUNGEONS,dungeonFloor} from './dungeons.js'
import {gridSweep,nearestGrid} from './navigation.js'
import {combatDistance,shotClear} from './combat-grid.js'
import {tickEncounters,resetEncounter} from './dungeon-ai.js'
import {tickTechnique} from './dungeon-techniques.js'
import {initAwards} from './underground-awards.js'

const realm=new Realm(),g=realm.join('encounter-test','Scout'),h=g.hero
const patterns=new Set(),named=[]
let total=0,wardens=0
for(const d of DUNGEONS){
  const r=realm.dungeons.createRun(d,null,new Set([h.id]),'probe'+d.index+'-')
  initAwards(r,g,realm)
  g.run=r
  g.loot=r.loot
  realm.syncActors()
  if(d.index===7){r.spawnAlarm();r.spawnAlarm()}
  const keys=new Set()
  for(const [i,a] of r.monsters.entries()){
    total++
    keys.add(a.encounterId+'/'+a.slot)
    assert.equal(dungeonFloor(a.x,a.z),a.floor)
    assert(gridSweep(a,a.x,a.z,a.x,a.z))
    assert(!r.monsters.slice(0,i).some(b=>combatDistance(a,b)<1),a.name+' overlap')
  }
  assert.equal(keys.size,r.monsters.length)
  for(const a of r.monsters.slice()){
    if(!a.card.clock)continue
    const position=nearestGrid(h,a.x+2,a.z)
    Object.assign(h,position,{hp:1000,maxHp:1000,root:0})
    if(!shotClear(a,h))continue
    a.foe=h.id
    a.hp=Math.ceil(a.maxHp*.48)
    a.engaged=4
    a.nextSpecial=0
    r.tick=50
    tickTechnique(r,a,g,[g],[a],.6,()=>{})
    // Iron wardens retain Pack links and loot while guarding the Blackpine stairs.
    const warden=d.name==='Blackpine Keep'&&a.name==='Iron wardens'
    if(warden){
      assert.equal(a.kind,'Pack')
      assert.equal(a.ability?.type,'guard')
      assert.equal(a.warning?.kind,'guard')
      assert(a.guarding?.until>r.tick,'Blackpine guard window')
      wardens++
    }
    if(!warden&&!['Guardian','Mini-boss','Boss','Elite','Hybrid'].includes(a.kind)&&a.style!=='hybrid'){
      assert(!a.warning&&!a.ability,a.name+' basic attacks only')
      resetEncounter(a,true)
      continue
    }
    assert(a.warning?.circles.length,a.name+' warning')
    const start=h.hp
    for(let t=1;t<=a.card.clock[0]+4;t++){
      g.worldTick=r.tick=50+t
      tickTechnique(r,a,g,[g],[a],.6,()=>{})
      if(t<a.card.clock[0])assert.equal(h.hp,start,a.name+' early damage')
    }
    if(a.kind==='Boss'||a.kind==='Mini-boss')named.push(a.name)
    patterns.add(a.card.type)
    resetEncounter(a,true)
  }
  const boss=r.monsters.find(a=>a.kind==='Boss')
  if(boss){
    assert(boss.arena?.length===2)
    Object.assign(h,nearestGrid(h,boss.x+5,boss.z),{hp:1000,root:0,immunity:0})
    Object.assign(boss,{hp:Math.ceil(boss.maxHp*.2),foe:h.id,engaged:4,nextSpecial:Infinity})
    let wipes=0
    const peer=Object.create(g)
    peer.die=()=>wipes++
    const phaseStep=t=>{
      r.tick=t
      tickTechnique(r,boss,peer,[peer],[boss],.6,()=>{})
    }
    phaseStep(100)
    if(d.index===5){
      phaseStep(106)
      assert(h.root>0,'Unbroken solo echo should freeze')
    }
    if(d.index===6){
      r.activations.set('West bell',110)
      phaseStep(124)
      assert.equal(boss.phase.losses,0,'Correct bell')
      phaseStep(148)
      assert.equal(boss.phase.broken.size,1,'Missed bell loses a pillar')
    }
    if(d.index===8){
      assert.equal(r.monsters.filter(a=>a.temporary&&a.hp>0).length,2)
      for(const t of [120,140,160,180])phaseStep(t)
      assert.equal(boss.phase.losses,4)
      assert.equal(wipes,1)
      h.hp=1000
      assert.equal(r.monsters.filter(a=>a.temporary).length,2,'One wave')
    }
    r.resetEncounters()
    assert(!boss.phase&&!r.monsters.some(a=>a.temporary&&a.hp>0))
  }
  if(d.index===7){
    const pair=r.monsters.filter(a=>a.kind==='Alarm')
    Object.assign(h,nearestGrid(h,pair[0].x-4,pair[0].z))
    pair[0].foe=h.id
    tickEncounters(r,new Map([[1,[g]]]),.6)
    assert(pair.every(a=>a.foe===h.id),'Hard-linked alarm guards')
    const chest=r.monsters.filter(a=>a.form==='coinMimic')
    Object.assign(h,nearestGrid(h,chest[0].x-10,chest[0].z))
    chest[0].foe=h.id
    tickEncounters(r,new Map([[1,[g]]]),.6)
    assert(!chest[1].foe,'Independent chest')
  }
  g.run=null
  realm.dungeons.runs.delete(r)
}
assert(wardens>0,'No Blackpine warden tested')
assert.equal(total,780)
assert.deepEqual(patterns,new Set(['strip','double','dash','fan','pool','guard','pulse','bolt','mend']))
assert.equal(named.length,19)
console.log(total,'unique legal homes,',patterns.size,'timed patterns,',named.length,'named bosses, independent mimics and linked guards passed.')
