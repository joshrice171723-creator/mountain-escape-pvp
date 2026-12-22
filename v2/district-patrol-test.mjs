import assert from 'node:assert/strict'
import batch from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {pilotClear,pilotTravel,pilotBlocked} from './pilot-ground.js'
import {districtPatrolGoal as goal,districtPatrolSpeed,districtPursuitLimit as leash,
  districtReturnLimit,districtCanPursue as pursue} from './district-patrol.js'

const districts=[...batch.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
const pads=districts.flatMap(d=>d.survey.ground_shortcuts.flatMap(g=>
  g.shortcut_XZY.map(([x,z])=>({x,z,r:g.landing_diameter_u/2}))))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const clear=(a,b)=>pilotClear(a.x,a.z,b.x,b.z)
const dt=.05, shortened=[], shelfRoutes=[], stationary=[], homes=new Set()
let roaming=0,moving=0,scheduled=0,restricted=0
function clearance(id,from,to){
  assert(clear(from,to),id+' obstructed leg')
  const count=Math.ceil(distance(from,to)*8)
  for(let i=0;i<=count;i++){
    const x=from.x+(to.x-from.x)*i/count,z=from.z+(to.z-from.z)*i/count
    assert(!pilotBlocked(x,z)&&Number.isFinite(pilotTravel(x,z)),id+' invalid floor '+[x,z])
  }
}
function pause(a,end,back){
  Object.assign(a,end)
  for(let i=0;i<40;i++)assert.deepEqual(goal(a,dt),end,a.homeId+' early turn')
  assert.deepEqual(goal(a,dt),back,a.homeId+' failed turn')
}
for(const d of districts){
  const s=d.survey,zone=d.routes[0].route_id.slice(0,2)
  const designated=new Set(s.construction.patrols.flatMap(c=>c.members))
  const anchors=new Set(['C11','C30','C37','C50','C65','C82','C91','C101','C110'])
  for(const r of s.spawns){
    if(r.type!=='regular')continue
    const home={x:r.x,z:r.z},key=zone+':'+r.id
    const a={id:r.id,homeId:key,districtId:zone,home,...home,hp:20}
    assert(!homes.has(key),key)
    homes.add(key)
    assert.equal(districtPatrolSpeed(a),1.8)
    assert.equal(leash(a),anchors.has(r.camp)?8:13,key)
    assert.equal(goal({...a,dormant:true},dt),null)
    assert.equal(goal({...a,eliteActive:true},dt),null)
    assert.equal(goal({...a,foe:'hero'},dt),null)
    assert.equal(goal({...a,retreat:1},dt),null)
    if(designated.delete(r.id)){
      assert(r.patrol_XZ,key+' missing schedule')
      scheduled++
    }
    if(!r.patrol_XZ){
      assert.deepEqual(goal({...a,x:a.x+.5},dt),home,key+' return home')
      const original=Math.random
      let seed=homes.size
      try{
        Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
        let walks=0,previous
        for(let i=0;i<30&&walks<2;i++){
          const p=goal(a,3.1)
          if(!distance(p,home))continue
          assert(distance(p,home)<=leash(a)/2+1e-8,key+' roam radius')
          assert(!pads.some(q=>distance(p,q)<=q.r),key+' idle on landing')
          clearance(key,home,p)
          clearance(key,p,home)
          assert.notDeepEqual(p,previous)
          assert.deepEqual(goal(a,dt),p,key+' retained destination')
          Object.assign(a,p)
          assert.deepEqual(goal(a,3.1),home,key+' return after walk')
          Object.assign(a,home)
          previous=p
          walks++
        }
        if(walks===2)roaming++
        else assert.fail(key+' did not complete two walks on accessible ground')
      }finally{Math.random=original}
      continue
    }
    moving++
    if(leash(a)===8)restricted++
    const [x,z]=r.patrol_XZ[1], surveyed={x,z}
    const end=goal(a,dt)
    assert(end,key+' no patrol')
    const length=distance(home,end)
    if(distance(end,surveyed)>.001){
      assert(!clear(home,surveyed)||!clear(surveyed,home)||pads.some(q=>distance(surveyed,q)<=q.r),key+' unnecessary change')
      if(key==='16:E369'||key==='16:E370'){
        assert.deepEqual(end,{x:home.x,z:surveyed.z},key+' shelf bearing')
        assert(length<=distance(home,surveyed),key+' exceeded survey extent')
        shelfRoutes.push(key)
      }else{
        assert(Math.abs(length+distance(end,surveyed)-distance(home,surveyed))<1e-6,key+' left survey line')
        shortened.push(key)
      }
    }
    if(!length){stationary.push(key);continue}
    assert(length<=districtReturnLimit(a),key+' premature retreat')
    assert(!pads.some(q=>distance(end,q)<=q.r||distance(home,q)<=q.r),key+' idle on landing')
    clearance(key,home,end)
    clearance(key,end,home)
    pause(a,end,home)
    pause(a,home,end)
    Object.assign(a,{x:home.x+(end.z-home.z)/length,z:home.z-(end.x-home.x)/length})
    assert.deepEqual(goal(a,dt),home,key+' return after displacement')
    const target={id:'hero',x:home.x+leash(a)+.1,z:home.z}
    assert(!pursue({...a,x:target.x,z:target.z},target),key+' pursuit outside limit')
  }
  assert.equal(designated.size,0,d.district+' missing scheduled members')
}
assert.equal(homes.size,440)
assert.equal(roaming,homes.size-moving)
assert.equal(moving,207)
assert.equal(scheduled,57)
assert.equal(restricted,13)
const shelf={home:{x:10,z:20},x:10,z:20,hp:12,summitName:'Peak',summitStage:'scout',shelfRadius:4}
const hero={id:'hero',x:13,z:20}
assert.equal(leash(shelf),4)
assert.equal(goal(shelf,dt),null)
assert(pursue(shelf,hero))
assert(!pursue(shelf,{...hero,x:14.1}))
assert(!pursue(shelf,hero,[{...shelf,summitStage:'defender',foe:hero.id}]))
assert(pursue(shelf,hero,[{...shelf,summitStage:'defender',foe:hero.id,hp:0}]))
const pilotActor={pilotId:'E120',pilotCamp:'C30',home:{x:90,z:-290},x:90,z:-290,hp:10}
assert.deepEqual(goal(pilotActor,dt),{x:94.21,z:-279.84})
assert.equal(leash(pilotActor),8)
console.log('M10 patrols',JSON.stringify({roaming,moving,scheduled,restricted,shortened,shelfRoutes,stationary}))
assert.deepEqual(stationary,[],'No walkable section of the survey line')


