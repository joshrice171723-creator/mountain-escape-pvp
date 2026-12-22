import assert from 'node:assert/strict'
import {boneDrop} from './burial.js'
import {ITEMS} from './game.js'
import {Realm} from './realm.js'
import {xpForLevel} from './progression.js'
import {beginRound,endRound,STEP} from './gameplay-clock.js'
import {nearestGrid,gridSweep} from './navigation.js'
import {meleeContact} from './combat-grid.js'
import {Market,tradePrice} from './market.js'
import {monsterDrops,gearPoolSizes} from './drops.js'
import {pvpLevel} from './pvp-zones.js'
import {instanceAt} from './instances.js'

const r=new Realm(null,()=>false,{encounters:true}),g=r.join('p1','Tester'),m=new Market()
const roster=r.sim.rivals.filter(b=>b.species&&!b.dormant&&instanceAt(b.home?.x??b.x)==='wild')
const ordinary=roster.filter(a=>a.districtRole==='reinforcement'&&!a.eliteTier)

// Removing the role gives the unadjusted rank-based table for the same creature.
// A new affected spawn needs a deliberate review of its combat level and route.
const changed=[]
function sample(a,roll,index=0,supply=.8){
  const seq=[supply,roll,index],meta={}
  const items=monsterDrops(a,()=>seq.shift(),meta)
  return {items,...meta}
}
for(const b of r.sim.rivals.filter(a=>a.species&&!a.dormant)){
  const legacy={...b,districtRole:undefined}
  let changedHere=false
  for(const roll of [.001,.004,.02,.07,.18,.32,.8]){
    const old=sample(legacy,roll),current=sample(b,roll)
    if(current.gear===old.gear)assert.deepEqual(current,old,b.id)
    else changedHere=true
  }
  if(changedHere)changed.push(b.id)
}
const boar=ordinary.find(a=>a.id==='r165')
assert(boar&&boar.level===7&&boar.rank===6&&boar.maxHp===45)
const control=ordinary.find(a=>a.id==='r130')
assert(control&&control.level===boar.level&&control.rank===3)

function expected(a){
  let avg=0
  for(const [roll,weight] of [[.18,.15],[.07,.07],[.02,.025],[.004,.005]]){
    const n=sample(a,roll).poolSize
    assert.equal(n,gearPoolSizes[0])
    for(let i=0;i<n;i++){
      const {gear}=sample(a,roll,(i+.5)/n)
      avg+=tradePrice('sell',gear,1)*weight/n
    }
  }
  return Math.round(100*avg)/100
}
console.log({surface:roster.length,ordinary:ordinary.length,changed,old:expected({...boar,districtRole:undefined}),current:expected(boar),control:expected(control)})
assert.deepEqual(changed,['r165'])
assert.equal(expected(boar),expected(control))
for(const [roll,level] of [[.18,5],[.07,10],[.02,20],[.004,30]]){
  for(let i=0;i<gearPoolSizes[0];i++){
    const choice=(i+.5)/gearPoolSizes[0],drop=sample(boar,roll,choice)
    assert.equal(drop.gear,sample(control,roll,choice).gear)
    assert.equal(ITEMS[drop.gear].requirement.level,level)
  }
}
assert.equal(sample(boar,.25).gear,undefined)
for(const supply of [.1,.8]){
  const original={...boar,districtRole:undefined}
  assert.deepEqual(sample(boar,.25,0,supply),sample(original,.25,0,supply))
}
for(const patch of [{eliteTier:'Silver'},{summitStage:'portal'},{level:11},{mineSlot:'mine'},{encounterId:'dungeon'}]){
  const other={...boar,...patch}
  assert.deepEqual(sample(other,.004),sample({...other,districtRole:undefined},.004))
}

const base=structuredClone(g.hero),round=x=>Math.round(x*100)/100
const seeded=n=>()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
// Real Realm death, pickup and shop APIs. Isolate each combat from other pulls.
// All fighters start on adjacent legal cells around the guard's own home.
function measure(id){
  const f=roster.find(a=>a.id===id)
  const center=nearestGrid(f,f.x,f.z)
  const edges=[1.5,-1.5].flatMap(x=>[.5,-.5].flatMap(z=>[[x,z],[z,x]]))
  const spot=edges.map(([x,z])=>({x:center.x+x,z:center.z+z}))
    .find(a=>gridSweep(base,a.x,a.z,a.x,a.z)&&meleeContact({...base,...a},{...f,...center}))
  assert(spot,id)
  assert.equal(pvpLevel(f.home.z),5)
  assert.equal(f.maxHp,boar.maxHp)
  assert.equal(f.level,boar.level)
  const rounds=96
  let ticks=0,wait=0,food=0,gear=0,gold=0,hits=0
  for(let i=0;i<rounds;i++){
    Math.random=seeded(110543+1783*i)
    const h=structuredClone(base),b=structuredClone(f)
    Object.assign(b,center)
    Object.assign(g,{hero:h,gold:0,kitClaimed:false,starterAxe:false,events:[],pendingStrikes:[],
      combatTimer:0,goal:null,targetId:null,kills:0,worldTick:0,rested:0})
    Object.assign(h,{x:g.merchant.x,z:g.merchant.z})
    for(const key in g.levels){
      g.levels[key]=7
      g.skillXP[key]=xpForLevel(7)*12
    }
    g.stats()
    assert(g.claimKit())
    Object.assign(h,{...spot,hp:h.maxHp})
    g.actors=[h,b]
    g.rivals=[b]
    r.sim.loot.length=0
    for(let t=1;t<=100&&h.hp&&b.hp;t++){
      ticks++
      beginRound([g],t)
      g.tickActor(h,STEP)
      g.tickActor(b,STEP)
      if(h.hp<h.maxHp*.4&&g.bag.includes('food'))g.eat()
      g.fight(h,b,STEP)
      g.fight(b,h,STEP)
      endRound([g])
    }
    food+=3-h.bag.filter(v=>v==='food').length
    assert(h.hp>0&&!b.hp,id)
    assert.equal(g.kills,1)
    assert.equal(g.gold,3+3*f.rank)
    wait+=b.wait
    gold+=g.gold
    const pile=g.loot.find(p=>p.ownerId===h.id)
    assert(pile&&pile.items.includes(boneDrop(b)))
    if(!pile.gear)continue
    hits++
    assert(g.collect(h,pile,pile.gear,1))
    const money=g.gold
    Object.assign(h,{x:g.merchant.x,z:g.merchant.z})
    assert(m.sell(g,pile.gear))
    gear+=g.gold-money
  }
  return {id,kills:rounds,hits,food,seconds:round(ticks*STEP/rounds),wait:wait/rounds,
    estimatedKillsPerHour:round(3600*rounds/(ticks*STEP+wait)),cash:gold/rounds,gear:round(gear/rounds)}
}
const original=Math.random
try{
  const results=['r165','r110','r119','r130','r147'].map(measure)
  console.table(results)
  for(const peer of results.filter(x=>x.id==='r110'||x.id==='r130')){
    assert.equal(results[0].gear,peer.gear)
    assert(results[0].cash>peer.cash)
  }
}finally{Math.random=original}
