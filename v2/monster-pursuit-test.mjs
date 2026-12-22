import {qualifyDungeon} from './dungeon-test-player.mjs'
import {Realm} from './realm.js'
import {DUNGEONS} from './dungeons.js'
import {clearLine,walkable} from './navigation.js'
import assert from 'node:assert/strict'
const realm=new Realm(),g=realm.join('test','test'),h=g.hero
qualifyDungeon(g,DUNGEONS[7])
g.dungeonGate(DUNGEONS[7].gates[0])
const base=g.run.monsters.find(m=>m.form==='ashJackal')
function trial(p,form='ashJackal',tier=null,n=100){
 const [x,z,u,v]=p
 assert(walkable(x,z)&&walkable(u,v))
 Object.assign(h,{x:u,z:v,hp:9999})
 const a={...base,x,z,home:{x,z},foe:h.id,form,eliteTier:tier,route:null,cd:0}
 g.pendingStrikes.length=0
 const begin=performance.now()
 for(let i=0;i<n;i++){
   g.routeTime=i*.05;g.botBudget={left:4};a.cd=Math.max(0,a.cd-.05)
   g.fight(a,h,.05)
 }
 return {ms:performance.now()-begin,shots:g.pendingStrikes.length,moved:Math.hypot(a.x-x,a.z-z)}
}
const cases={rail:[8107,-323,8107,-319],mine:[1063,-114,1069,-114],river:[-21.2,-80,-12,-80],open:[7990,-124,7998,-124]}
const step=g.step
// Reference arm uses the original unrestricted route through the same game step.
const unrestricted=function(a,b,s,dt){return step.call(this,a,b,s,dt)}
for(const [key,p] of Object.entries(cases)){
 const arms=[[],[]]
 for(let i=0;i<41;i++)for(const k of [i%2,1-i%2]){
   g.step=k?step:unrestricted
   const result=trial(p)
   if(i>=10)arms[k].push(result.ms)
 }
 g.step=step
 console.log(key,...arms.map(samples=>samples.sort((a,b)=>a-b)[15].toFixed(3)))
}
import {fitsApproach,pursuitMode,monsterWidth} from './monster-pursuit.js'
import {vaultRails} from './ashen-hall/layout.js'
function shoot([x,z,u,v],style,expect){
 Object.assign(h,{x:u,z:v,hp:999,style,cd:0,armed:false,quiver:{id:'arrow',n:100}})
 g.spell='spark';g.testRunes={rune:100}
 const a={...base,x,z,hp:9999,home:{x,z},foe:null,route:null}
 g.actors=[h,a];g.rivals=[a];g.pendingStrikes.length=0
 g.fight(h,a,.05)
 assert.equal(g.pendingStrikes.length,Number(expect),style+' at '+x+','+z)
 if(!expect)return
 const shot=g.pendingStrikes[0]
 assert.equal(shot.style,style)
 shot.rolled=5 // deterministic contact, independent of accuracy RNG
 g.tickStrikes(2)
 assert(a.hp<9999,'hit failed '+style)
}
for(const {x,z} of vaultRails){
 for(const style of ['magic','ranged'])shoot([x,z-2,x,z+2],style,true)
 assert.equal(trial([x,z-2,x,z+2],'ashJackal',null,1200).shots,0)
}
shoot(cases.mine,'ranged',false)
shoot(cases.river,'ranged',true)
for(const key of ['rail','river','mine'])assert.equal(trial(cases[key]).shots,0)
assert(trial(cases.open).shots>0)
for(const tier of ['Silver','Gold']){
 const result=trial(cases.rail,'ashJackal',tier,160)
 assert(result.moved>1,tier+' failed to flank')
}
assert.equal(trial(cases.rail,'vaultGuard',null,160).shots,0)
assert.equal(pursuitMode({...base,player:true}),'full')
assert.equal(pursuitMode({...base,rosterId:'npc'}),'full')
assert.equal(pursuitMode({...base,boss:'dragon'}),'full')

const gap={x:8107,z:-322.7}
const atGap=form=>fitsApproach({...base,form,x:gap.x-.15,z:gap.z},gap.x,gap.z)
assert(clearLine(gap.x-3,gap.z,gap.x+3,gap.z))
assert(atGap('ashJackal')&&!atGap('giant'))
assert.equal(monsterWidth({...base,form:'iceDragon'}),5)
console.log('Narrow clearance, projectile impact and long holds passed')

for(const [form,style] of [['oathMage','magic'],['sealThief','ranged']]){
 const a={...base,x:8107,z:-323,form,style,spell:'spark',foe:h.id,bag:[],equipped:{}}
 Object.assign(h,{x:8107,z:-319,hp:9999})
 g.pendingStrikes.length=0
 for(let i=0;i<12;i++){a.cd=0;g.fight(a,h,.05)}
 assert.equal(g.pendingStrikes.length,12)
 assert(g.pendingStrikes.every(s=>s.style===style))
}
console.log('Repeated attacks maintained monster style')


// Verify full AI updates rather than only the movement call.
for(const [name,p,form] of [['vault',cases.rail,'ashJackal'],['river',cases.river,'wolf'],['mine',[1063.5,-122.25,1070.5,-122.25],'golem']]){
 const [x,z,u,v]=p
 g.testUnlock=true;h.equipped.weapon='reedArc';shoot(p,'ranged',true)
 const a={...base,x,z,home:{x,z},foe:h.id,form,species:form==='golem'?'golem':'wolf',route:null,cd:0,think:0,roam:0}
 g.actors=[h,a];g.rivals=[a];g.pendingStrikes.length=0
 for(let i=0;i<1200;i++){
   g.routeTime=i*.05;g.botBudget={left:4}
   g.tickActor(a,.05);g.bot(a,1,.05)
   if(i%100===0){
     h.cd=0
     g.fight(h,a,.05)
     assert(g.pendingStrikes.at(-1)?.a===h,name+' lost firing lane')
     g.tickStrikes(2)
   }
   assert(a.foe===h.id&&g.pendingStrikes.length===0,name+' unsafe tick '+i)
 }
 assert(a.hp>0)
 Object.assign(h,{x:a.x,z:a.z})
 g.bot(a,1,.05)
 assert(g.pendingStrikes.at(-1)?.a===a,name+' failed to retaliate')
 console.log(name,'held for 60s and retaliated when exposed')
}



