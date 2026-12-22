import {qualifyDungeon} from './dungeon-test-player.mjs'
import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {soloGame} from './solo-profiles.js'
import {DUNGEONS,dungeonAt} from './dungeons.js'
import {gridSweep,nearestGrid} from './navigation.js'
import {shotClear} from './combat-grid.js'
import {syncBrokenCover,resetEncounter} from './dungeon-ai.js'
import {tickTechnique} from './dungeon-techniques.js'
import {iceAccess} from './ice-access.js'
import {STEP} from './gameplay-clock.js'

globalThis.localStorage={getItem(){return null},setItem(){}}
const realm=new Realm(null,()=>false,{encounters:true,iceMembers:new Set(['runner']),fireKeys:new Set(['runner'])})
const peer=realm.join('runner','Runner')
const solo=soloGame()
for(const g of [peer,solo]){
  const shared=g===peer,h=g.hero
  const step=()=>shared?realm.step(STEP):g.update(STEP)
  const pose=p=>Object.assign(h,nearestGrid(h,p.x,p.z),{hp:5000,maxHp:5000,root:0,upper:false})
  const gate=p=>{
    pose(p)
    g.combatTimer=0
    assert(g.enterGate(p.id),p.name)
    step()
  }
  for(const d of DUNGEONS){
    qualifyDungeon(g,d)
    if(d.index===5)realm.vesper.gateUntil=Date.now()+60000
    // Dev carries the same explicit test override used by the in-game preview.
    if(!shared)g.testUnlock=d.index===5||d.index===8
    gate(d.gates[0])
    assert.equal(g.run?.d.index,d.index,'entry '+d.name)
    const run=g.run,lift=d.gates.find(p=>p.kind==='lift')
    const b=run.monsters.find(a=>a.kind==='Boss'||a.vaultGuardian)
    if(lift){
      gate(lift)
      assert(Math.hypot(h.x-lift.x,h.z-lift.z)<=1.55,'Locked lift '+d.name)
    }
    if(b){
      pose({x:b.x+3,z:b.z})
      if(d.index===5||d.index===6){
        const covers=d.cover.filter(a=>a.floor===b.floor&&['Pillar','Ice rib'].includes(a.kind))
        const bell=d.gates.find(p=>p.name==='West bell')
        const toBell=p=>Math.hypot(p.x-bell.x,p.z-bell.z)
        const pillar=bell?covers.sort((a,b)=>toBell(a)-toBell(b))[0]:covers[0]
        const before={x:pillar.x-3.5,z:pillar.z+.5},after={x:pillar.x+3.5,z:pillar.z+.5}
        const open=()=>gridSweep(h,before.x,before.z,after.x,after.z)
        const clear=()=>shotClear(Object.assign(Object.create(h),before),after)
        assert(!open()&&!clear(),'Intact cover must stop walking and shots')
        Object.assign(b,{hp:Math.floor(b.maxHp*.25),engaged:4,foe:h.id})
        const tick=()=>tickTechnique(run,b,g,[g],[b],STEP,()=>{})
        if(d.index===6){
          b.nextSpecial=Infinity
          tick()
          run.tick=b.phase.due
          tick()
        }else{
          // Lock the breath toward the rib, then move into its shadow.
          const dx=pillar.x-b.x,dz=pillar.z-b.z
          pose({x:b.x+dx*.25,z:b.z+dz*.25})
          tick()
          assert.equal(b.warning?.kind,'fan')
          run.tick=b.ability.due
          pose({x:b.x+dx*1.14,z:b.z+dz*1.14})
          const hp=h.hp
          tick()
          assert.equal(h.hp,hp,'A rib must absorb the breath')
        }
        syncBrokenCover(run,[g])
        assert.equal(run.brokenCover?.length,1,'One obstacle consumed')
        assert.equal(run.brokenCover[0],pillar)
        assert(open()&&clear(),'Broken cover must pass walking and shots')
        const stranger={gridFootprint:1}
        assert(!gridSweep(stranger,before.x,before.z,after.x,after.z),'Another party still has cover')
        resetEncounter(b,true)
        syncBrokenCover(run,[g])
        assert(!open()&&!clear(),'Reset restores cover')
        pose({x:b.x+3,z:b.z})
      }
      b.hp=1
      g.target(b.id)
      assert.equal(g.targetId,b.id)
      g.resolveStrike({a:h,b,style:'melee',rolled:20,secondary:true})
      assert.equal(b.hp,0,b.name)
      assert(run.awards.paid.includes(b.id),b.name+' claim')
      if(lift){
        gate(lift)
        assert(Math.hypot(h.x-d.entry.x,h.z-d.entry.z)<1.6,'Lift return '+d.name)
      }
    }
    if(shared&&(d.index===5||d.index===8)){
      const exit=d.gates[1]
      pose(exit)
      assert(!iceAccess(g,exit.toX+4,exit.toZ,'return'),'Other surface destinations prohibited')
    }
    gate(d.gates[1])
    if(g.run&&g.confirmDeparture)gate(d.gates[1])
    assert(!g.run&&!dungeonAt(h.x),'Exit '+d.name+' '+JSON.stringify(g.events.at(-1)))
    const exit=d.gates[1]
    assert(Math.hypot(h.x-exit.toX,h.z-exit.toZ)<1.55,d.name+' wrong surface portal')
    console.log(shared?'Realm':'Solo',d.name,h.x,h.z)
  }
}
