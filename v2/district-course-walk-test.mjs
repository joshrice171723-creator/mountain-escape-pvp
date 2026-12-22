import assert from 'node:assert/strict'
import {STEP} from './gameplay-clock.js'
import {Game} from './game.js'
import {townCourse} from './district-course.js'
import {nearestGrid} from './navigation.js'
import {agilityThreshold,playableTrail} from './district-agility.js'
import data from './district-data.json' with {type:'json'}
import {requiredLevel} from './district-high-gates.js'
const g=new Game({server:true,shared:true})
function travel(p){
  g.walk(p.x,p.z)
  for(let i=0;i<400&&Math.hypot(g.hero.x-p.x,g.hero.z-p.z)>.05;i++){
    g.worldTick=(g.worldTick??0)+1
    g.tick(STEP,false)
  }
  assert(Math.hypot(g.hero.x-p.x,g.hero.z-p.z)<=.05,'could not reach '+p.name+' '+[g.hero.x,g.hero.z,g.goal?.x,g.goal?.z,g.agilityXP])
}
for(const p of townCourse)travel(p)
assert.equal(g.agilityXP,360)
assert.equal(g.agilityLevel,5)
for(const p of [...townCourse].reverse())travel(p)
assert.equal(g.agilityXP,360)
let turns=0
for(const d of data.districts)for(const m of d.survey.climbs)if(m.agility>1){
  const save=structuredClone(g.character())
  Object.assign(save.hero,{x:m.peak.x,z:m.peak.z})
  save.agilityXP=agilityThreshold(m.agility-1)
  assert(g.restoreCharacter(structuredClone(save)))
  assert.equal(requiredLevel(g.hero.x,g.hero.z),0)
  assert(m.trails.some(r=>Math.hypot(g.hero.x-r.gate_XZY[0],g.hero.z-r.gate_XZY[1])<1.5))
  save.agilityXP=agilityThreshold(m.agility)
  assert(g.restoreCharacter(save))
  assert.equal(requiredLevel(g.hero.x,g.hero.z),m.agility)
  turns++
}
assert.equal(turns,3)
console.log('Town course from spawn, reverse cooldown and three gated summit reconnects passed')

// Follow the route with normal clicks. An obstacle can force a detour between markers.
const stormback=data.districts.flatMap(d=>d.survey.climbs).find(m=>m.name==='Stormback')
for(const [i,trail] of stormback.trails.entries()){
  const runner=new Game({server:true,shared:true})
  const route=playableTrail(stormback,i).map(([x,z])=>nearestGrid(runner.hero,x,z))
  Object.assign(runner.hero,route[0])
  const click=p=>{
    runner.walk(p.x,p.z)
    assert(runner.goal)
    for(let n=0;n<40&&runner.goal;n++){
      runner.worldTick=(runner.worldTick??0)+1
      runner.tick(STEP,false)
    }
    assert(Math.hypot(runner.hero.x-p.x,runner.hero.z-p.z)<.05,trail.name+' blocked at '+[p.x,p.z])
  }
  route.slice(1).forEach(click)
  assert.equal(runner.agilityProgress?.name,trail.name)
  assert.equal(runner.agilityProgress.returning,true)
  assert.equal(runner.agilityXP,0)
  route.slice(0,-1).reverse().forEach(click)
  assert.equal(runner.agilityXP,120,trail.name+' round trip')
  assert(!runner.agilityProgress)
}
console.log('Both Stormback trails completed uphill and downhill with normal clicks')
