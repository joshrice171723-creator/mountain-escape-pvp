import assert from 'node:assert/strict'
import {MAX_XP} from './resource-xp.js'
import {Scene} from 'three'
import {Realm} from './realm.js'
import {soloGame} from './solo-profiles.js'
import {fishCommand,tickFishing,fishingState} from './angling.js'
import {skillPose} from './craft.js'
import {fishingSpots} from './fishing.js'
import {feedingGround} from './fishing-ground.js'
import {fishingMarkers,clickFish} from './fishing-ui.js'
import {pilotWet} from './pilot-ground.js'
import {tickCatchMob} from './fishing-encounter.js'
import {stepSkill,fieldActions} from './skill-actions.js'

const scene=new Scene(),update=fishingMarkers(scene),g=new Realm(null,()=>false,{iceMembers:new Set(['fish'])}).join('fish','Angler')
const view={game:g,projectAt:({x,z})=>({x:x*20,y:z*20,visible:true})}
const savedNow=Date.now
try{
  let tick=0
  Date.now=()=>tick*600
  g.fishXP=MAX_XP
  for(const site of fishingSpots){
    Object.assign(g.hero,{x:site.x,z:site.z,moving:false})
    for(tick of site.mine?[0]:[780-Number(site.id.slice(6))*137%780,779-Number(site.id.slice(6))*137%780]){
      const target=feedingGround(site,tick)
      assert(Number.isFinite(target.y))
      if(!site.mine)for(let i=0;i<16;i++)assert(pilotWet(target.x+1.22*Math.cos(i*Math.PI/8),target.z+1.22*Math.sin(i*Math.PI/8)),site.id)
      g.fishing=fishingState(g)
      const hits=[]
      update(view,null,hits)
      const hit=hits.find(h=>h.site===site)
      assert(hit&&Math.abs((hit.l+hit.r)/40-target.x)<1e-6&&Math.abs((hit.t+hit.b)/40-target.z)<1e-6,site.id)
    }
    const size=g.bag.length
    assert(fishCommand(g,'start',site.id,'reed','worm'),site.id)
    let roll=0
    tickFishing(g,3,()=>roll++===0?0:.99)
    assert.equal(g.bag.length,size+1,site.id)
    assert.equal(g.bag.pop(),'rawFish'+(1+Math.floor((site.level-1)/20)))
    fishCommand(g,'stop')
    if(site.mine)assert.deepEqual(feedingGround(site,0),feedingGround(site,10000))
    else{
      const changes=[]
      for(let i=1;i<=1560;i++)if(feedingGround(site,i).phase!==feedingGround(site,i-1).phase)changes.push(i)
      assert.equal(changes.length,4)
      for(let i=1;i<4;i++)assert(changes[i]-changes[i-1]>=250&&changes[i]-changes[i-1]<=530)
    }
  }
  g.fishXP=0
  tick=0
  const site=fishingSpots[0],p={}
  Object.assign(g.hero,{x:0.5,z:3.5})
  g.fishing=fishingState(g)
  g.fish=(...args)=>fishCommand(g,...args)
  const click=()=>clickFish(view,{site},p,rows=>fieldActions(view,p,rows,false,()=>assert.fail()))
  click()
  for(let i=0;i<60&&view.pendingSkill;i++){g.tick(.6,false);stepSkill(view)}
  assert.deepEqual([g.hero.x,g.hero.z],[19.5,-8.5])
  assert.equal(skillPose(g).x,feedingGround(site,tick).x)
  while(feedingGround(site,tick).phase===0)tick++
  tickFishing(g,.6)
  assert(!g.fishJob&&g.fishStatus.includes('moved'))
  g.fishing=fishingState(g)
  click()
  assert.equal(skillPose(g).x,feedingGround(site,tick).x)
  tickFishing(g,3,()=>.01)
  const mob=g.catchMob
  assert(mob)
  for(let i=0;i<12&&!mob.attack;i++)tickCatchMob(g,.6)
  assert(g.events.some(e=>e.type==='attack'&&e.actorId===mob.id&&e.targetId===g.hero.id))
  const solo=soloGame()
  Object.assign(solo.hero,{x:site.x,z:site.z})
  assert(solo.fish('start',site.id,solo.fishing.rod,solo.fishing.bait))
  assert.equal(solo.skillPose.action,'fish')
  solo.tickSoloProfessions(.6)
  assert.equal(solo.fishJob.time,2.4)
  solo.fish('stop')
  assert(!solo.skillPose&&!solo.fishing.active)
  console.log('Fishing water, projected hits, schedules, cast and recast passed',fishingSpots.length)
}finally{Date.now=savedNow}
