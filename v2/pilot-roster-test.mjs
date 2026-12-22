import assert from 'node:assert/strict'
import data from './pilot-data.json' with {type:'json'}
import {Realm} from './realm.js'
import {pilotResident} from './pilot-roster.js'
import {huntingArea} from './habitats.js'
import {walkable,region} from './navigation.js'

const sim=new Realm().sim
const actors=sim.rivals
const survey=data.districts[5].survey
const records=survey.spawns
const residents=actors.filter(a=>huntingArea(a.home.x,a.home.z)?.name==='Widow Glen')
assert.equal(actors.length,720)
assert(actors.every((a,i)=>a.id==='r'+i))
assert.deepEqual(residents.map(a=>Number(a.id.slice(1))),[
  219,227,228,240,241,242,243,244,245,246,247,248,249,261,262,263,264,265,266,267,268,269,270,282,283,284,290,291,694
])
assert.equal(residents.filter(a=>a.form).length,24)
assert.equal(residents.filter(a=>!a.species).length,5)
for(const i of [247,265,283])assert(!actors[i].species)
for(const h of records){
  const found=residents.filter(a=>pilotResident(a.home)?.id===h.id)
  assert.equal(found.length,1,h.id)
  const [a]=found
  assert.deepEqual(a.home,{x:h.x,z:h.z})
  assert(a.x===h.x&&a.z===h.z&&walkable(h.x,h.z),h.id)
  if(h.type==='regular'){
    assert.equal(a.pilotId,h.id)
    assert.equal(a.pilotCamp,h.camp)
    assert.equal(a.form,h.slot)
    assert.equal(a.biome,region(h.x,h.z))
  }else{
    assert.equal(a.name,h.name)
    assert(!a.species&&a.equipped.weapon)
  }
}
console.log('Widow Glen verified 24 ordinary and 5 rival homes, stable 720 actor IDs')

// The scheduler chooses the goals. Observe only the selected actors so unrelated
// fights, realm sleep and other roaming creatures cannot affect these cycles.
const dt=.05,speed=1.8,wait=2
const distance=(actor,[x,z])=>Math.hypot(actor.x-x,actor.z-z)
const patrols=survey.construction.patrols
assert.deepEqual(patrols.map(p=>p.id),['C30','C32'])
const checked=new Set(),times={}
for(const patrol of patrols){
  for(const id of patrol.members){
    const actor=residents.find(a=>a.pilotId===id)
    assert(actor&&actor.pilotCamp===patrol.id&&!checked.has(id),id+' patrol assignment')
    const index=actors.indexOf(actor)
    function tick(){
      sim.tickActor(actor,dt)
      sim.bot(actor,index,dt)
      assert(!actor.upper&&walkable(actor.x,actor.z),id+' invalid floor '+[actor.x,actor.z])
      for(const route of survey.ground_shortcuts)for(const landing of route.shortcut_XZY)
        assert(distance(actor,landing)>=route.landing_diameter_u/2,id+' obstructed '+route.id)
    }
    checked.add(id)
    const {patrol_XZ:points}=pilotResident(actor.home)
    const home=[actor.home.x,actor.home.z]
    assert.deepEqual(points[0],home,id+' departure')
    assert.deepEqual(points.at(-1),home,id+' return')
    assert.equal(points.length,3)
    const [x,z]=points[1]
    const planned=2*Math.hypot(x-home[0],z-home[1])/speed+2*wait
    assert(Math.abs(planned-patrol.duration_s)<.02,id+' plan length')
    times[id]=[]
    for(let cycle=1;cycle<=2;cycle++){
      assert(distance(actor,home)<.00001,id+' cycle '+cycle+' start')
      let elapsed=0,interrupted=false
      for(const target of points.slice(1)){
        const [x,z]=target
        assert(walkable(x,z),id+' blocked waypoint '+target)
        const origin=[actor.x,actor.z],stop=elapsed+patrol.duration_s
        let pause=0,departed=false
        while(distance(actor,target)>=.00001&&elapsed<stop){
          if(cycle===2&&!interrupted&&distance(actor,home)>3){
            // Force a genuine higher-priority retreat while the actor is outbound.
            const before=distance(actor,home)
            actor.retreat=.3
            for(let i=0;i<6;i++){tick();elapsed+=dt}
            assert(distance(actor,home)<before-.1,id+' ignored retreat')
            interrupted=true
          }
          tick()
          elapsed+=dt
          if(distance(actor,origin)>.01)departed=true
          if(!departed)pause+=dt
        }
        assert(distance(actor,target)<.00001,id+' stalled at '+[actor.x,actor.z]+' toward '+target)
        // The schedule starts on departure. Subsequent visits pause at both ends.
        if(cycle>1||target===points[2])
          assert(Math.abs(pause-wait)<=dt+.001,id+' endpoint pause '+pause)
      }
      if(cycle===2)assert(interrupted,id+' missing interruption')
      assert.deepEqual([actor.home.x,actor.home.z],home,id+' changed home')
      assert(distance(actor,home)<.01,id+' cycle '+cycle+' return')
      times[id].push(Number(elapsed.toFixed(2)))
    }
    // Include the last home pause without starting a third round trip.
    for(let i=0;i<Math.round(wait/dt)-1;i++){
      tick()
      assert(distance(actor,home)<.01,id+' departed home early')
    }
  }
}
assert.deepEqual([...checked].sort(),['E120','E125','E126','E127','E128'])
console.log('C30 and C32 automatic patrol seconds to return, immediate start then paused start with retreat',times)
