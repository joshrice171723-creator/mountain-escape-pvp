import assert from 'node:assert/strict'
import {Game,ITEMS,SPELLS} from './game.js'
import {Realm} from './realm.js'
import {beginRound,endRound,enqueue,STEP,ticks} from './gameplay-clock.js'
import {applyRoot,combatDistance,meleeContact,shotClear,combatLayer} from './combat-grid.js'
import {GATES,validGateLanding} from './instances.js'
import {DUNGEONS} from './dungeons.js'
import {nearestGrid,gridSweep,walkable} from './navigation.js'
import {greedyStep} from './monster-pursuit.js'
import {rail} from './ashen-hall/layout.js'
import {gridVersion,rulesVersion} from './grid-version.js'

const seed=4128
function geometry(h){
  assert.equal(GATES.length,190)
  assert.equal(new Set(GATES.map(g=>g.id)).size,GATES.length)
  const landings=GATES.map(g=>{
    const p=nearestGrid(h,g.toX,g.toZ,false)
    assert(validGateLanding(g,p),g.id)
    return [g.id,p.x,p.z,combatLayer(p)]
  })
  let pairs=0
  for(const d of DUNGEONS){
    const floors=new Map(d.points.map(p=>[p.floor,p]))
    for(const [i,p] of floors)for(const [j,q] of floors)if(i!==j){
      assert.equal(combatLayer(p),'d'+d.index+'/'+i)
      assert(!shotClear(p,q)&&!meleeContact(p,q))
      pairs++
    }
  }
  const p={x:-10.5,z:-25.5}
  for(const [dx,dz,ok] of [[5,0,true],[5,5,true],[6,0,false],[8,0,false]]){
    const q={x:p.x+dx,z:p.z+dz}
    assert.equal(shotClear(p,q,5),ok)
    assert(shotClear(p,q,8))
  }
  for(const sign of [-1,1])for(const axis of ['x','z']){
    const q={x:p.x+sign,z:p.z+sign}
    assert(shotClear(p,q))
    const wall={...p,[axis]:p[axis]+sign}
    const blocked={...p,gridOverlay:{blocksSight:(x,z)=>x===wall.x&&z===wall.z}}
    assert(!shotClear(blocked,q)&&!shotClear(q,blocked))
  }
  for(const [name,x,z,u,v] of [
    ['vault',rail.x,rail.z-1,rail.x+.5,rail.z+2.5],
    ['river',-8,-30,.5,-29.5],
    ['mine',1048,-88,1051.5,-87.5]
  ]){
    const wolf={x,z,species:'wolf'},runner={x:u,z:v}
    assert(gridSweep(wolf,x,z,x,z)&&walkable(u,v),name)
    for(let t=0;t<100;t++){
      assert(shotClear(runner,wolf)&&!meleeContact(wolf,runner),name+' T'+t)
      assert.equal(greedyStep(wolf,runner),null,name+' pursuit T'+t)
    }
    assert(greedyStep(wolf,{x:x-3.5,z:z+.5})||greedyStep(wolf,{x:x+.5,z:z-3.5}),name+' reopen')
  }
  return {landings,pairs}
}

function flinch(g){
  for(let size=1;size<=5;size++){
    const b={species:'wolf',gridFootprint:size,armed:true,equipped:{weapon:'shortBow1'},style:'ranged'}
    const h=g.hero
    for(let cycle=0;cycle<10;cycle++){
      const t=cycle*10
      g.worldTick=t
      g.monsterEngagement(h,b)
      assert.deepEqual([b.replyTick,b.flinchReadyTick],[t+2,t+10])
      g.worldTick=t+1
      g.monsterEngagement({id:'ally'},b)
      assert.equal(b.replyTick,t+2)
    }
    g.worldTick=96
    g.monsterContact(b)
    g.worldTick=100
    g.monsterEngagement(h,b)
    assert.equal(b.replyTick,92)
    assert.equal(b.flinchReadyTick,109)
    Object.assign(b,{x:h.x+(size-1)/2,z:h.z+(size-1)/2})
    assert.equal(combatDistance(h,b),0)
    assert(!meleeContact(h,b))
    b.x++
    assert(meleeContact(h,b))
  }
  for(const b of [{player:true},{species:'wolf',boss:true},{species:'wolf',rosterId:'npc'}]){
    g.monsterEngagement(g.hero,b)
    assert.equal(b.replyTick,undefined)
  }
}

function replay(g,reference){
  let state=seed
  Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  const h=g.hero,b=g.rivals[0],trace=[]
  Object.assign(h,{x:-10.5,z:-25.5,cd:0,wardCharge:100})
  Object.assign(b,{id:'opponent',x:-6.5,z:h.z,hp:100,maxHp:100,level:1,cd:0})
  g.rivals=[b];g.actors=[h,b];g.running=false;g.combatTrace=[]
  g.bag.push('shortBow1','sword1','shield1',...Array(8).fill('arrow'))
  g.levels.prayer=99
  const world=geometry(h)
  flinch(g)
  function record(t,phase){
    const row={t,phase,x:h.x,z:h.z,yaw:h.yaw,target:g.targetId,ready:t+ticks(h.cd),root:t+ticks(h.root),
      hp:h.hp,enemy:b.hp,energy:g.energy,mana:g.mana,charge:h.wardCharge,ward:h.ward,
      gear:{...h.equipped},bag:[...g.bag],due:g.pendingStrikes.map(s=>s.dueTick),
      events:g.combatTrace.map(({tick,reason,style,amount})=>[tick,reason,style,amount])}
    if(reference)assert.deepEqual(row,reference.trace[trace.length],'Solo/realm T'+t+' '+phase)
    trace.push(row)
  }
  const commands=[
    [0,'setStyle','ranged'],[0,'target',b.id],[1,'move',-1,0],[2,'move',0,0],
    [2,'setStyle','melee'],[2,'setWard','ranged'],[3,'setWard','ranged'],
    [4,'target',b.id],[5,'move',-1,0],[6,'move',0,0]
  ]
  for(const [t,op,...args] of commands)enqueue(g,op,()=>g[op](...args),t)
  record(-1,'start')
  for(let t=0;t<=6;t++){
    if(t===2)Object.assign(b,{x:h.x+1,z:h.z})
    if(t===5)assert(applyRoot(h,.6))
    beginRound([g],t)
    record(t,'input')
    g.tick(STEP,false)
    record(t,'movement')
    endRound([g])
    record(t,'impact and launch')
    if(t===0){
      assert.equal(h.attackTick,0)
      assert.equal(ticks(h.cd),4)
      assert.equal(g.bag.filter(id=>id==='arrow').length,7)
    }
    if(t===1)assert.equal(h.x,-11.5)
    if(t===2){
      assert.equal(h.equipped.weapon,'sword1')
      assert.equal(h.wardCharge,98.2)
      assert.equal(ticks(h.cd),2)
    }
    if(t===3)assert.equal(h.attackTick,0)
    if(t===4)assert.equal(h.attackTick,4)
    if(t===5)assert.equal(h.x,-11.5)
  }
  assert.deepEqual(g.combatTrace.filter(e=>e.reason==='release').map(e=>[e.tick,e.style]),[[0,'ranged'],[4,'melee']])
  // Fixed rolls isolate impact ordering from attack accuracy and weapon power.
  const arrow=(dueTick,rolled=12,source=b)=>({a:source,b:h,style:'ranged',rolled,
    sourceId:source.id,targetId:h.id,origin:{x:source.x,z:source.z},launchTick:dueTick-2,dueTick})
  const run=(t,inputs=[])=>{
    for(const [op,...args] of inputs)enqueue(g,op,()=>g[op](...args),t)
    beginRound([g],t)
    record(t,'input')
    g.tick(STEP,false)
    record(t,'movement')
    endRound([g])
    record(t,'impact and launch')
  }
  h.hp=h.maxHp=50
  g.pendingStrikes.push(arrow(9),arrow(10))
  run(7)
  run(8)
  run(9,[['setWard','magic'],['setWard','ranged']])
  assert.equal(h.hp,43)
  assert.equal(h.wardCharge,98.2)
  run(10,[['setWard','ranged']])
  assert.equal(h.hp,31)
  // The multi-combat approach to Blackpine lets both attackers fire.
  Object.assign(h,{x:-75.5,z:-196.5})
  Object.assign(b,{x:-74.5,z:-196.5})
  const ally={...b,id:'archer',aggro:{}}
  g.actors.push(ally)
  for(const t of [11,12]){
    const first=arrow(t,4),second=arrow(t,7,ally)
    first.launchTick=t-3
    g.pendingStrikes.push(second,first)
    if(t===11)h.gridOverlay={blocksSight:()=>true}
    else delete h.gridOverlay
    run(t)
    assert.equal(h.hp,t===11?31:20)
    assert.equal(g.pendingStrikes.length,0)
  }
  h.hp=8
  g.bag.push('food','trailBite')
  g.pendingStrikes.push(arrow(13,14))
  run(13,[['eat',g.bag.indexOf('food')]])
  assert.equal(h.hp,1)
  assert(!g.bag.includes('food'))
  run(14)
  run(15)
  g.bag.push('food')
  run(16,[['eat',g.bag.indexOf('trailBite')],['eat']])
  assert.equal(h.hp,4)
  assert(g.bag.includes('food'))
  run(17)
  g.bag.push('trailBite')
  run(18,[['eat'],['eat'],['eat']])
  assert.equal(h.hp,14)
  assert.equal(ticks(h.cd),5)
  assert(!g.bag.some(id=>ITEMS[id].slot==='food'))
  Object.assign(b,{x:h.x,z:h.z})
  run(19,[['target',b.id]])
  assert.equal(g.targetId,b.id)
  assert.notEqual(h.attackTick,19)
  run(20,[['move',0,0]])
  assert.equal(g.targetId,b.id)
  g.targetId=null
  g.goal=null
  Object.assign(h,{x:5.5,z:-80.5})
  Object.assign(b,{x:6.5,z:-80.5})
  g.pendingStrikes.push(arrow(21,12))
  // A tracking projectile must recheck wilderness protection on its due tick.
  Object.assign(h,{x:.5,z:-.5})
  run(21,[['move',0,1]])
  assert.equal(h.z,.5)
  assert.equal(h.hp,14)
  assert.equal(g.combatTrace.at(-1).reason,'invalid target')
  assert.equal(g.pendingStrikes.length,0)
  Object.assign(h,{x:5.5,z:-80.5,cd:0})
  Object.assign(b,{x:6.5,z:-80.5,player:true})
  run(22,[['move',0,0],['follow',b.id]])
  assert.equal(g.goal,b)
  b.shortcutY=2
  const energy=g.energy
  run(23)
  assert.equal(g.goal,null)
  assert.deepEqual([h.x,h.z,g.energy],[5.5,-80.5,energy])
  assert(!g.follow(b.id))
  delete b.shortcutY
  // Interrupt a stationary spell, then complete it. Spend the runes only at release.
  g.levels.magic=94
  g.levels.attack=20
  g.bag.push('staff1','sword5')
  for(const [id,n] of Object.entries(SPELLS.permafrost.cost))g.bag.push(...Array(n).fill(id))
  const runes=()=>g.bag.filter(id=>id in SPELLS.permafrost.cost).length
  run(24,[['setSpell','permafrost'],['target',b.id]])
  assert.equal(g.spell,'permafrost')
  assert.equal(runes(),21)
  run(25,[['move',-1,0]])
  assert.equal(h.x,4.5)
  run(26,[['move',0,0],['target',b.id]])
  run(27)
  assert.equal(runes(),21)
  run(28)
  assert.equal(runes(),0)
  assert.equal(h.attackTick,28)
  assert.equal(g.pendingStrikes[0].weaponId,'staff1')
  h.specialEnergy=0
  run(29,[['setStyle','ranged'],['target',null]])
  assert.equal(h.equipped.weapon,'shortBow1')
  assert.equal(h.attackTick,28)
  run(30,[['setStyle','melee'],['toggleSpecial']])
  assert.equal(h.equipped.weapon,'sword5')
  assert(!h.specialQueued)
  assert.equal(h.specialEnergy,0) // Charge arrives in 10% steps every 30 seconds.
  assert.equal(g.pendingStrikes.length,0)
  assert.equal(g.combatTrace.at(-1).style,'magic')
  // Escape changes combat state. It must coexist with pressing or releasing a direction.
  g.running=false
  const before=h.x
  run(31,[['breakAway'],['move',1,0]])
  assert(g.running&&g.disengage>0)
  assert.equal(h.x,before+2)
  run(32,[['move',0,0],['breakAway']])
  assert.equal(h.x,before+2)
  assert.deepEqual([g.dx,g.dz],[0,0])
  return {trace,world}
}

const original=Math.random
try{
  const solo=replay(Object.assign(new Game(),{iceMember:true}))
  const realm=new Realm(null,()=>false,{iceMembers:new Set(['hero'])})
  const online=replay(realm.join('hero','Runner'),solo)
  assert.deepEqual(online.world,solo.world)
  console.log({seed,gridVersion,rulesVersion,phases:solo.trace.length,gates:solo.world.landings.length,floorPairs:solo.world.pairs})
}finally{Math.random=original}



