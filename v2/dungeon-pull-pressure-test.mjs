import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {soloGame} from './solo-profiles.js'
import {DUNGEONS,dungeonFloor} from './dungeons.js'
import {tickEncounters} from './dungeon-ai.js'
import {nearestGrid,gridSweep} from './navigation.js'
import {meleeContact,shotClear} from './combat-grid.js'
import {SKILLS,SPELLS} from './game.js'
import {xpForLevel,validBuild} from './progression.js'
import {beginRound,endRound,STEP} from './gameplay-clock.js'
import {bindIceAccess} from './ice-access.js'

// Disposable, legal gear and trained levels. Isolate the opening group on its real
// floor. No route, mastery, prayer toggles, gear acquisition or full-run odds here.
globalThis.localStorage={getItem:()=>null,setItem(){}}
const ids=['lead','archer','caster','guard','bow']
const realm=new Realm(null,()=>false,{iceMembers:new Set(ids),fireKeys:new Set(ids)})
const party=ids.map(id=>realm.join(id,id)),solo=soloGame()
bindIceAccess(solo,true,new Set([solo.hero.id]))
solo.save=()=>true
const base=new Map([...party,solo].map(g=>[g,structuredClone(g.hero)]))
// Dungeon, team combat level, equipment suffix.
const cases=[[2,43,3],[3,57,7],[0,74,9],[1,35,6],[6,50,7],[7,70,9],[5,85,10],[8,95,11]]
const entry=[[2,38,6],[3,52,7],[0,68,8],[1,30,6],[6,45,3],[7,60,8],[5,75,9],[8,85,10]]
const original=Math.random,wall=Date.now
let now=wall()
function setup(g,combat,tier,i){
  const h=g.hero
  for(const k of Object.keys(h))delete h[k]
  Object.assign(h,structuredClone(base.get(g)))
  Object.assign(g,{worldTick:0,combatTimer:0,gearSave:0,events:[],pendingStrikes:[],loot:[],targetId:null,
    goal:null,spell:'spark',gold:0,kills:0,points:1,xp:0,allocations:[],energy:100,masteryLoadout:[],running:false})
  const level=combat
  for(const k of Object.keys(SKILLS)){
    g.levels[k]=level
    g.skillXP[k]=xpForLevel(level)*12
  }
  g.stats()
  if(h.level<combat){
    g.levels.hitpoints++
    g.skillXP.hitpoints=xpForLevel(g.levels.hitpoints)*12
    g.stats()
  }
  assert(validBuild(g))
  assert.equal(h.level,combat)
  // A caster in full plate loses most of its aim. Keep the front line in plate.
  const kit=i===0?['plate','helm','legs','gloves','boots','cape','shield','sword'].map(k=>k+tier):
    i===1?[...(combat>=35?['pinearmor','pinehelm']:['craftedHide2']),'gloves'+tier,'cape'+tier,'shortBow'+tier]:
    [...(combat>=35?[combat>=70?'underCinderboundrobes':'duskarmor','duskhelm','duskshield']:['craftedRobe2']),'gloves'+tier,'cape'+tier,'staff'+tier]
  for(const id of kit)assert(g.use(g.bag.push(id)-1),id)
  if(i===1)assert(g.setStance('aggressive'))
  if(i===2){
    const id=combat>=20?'earth'+Math.min(4,Math.floor(combat/20)):'spark'
    assert(g.setSpell(id))
    for(const [key,n] of Object.entries(SPELLS[id].cost))h.bag.push(...Array(n*150).fill(key))
  }
  h.hp=h.maxHp
  if(i===1)h.bag.push(...Array(350).fill('arrow'))
  // Use three meals tiered to the dungeon. Allow for a sustained pull at high levels.
  const meal=combat>=70?'grilledFish5':combat>=30?'grilledFish4':'food'
  h.bag.push(meal,meal,meal)
  assert.equal(g.food,3)
  assert(!h.inactive&&!h.immortal)
}
function open([index,combat,tier],n,seed=0){
  // Advance real-time protections along with the simulation, including kill grace.
  now+=60000
  Date.now=()=>now
  let state=seed*477+177
  Math.random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const d=DUNGEONS[index],peers=n?party.slice(0,n):[solo],runs=n?realm.dungeons:solo.dungeonRuns
  const members=new Set(peers.map(g=>g.hero.id))
  for(const [i,g] of peers.entries()){
    setup(g,combat,tier,i%3)
    if(n)realm.social.parties.set(g.hero.id,members)
    if(index===5)g.icefallTime=()=>60000
    Object.assign(g.hero,nearestGrid(g.hero,d.gates[0].x,d.gates[0].z))
  }
  for(const g of peers)assert(g.dungeonGate(d.gates[0]),g.events.at(-1)?.text)
  const run=peers[0].run
  assert(peers.every(g=>g.run===run))
  const first=run.monsters[0]
  const group=run.monsters=run.monsters.filter(a=>index===7?
    a.kind==='Pack'&&a.form==='ashJackal':a.encounterId===first.encounterId)
  for(const [i,g] of peers.entries()){
    const h=g.hero
    g.rivals=group
    g.actors=[...peers.map(g=>g.hero),...group]
    let pos=nearestGrid(h,first.x-1.5-i*2,first.z+.5)
    if(!i&&!meleeContact(pos,first)){
      for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){
        const next=nearestGrid(h,first.x+x+.5,first.z+z+.5)
        if(next&&meleeContact(next,first))pos=next
      }
    }
    Object.assign(h,pos)
    assert(dungeonFloor(h.x,h.z)===first.floor&&gridSweep(h,h.x,h.z,h.x,h.z))
    if(!i)assert(meleeContact(h,first),d.name)
  }
  const close=()=>{
    for(const g of peers)g.run=g.soloSurface=null
    runs.runs.delete(run)
    Math.random=original
  }
  const step=()=>{
    now+=600
    beginRound(peers,run.tick+1)
    for(const g of peers)g.tick(STEP,!n)
    if(n)runs.advance(run,peers,STEP)
    endRound(peers)
  }
  return {peers,run,group,close,step}
}
function vaultChecks(n){
  const {peers:[g],run,group,step,close}=open([7,70,9],n)
  const h=g.hero,[a,b]=group,home={x:h.x,z:h.z},power=a.gearPower
  step()
  const ally=a.caller?.ally
  assert(ally&&shotClear(a,ally)&&shotClear(ally,h))
  assert(g.events.some(e=>e.text?.includes('howls')))
  for(let i=0;i<2;i++){step();assert(!ally.foe)}
  step()
  assert.equal(ally.foe,h.id)
  assert(ally.assisted&&!ally.caller)
  run.resetEncounters()
  step()
  assert(a.caller)
  a.root=3
  step()
  assert(!a.caller&&a.signalled&&!ally.foe)
  a.root=0
  run.resetEncounters()
  step()
  assert(a.caller)
  const counter={x:home.x+1,z:home.z+1}
  assert(gridSweep(h,h.x,h.z,counter.x,counter.z))
  assert(shotClear(a,counter)&&!shotClear(ally,counter))
  Object.assign(h,counter)
  step()
  assert(!a.caller&&a.signalled&&!ally.foe)
  run.resetEncounters()
  // Hold both actors in clear view to isolate the changing attack bonus.
  const midpoint=nearestGrid(h,(a.x+b.x)/2,(a.z+b.z)/2)
  Object.assign(h,midpoint)
  const think=()=>tickEncounters(run,new Map([[1,[g]]]),STEP)
  assert([a,b].every(x=>shotClear(x,h,x.card.detect)&&!meleeContact(x,h)))
  think()
  const together=a.gearPower
  assert(together>power)
  assert.equal(a.card.attack,1)
  assert(!a.ability&&!a.warning)
  think()
  assert.equal(a.gearPower,together)
  b.root=3
  think()
  assert.equal(a.gearPower,power)
  b.root=0
  run.resetEncounters()
  const snuffer=run.d.gates.find(p=>p.site==='Ja')
  Object.assign(h,nearestGrid(h,snuffer.x,snuffer.z))
  g.dungeonGate(snuffer)
  step();step()
  assert.equal(run.activations.get('Ja'),run.tick)
  run.resetEncounters()
  Object.assign(h,home)
  step()
  assert(a.quiet&&!a.caller)
  Object.assign(h,midpoint)
  think()
  assert.equal(a.gearPower,power)
  close()
}
function trial(spec,n,seed){
  const {peers,run,group,step,close}=open(spec,n,seed)
  const alive=()=>peers.some(g=>g.run===run&&g.hero.hp>0)
  let incoming=0,food=0,shots=0,t=0
  while(t<650&&group.some(a=>a.hp>0)&&alive()){
    t++
    for(const g of peers)if(g.hero.hp>0){
      g.targetId=group.find(a=>a.hp>0).id
      if(g.hero.hp<g.hero.maxHp*.58&&g.food&&g.eat())food++
    }
    step()
    for(const g of peers){
      for(const e of g.events){
        if(e.type==='damage'&&e.actorId===g.hero.id)incoming+=e.amount
        if(e.type==='attack'&&e.actorId===g.hero.id&&e.style!=='melee')shots++
      }
      g.events.length=0
    }
  }
  assert(t<650,'stalled '+spec+' '+n+' '+seed)
  const out={win:+alive(),kills:group.filter(a=>!a.hp).length,dead:run.awards.graves.length,seconds:t*STEP,incoming,food,shots}
  assert(out.win||out.dead===peers.length)
  close()
  return out
}
function check(spec,n,count){
  const list=Array.from({length:count},(_,seed)=>trial(spec,n,seed))
  const sum=k=>list.reduce((v,q)=>v+q[k],0)
  console.log(DUNGEONS[spec[0]].name,spec[1],n?'Realm x'+n:'Solo',sum('win')+'/'+count,
    Object.keys(list[0]).slice(1).map(k=>k+' '+(sum(k)/count).toFixed(1)).join(' '))
  return sum('win')
}
try{
  for(const n of [0,1])vaultChecks(n)
  // Pre-scale saves used level 8 for echo summons. Current summons use their own level.
  for(const d of DUNGEONS){
    const s=d.spawns.find(a=>a.kind==='Pack')
    const level=d.index===0?76:s.level
    const add=realm.dungeons.createMonster(d,{...s,level,temporary:true},'add-',0)
    assert.equal(add.legacyMaxHp,d.index===0?36:s.legacyLevel*3+12)
    assert.equal(add.maxHp,Math.ceil(4+level*.58))
    assert.equal(add.gearPower,Math.ceil(level/5))
  }
  const full=process.argv.includes('--all'),count=full?8:3
  for(const spec of cases)if(full||[2,6,7,8].includes(spec[0])){
    for(const n of [0,1])assert(check(spec,n,count)<=count/2, 'unopposed room '+spec)
    assert(check(spec,3,count)>=count*2/3,'party could not clear '+spec)
  }
  for(const spec of [[2,82,10],[6,90,11]])assert.equal(check(spec,0,3),3)
  if(full)for(const spec of entry)assert(check(spec,5,3)>0,'entry party stalled '+spec)
}finally{Math.random=original;Date.now=wall}
