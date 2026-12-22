import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {soloGame} from './solo-profiles.js'
import {ITEMS,SPELLS} from './game.js'
import {dungeonTraining} from './dungeon-test-player.mjs'
import {DUNGEONS} from './dungeons.js'
import {MINE_GATES} from './mines.js'
import {mineZones} from './mine-cards.js'
import {bandCap} from './depth-levels.js'
import {nearestGrid,gridSweep,clearLine} from './navigation.js'
import {combatStats} from './combat.js'
import {sourceTable,signatureId,gearRolls} from './underground-gear.js'
import {undergroundGuide} from './underground-guide.js'
import {initAwards,awardWorld,undergroundKill} from './underground-awards.js'
import {captainAt} from './dungeon-tiers.js'
import {rescaleHealth} from './progression.js'

globalThis.localStorage={getItem:()=>null,setItem(){}}
const realm=new Realm(null,()=>false,{encounters:true})
const games=[['Solo',soloGame()],['Realm',realm.join('depthcheck','Oak')]]
const guide=undergroundGuide()
const sorted=DUNGEONS.slice().sort((a,b)=>b.gates[0].z-a.gates[0].z)
assert.deepEqual(sorted.map(d=>d.minCombat),[20,30,38,45,52,60,68,75,85])
assert.deepEqual(sorted.map(d=>d.index),[4,1,2,6,3,7,0,5,8])
const bossLevels=[54,57,64,76,82,94,106,150,180],weaponGrades=[30,40,40,50,60,70,80,90,99]
const areas=['Briar workings','Wheelshaft','Deep Ledger','Nightfall depths']
const mouths=MINE_GATES.filter(g=>g.id.startsWith('mine-in')).sort((a,b)=>b.z-a.z)
assert.deepEqual(mouths.map(g=>areas.indexOf(g.name.replace(/ - [A-G]$/,''))),[0,0,1,1,2,2,3])
assert(mouths.every(g=>g.recommended&&!g.minCombat))
function checkGate(g,gate,exit){
  const a=nearestGrid(g.hero,gate.x,gate.z),b=nearestGrid(g.hero,exit.toX,exit.toZ)
  assert(gridSweep(g.hero,a.x,a.z,a.x,a.z)&&gridSweep(g.hero,b.x,b.z,b.x,b.z),gate.id)
  assert(clearLine(b.x,b.z,gate.x,gate.z),gate.id)
  assert(Math.hypot(gate.x-b.x,gate.z-b.z)<3)
}
const reports=[]
for(const [mode,g] of games){
  g.save=()=>true
  const runs=g.dungeonRuns??realm.dungeons,h=g.hero
  const wild=g.rivals.filter(a=>!a.dormant&&a.species&&!a.boss&&!a.dragonType&&!a.eliteTier&&Math.abs(a.x)<425&&a.home?.z<0)
  for(const a of wild){
    const end=bandCap(a.home.z)
    assert(a.level>=end-9&&a.level<=end,a.name+' '+a.home.z+' '+a.level)
  }
  assert(wild.length>500)
  for(const p of mouths)checkGate(g,p,MINE_GATES.find(q=>q.id===p.id.replace('-in','-out')))
  const miners=g.rivals.filter(a=>a.mineSlot)
  assert.equal(miners.length,556)
  assert.deepEqual(mineZones.map(mine=>{
    const camp=miners.filter(a=>a.mineZone===mine.id),levels=camp.filter(a=>a.kind!=='Silver').map(a=>a.level)
    return [Math.min(...levels),Math.max(...levels),camp.find(a=>a.kind==='Silver').level]
  }),[[4,12,20],[16,31,40],[34,52,61],[51,72,81]])
  let ranked=[],tested=0
  for(const [i,d] of sorted.entries()){
    checkGate(g,...d.gates)
    const [level,top]=d.recommended.split('–').map(Number)
    assert(level>=d.minCombat&&top>=level&&top<=99)
    const t=dungeonTraining(level)
    Object.assign(g.levels,t.levels)
    Object.assign(g.skillXP,t.skillXP)
    Object.assign(h,{equipped:{},hp:level,bag:[],boosts:{},blessing:null,ward:null})
    g.stats()
    assert.equal(h.maxHp,level)
    const r=runs.createRun(d,null,new Set([h.id]),'tier-'+i+'-')
    initAwards(r,g,runs.realm)
    g.run=r
    const boss=r.monsters.find(a=>a.kind==='Boss'||a.vaultGuardian)
    assert.equal(boss.level,bossLevels[i])
    const cap=combatStats(g,ITEMS,SPELLS,h,boss).maxHit
    assert(cap>0&&cap<h.maxHp&&cap>=(ranked.at(-1)?.cap??0),d.name+' '+cap)
    const packs=r.monsters.filter(a=>a.kind==='Pack')
    const low=Math.min(...packs.map(a=>a.level))
    assert(low>=d.minCombat&&low>=(ranked.at(-1)?.low??0))
    for(const a of r.monsters){
      if(a.kind==='Patrol')continue
      const table=sourceTable(a)
      assert.equal(table?.[4],a.level,a.name)
      assert.equal(table[5],a.name)
      const id=signatureId(table[0]),item=ITEMS[id]
      assert.equal(item.requirement.level,table[8],id)
      const grade=a===boss?weaponGrades[i]:table[8]
      assert(grade>=d.minCombat-5&&grade<=top+3,d.name+' '+grade)
      assert(gearRolls(a,()=>0).includes(id))
      assert(guide[id]?.some(row=>row.name===a.name&&row.area===d.name&&row.level===a.level),a.name)
      tested++
    }
    const item=signatureId(sourceTable(boss)[0])
    assert.equal(ITEMS[item].requirement.level,weaponGrades[i])
    if(captainAt(boss.encounterId,boss.slot)){
      assert.equal(guide[item].length,1)
      assert.equal(guide[item][0].coords.length,1)
      const draw=n=>{const v=[.99,n,0];return gearRolls(boss,()=>v.shift())}
      assert.equal(draw(.29999)[0],item)
      assert.notEqual(draw(.30)[0],item)
      assert.equal(draw(.30).length,2)
      const prev=Math.random
      try{
        Math.random=()=>0
        assert(undergroundKill(g,boss,h,[],{},0))
        assert(undergroundKill(g,boss,h,[],{},0))
      }finally{Math.random=prev}
      assert.equal(h.bag.filter(x=>x===item).length,1)
    }
    ranked.push({low,cap,hp:boss.maxHp,req:ITEMS[item].requirement.level})
    if(d.index===0){
      const first=r.monsters.filter(a=>a.encounterId==='M12Q-1-G1')
      for(const a of first)a.hp=0
      const gate=d.gates.find(q=>q.name==='Resonator')
      Object.assign(h,{x:gate.x,z:gate.z})
      g.dungeonGate(gate)
      const answers=r.monsters.filter(a=>a.temporary)
      assert.equal(answers.length,4)
      assert(answers.every(a=>a.level===76&&!gearRolls(a,()=>0).length))
      const wounded=answers[0]
      wounded.hp=17
      boss.hp=Math.floor(boss.maxHp/2)
      const snapshot=structuredClone(awardWorld(runs).find(s=>s.key===r.key))
      runs.runs.delete(r)
      const old=snapshot.monsters.find(a=>a.id===wounded.id)
      assert(old)
      old.hp=18
      delete old.maxHp
      const copy=runs.restoreAwardRun(snapshot)
      const answer=copy.monsters.find(a=>a.id===wounded.id)
      assert.equal(answer.level,76)
      assert.equal(answer.hp,rescaleHealth(18,36,answer.maxHp))
      assert.equal(copy.monsters.find(a=>a.id===boss.id).hp,boss.hp)
      assert.equal(copy.monsters.filter(a=>!a.temporary&&a.encounterId==='M12Q-1-G1'&&a.hp).length,0)
      runs.runs.delete(copy)
    }
    g.run=null
    runs.runs.delete(r)
  }
  console.log(mode,wild.length,'ordinary Wilderness mobs, 556 mine enemies, 16 gate pairs,',tested,'dungeon actors, nine boss hit caps',ranked.map(v=>v.cap).join('/'))
  reports.push(ranked)
}
assert.deepEqual(reports[0],reports[1])
