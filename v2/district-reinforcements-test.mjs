import {pvpLevel} from './pvp-zones.js'
import {eliteLevel} from './depth-levels.js'
import {RIFTS} from './geography.js'
import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {activateRoster} from './district-activate.js'
import {reinforcementRoster,summitRoster,syncElites} from './district-elites.js'
import {pilotClear,pilotTravel,pilotWet,pilotBlocked,pilotLanes} from './pilot-ground.js'

const realm=new Realm(),actors=realm.sim.rivals
activateRoster(actors)
const reserve=new Set(actors.filter(a=>a.dormant&&a.districtRole==='reserve'&&a.species).map(a=>a.id))
const stable=rows=>rows.map(a=>[a.id,a.homeId,a.boss,a.dragonType])
const before=stable(actors)
const original=structuredClone(actors)
syncElites(actors)
assert.deepEqual(stable(actors),before)
const planned=summitRoster(),extra=reinforcementRoster()
const byKey=new Map(actors.filter(a=>a.reinforcementId).map(a=>[a.reinforcementId,a]))
assert.equal(byKey.size,extra.length)
const counts={}
for(const p of extra){
  if(p.stage!=='portal')counts[p.peakName]=(counts[p.peakName]??0)+1
  const a=byKey.get(p.reinforcementId)
  assert(a&&reserve.has(a.id)&&a.districtRole==='reinforcement'&&!a.dormant,a?.id)
  assert(!a.homeId&&!a.boss&&!a.dragonType&&a.hostile&&a.species)
  if(p.stage==='portal'){
    const nearest=planned.filter(q=>q.tier).sort((b,c)=>Math.hypot(b.x-p.anchor.x,b.z-p.anchor.z)-Math.hypot(c.x-p.anchor.x,c.z-p.anchor.z))[0]
    assert.deepEqual([a.form,a.level,a.eliteTier,a.eliteCounter],[nearest.family,eliteLevel(p.z,nearest.eliteSeed),nearest.tier,nearest.counter])
    assert(Math.hypot(a.x-p.anchor.x,a.z-p.anchor.z)>=3.99)
  }else assert(!a.eliteTier)
  assert.equal(a.level,p.level)
  assert.deepEqual(a.home,{x:p.x,z:p.z})
  assert.equal(pilotTravel(p.x,p.z),p.y)
  assert(!pilotWet(p.x,p.z,.5)&&!pilotBlocked(p.x,p.z))
  assert(pilotClear(p.x,p.z,p.anchor.x,p.anchor.z)&&pilotClear(p.anchor.x,p.anchor.z,p.x,p.z))
  for(const q of planned)assert(Math.hypot(q.x-p.x,q.z-p.z)>=(q.tier?10:5))
  for(const lane of pilotLanes){
    for(let i=1;i<lane.points_XZY.length;i++){
      const [x,z]=lane.points_XZY[i-1],[u,v]=lane.points_XZY[i],dx=u-x,dz=v-z
      const t=Math.max(0,Math.min(1,((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz||1)))
      assert(Math.hypot(p.x-x-dx*t,p.z-z-dz*t)>=lane.width/2+.59,p.reinforcementId+' '+lane.name)
    }
  }
}
assert.deepEqual(extra.filter(p=>p.stage==='portal').map(p=>[p.anchor.x,p.anchor.z,p.peakName]),RIFTS.slice(0,8))
console.log('Reinforcements by peak',counts)
assert.equal(Object.keys(counts).length,15)
assert(counts.Cloudstep>=6)
for(const name of Object.keys(counts))for(const side of [0,1]){
  const guards=extra.filter(p=>p.peakName===name&&p.stage.startsWith('reinforcement-'+side+'-'))
  assert(guards.length>=1,name+' trail '+side)
  for(let i=1;i<guards.length;i++){
    const prev=guards[i-1],next=guards[i]
    assert(next.station>prev.station)
    if(pvpLevel(next.z)===pvpLevel(prev.z))assert(next.level>prev.level)
  }
}

// An existing save keeps the same guards and injuries. Never refill a dead slot on load.
const legacy=JSON.parse(JSON.stringify(realm.world()))
legacy.rivals=legacy.rivals.map((a,i)=>a.summitStage==='portal'?original[i]:a)
const upgraded=new Realm(legacy,()=>false,{encounters:true}).sim.rivals
assert.deepEqual(upgraded.slice(0,720).map(a=>a.reinforcementId),actors.map(a=>a.reinforcementId))
const first=actors.find(a=>a.summitStage==='portal')
Object.assign(first,{hp:0,wait:10,dead:1})
const restored=new Realm(JSON.parse(JSON.stringify(realm.world())),()=>false,{encounters:true})
const live=restored.sim.rivals
assert.deepEqual(stable(live.slice(0,720)),before)
assert.deepEqual(live.slice(0,720).map(a=>a.reinforcementId),actors.map(a=>a.reinforcementId))
assert.equal(live.find(a=>a.id===first.id).hp,0)
const g=restored.join('p1','Walker')
for(const p of extra){
  const a=live.find(row=>row.reinforcementId===p.reinforcementId)
  const index=live.indexOf(a)
  Object.assign(g.hero,p.anchor,{upper:false})
  Object.assign(a,{hp:0,dead:1,wait:.01})
  g.bot(a,index,.05)
  assert.equal(a.hp,a.maxHp,a.id+' respawn')
  assert.equal(a.summitName,p.peakName)
  // Drive only this hostile through the real aggro and strike code. The
  // snapshot must include both the creature and its attack at the path.
  for(let i=0;i<120&&!a.attack;i++)g.bot(a,index,.05)
  const state=restored.snapshot('p1')
  assert(state.rivals.some(r=>r.id===a.id&&r.attack>0),p.reinforcementId+' missing attack pose')
  assert(state.events.some(e=>e.type==='attack'&&e.actorId===a.id&&e.targetId==='hero'),p.reinforcementId+' missing strike')
  g.pendingStrikes.length=0
  Object.assign(a,a.home,{foe:null,attack:0})
}
console.log('Mountain and portal guards visible, attacking and respawning',extra.length)

