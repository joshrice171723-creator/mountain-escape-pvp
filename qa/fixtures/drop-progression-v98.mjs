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
assert(boar&&boar.level===7&&boar.rank===6)
const control=ordinary.find(a=>a.id==='r130')
assert(control&&control.level===boar.level&&control.rank===3)
// Independent V98 heavy-boar health oracle, not the production helper.
for(const b of [boar,control]){
  assert.equal(b.form,'boar',b.id)
  assert.equal(b.species,'golem',b.id)
  assert.equal(b.maxHp,Math.ceil(8+b.level*1.28),b.id)
}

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
  let kills=0,deaths=0,timeouts=0
  for(let i=0;i<rounds;i++){
    Math.random=seeded(110543+1783*i)
    const h=structuredClone(base),b=structuredClone(f)
    Object.assign(b,center)
    Object.assign(g,{hero:h,gold:0,kitClaimed:false,starterAxe:false,events:[],pendingStrikes:[],
      combatTimer:0,goal:null,targetId:null,kills:0,worldTick:0,rested:0})
    Object.assign(h,{x:g.merchant.x,z:g.merchant.z})
    for(const key in g.levels){
      const level=/^(hp|hitpoints)$/i.test(key)?10:7
      g.levels[key]=level
      g.skillXP[key]=xpForLevel(level)*12
    }
    g.stats()
    assert.equal(h.maxHp,10,id)
    assert(g.claimKit())
    Object.assign(h,{...spot,hp:h.maxHp})
    g.actors=[h,b]
    g.rivals=[b]
    r.sim.loot.length=0
    let elapsed=0
    for(let t=1;t<=100&&h.hp>0&&b.hp>0;t++){
      elapsed++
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
    const trial=`${id} trial ${i+1}`
    assert(Number.isFinite(h.hp)&&Number.isFinite(b.hp),trial)
    if(b.hp>0){
      assert.equal(g.kills,0,trial)
      if(h.hp<=0)deaths++
      else{
        assert.equal(elapsed,100,trial)
        timeouts++
      }
      continue
    }
    assert(h.hp>0&&b.hp===0,trial)
    assert.equal(g.kills,1,trial)
    kills++
    assert.equal(g.gold,3+3*f.rank)
    wait+=b.wait
    gold+=g.gold
    const pile=g.loot.find(p=>p.ownerId===h.id)
    assert(pile&&pile.items.includes(boneDrop(b)))
    if(!pile.gear)continue
    hits++
    const item=pile.gear
    assert(g.collect(h,pile,item,1))
    const money=g.gold,price=tradePrice('sell',item,1)
    assert(price>0,trial)
    Object.assign(h,{x:g.merchant.x,z:g.merchant.z})
    assert(m.sell(g,item))
    assert.equal(g.gold-money,price,trial)
    gear+=g.gold-money
  }
  assert.equal(kills+deaths+timeouts,rounds,id)
  assert(kills>0,`${id}: ${kills} kills, ${deaths} deaths, ${timeouts} timeouts`)
  return {id,rounds,kills,deaths,timeouts,hits,food,seconds:round(ticks*STEP/rounds),wait:wait/kills,
    estimatedKillsPerHour:round(3600*kills/(ticks*STEP+wait)),cash:gold/kills,gear:round(gear/kills)}
}
const original=Math.random
try{
  const results=['r165','r110','r119','r130','r147'].map(measure)
  console.table(results)
  for(const peer of results.filter(x=>x.id==='r110'||x.id==='r130')){
    const opponent=roster.find(a=>a.id===peer.id)
    assert.equal(expected(boar),expected(opponent),peer.id)
    for(const roll of [.001,.004,.005,.02,.03,.07,.10,.18,.25,.8]){
      for(let i=0;i<gearPoolSizes[0];i++){
        const choice=(i+.5)/gearPoolSizes[0]
        const a=sample(boar,roll,choice),b=sample(opponent,roll,choice)
        assert.equal(a.poolSize,b.poolSize,peer.id)
        assert.equal(a.rarity,b.rarity,peer.id)
        assert.equal(a.gear,b.gear,peer.id)
      }
    }
    assert(results[0].hits>0&&peer.hits>0,peer.id)
    assert(results[0].gear>0&&peer.gear>0,peer.id)
    assert(results[0].cash>peer.cash)
  }
}finally{Math.random=original}
