import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {mountainRoutes,pilotShortcut} from './pilot-ground.js'
import {walkable} from './navigation.js'

assert.deepEqual(mountainRoutes.map(r=>[r.level,r.kind]).sort(),[[60,'zipline'],[65,'zipline'],[70,'tightrope']])
assert.equal(new Set(mountainRoutes.map(r=>r.id)).size,3)
const realm=new Realm()
realm.sim.rivals=[]
realm.syncActors()
let leader=realm.join('p1','Leader')
const follower=realm.join('p2','Follower')
const at=(g,[x,z])=>Math.hypot(g.hero.x-x,g.hero.z-z)<.001
function place(g,[x,z],level){
  Object.assign(g.hero,{x,z,upper:false,route:null,moving:false})
  g.goal=g.targetId=null
  g.agilityXP=20*(level-1)**2
  g.agilityLevel=level
}
function tick(g,n){for(let i=0;i<n;i++)g.tick(.05,false)}
for(const route of mountainRoutes){
  const {id,level,travel_XZY:path}=route,start=path[0],end=path.at(-1)
  const ticks=Math.ceil(route.action_s*20-1e-8),half=Math.floor(ticks/2)
  assert.equal(route.direction,'Ascent',id)
  assert(route.destination&&path.length>=2&&path.every(p=>p.length===3&&p.every(Number.isFinite)),id+' route data')
  assert(walkable(...start.slice(0,2))&&walkable(...end.slice(0,2)),id+' unsafe endpoint')
  assert(!pilotShortcut(id,level-1,false).ok&&pilotShortcut(id,level,false).ok,id+' threshold')
  assert(pilotShortcut(id,99,true).ok,id+' combat override')
  function denied(g,point,reason){
    assert(!g.useShortcut(id,99,end)&&!g.shortcut&&at(g,point),id+' '+reason)
  }
  for(const g of [leader,follower]){
    place(g,start,level-1)
    g.hero.boosts={agility:99}
    denied(g,start,'forged level '+g.hero.id)
    g.hero.boosts={}
    place(g,end,level)
    denied(g,end,'reverse '+g.hero.id)
    place(g,[0,3],level)
    denied(g,[0,3],'remote request '+g.hero.id)
    place(g,start,level)
    g.combatTimer=8
    g.agilityHit()
    g.targetId='enemy'
    assert(g.useShortcut(id)&&g.combatTimer===8&&g.shortcutLock===10,id+' in combat')
    g.finishShortcut(false)
  }
  for(const rank of [level-1,level]){
    place(leader,start,level)
    place(follower,start,rank)
    assert(follower.follow(leader.hero.id),id+' establish follow')
    assert(leader.useShortcut(id),id+' leader threshold')
    tick(leader,1)
    tick(follower,1)
    assert(follower.goal!==leader.hero&&!follower.shortcut&&at(follower,start),id+' follow must stop')
    denied(follower,start,'reserved landing or low level')
    tick(leader,ticks-1)
    tick(follower,ticks)
    assert(!leader.shortcut&&at(leader,end)&&leader.hero.shortcutY==null,id+' leader arrival')
    assert(!follower.shortcut&&at(follower,start),id+' automatic follower crossing')
    denied(leader,end,'return')
    place(leader,[0,3],level)
    if(rank<level)denied(follower,start,'low follower after leader landed')
    else{
      assert(follower.useShortcut(id),id+' independent follower entry')
      tick(follower,ticks)
      assert(!follower.shortcut&&at(follower,end)&&follower.hero.shortcutY==null,id+' follower arrival')
    }
  }
  place(leader,start,level)
  denied(leader,start,'occupied landing')
  place(follower,[0,3],level)
  assert(leader.useShortcut(id),id+' before disconnect')
  tick(leader,half)
  assert(!at(leader,start)&&!at(leader,end),id+' in transit')
  const saved=JSON.parse(JSON.stringify(realm.profile('p1')))
  assert(at(saved,start)&&saved.hero.shortcutY==null,id+' suspended save')
  realm.leave('p1')
  leader=realm.join('p1','Leader',saved)
  assert(!leader.shortcut&&at(leader,start)&&leader.useShortcut(id),id+' reconnect and release reservation')
  tick(leader,half)
  leader.hero.hp--
  tick(leader,1)
  leader.agilityHit()
  assert(leader.shortcut&&leader.shortcutLock>0,id+' hit during escape')
  tick(leader,ticks)
  assert(!leader.shortcut&&at(leader,end),id+' survived damage and arrived')
  console.log(id,level,'leader, follower, combat, disconnect and arrival passed')
}
