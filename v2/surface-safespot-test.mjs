import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {Game} from './game.js'
import {lowCover} from './district-cover.js'
import {nearestGrid} from './navigation.js'
import {extent,meleeContact,shotClear} from './combat-grid.js'

import {pilotBlocked,pilotClear,pilotGround,pilotLanes,shortcuts,ascents} from './pilot-ground.js'
import {cloudCrossings} from './district-cloud.js'
import {mountainRoutes} from './district-exits.js'
import batch from './district-data.json' with {type:'json'}
const landings=[...shortcuts,...ascents,...cloudCrossings,...mountainRoutes].flatMap(r=>
  [r.travel_XZY[0],r.travel_XZY.at(-1)].map(([x,z])=>({x,z,r:(r.landing_diameter_u??4)/2})))
const gates=batch.districts.flatMap(d=>d.survey.climbs.flatMap(c=>c.trails.flatMap(t=>
  t.gate_XZY?[{x:t.gate_XZY[0],z:t.gate_XZY[1],r:3}]:[])))
for(const [mode,g] of [['Solo',new Game()],['Realm',new Realm(null,()=>false,{encounters:true}).join('test','Scout')]]){
  const h=g.hero
  const candidates=g.rivals.filter(a=>a.density?.wallSite)
  assert.equal(candidates.length,6)
  g.levels.ranged=65
  h.equipped={weapon:'bow1'}
  h.quiver={id:'arrow',n:10000}
  g.stats()
  h.hp=h.maxHp
  g.worldTick=0
  for(const [index,{name,x,z,halfX,halfZ}] of lowCover.entries()){
    const east=halfX>halfZ
    const point=d=>nearestGrid(null,x+(east?0:d),z+(east?d:0))
    const a=candidates[index]
    assert.equal(a.style,'melee')
    assert(!extent(a))
    for(const p of [...landings,...gates])assert(Math.hypot(p.x-a.x,p.z-a.z)>p.r+.35,a.id+' landing')
    assert(!g.rivals.some(b=>b!==a&&b.home&&!b.dormant&&Math.hypot(b.home.x-a.x,b.home.z-a.z)<1),a.id+' occupied')
    const i=Number(a.id.slice(1)),id=a.id,original={...a.home},label=mode+' '+name+' '+x+' '+a.name
    const target=point(-.77)

    Object.assign(h,point(index===5?-.77:.77),{aggro:{},cd:0})
    assert(shotClear(h,a,6)&&!meleeContact(a,h),label)
    const hp=h.hp
    let ticks=0,shots=0,last=a.hp,stuck=false
    while(a.hp>0&&ticks++<2000){
      g.worldTick++
      g.tickActor(h,.6)
      g.tickActor(a,.6)
      g.tickStrikes(.6)
      assert(a.hp<=last,label)
      last=a.hp
      if(a.hp<=0)break
      if(shots)assert.equal(a.foe,h.id,label)
      const before=g.pendingStrikes.length
      g.fight(h,a,.6,true)
      if(g.pendingStrikes.length>before){
        assert.equal(g.pendingStrikes.at(-1).style,'ranged')
        shots++
      }
      const prev=a.hp,heroHP=h.hp
      g.bot(a,i,.6)
      assert.equal(a.foe,h.id,label+' engagement '+ticks)
      assert(!a.returning&&!a.warning&&!a.eliteWarning&&a.hp<=prev,label)
      if(ticks===6){Object.assign(target,{x:a.x,z:a.z});stuck=true;assert(Math.hypot(a.x-original.x,a.z-original.z)>0,label)}
      if(stuck||ticks>5)assert.deepEqual({x:a.x,z:a.z},target,label)
      assert(h.hp>=heroHP&&h.hp>=hp&&!meleeContact(a,h),label)
    }
    assert(stuck&&a.hp<=0&&shots>1,label+' kill '+shots)
    let wait=0
    while(a.hp<=0&&wait++<240){
      g.worldTick++
      g.tickStrikes(.6)
      g.bot(a,i,.6)
    }
    assert.equal(a.id,id)
    assert.equal(a.hp,a.maxHp,label)
    assert(!a.foe&&wait>1,label)
    assert(Math.hypot(a.x-original.x,a.z-original.z)<2,label+' respawn')
    console.log(label,{ticks,shots,wait})
  }
}
