// Fresh players. Tick normal game time, with wall clocks advanced once per game tick.
// Full runs include all actors. Fast mode excludes other players and distant camps.
import {serviceRoutes} from '../../v2/navigation.js'
import {soloGame} from '../../v2/solo-profiles.js'
import {Realm} from '../../v2/realm.js'
import {ITEMS} from '../../v2/game.js'
import {soloInputs,STEP} from '../../v2/gameplay-clock.js'
import {validBuild} from '../../v2/progression.js'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [mode='local',target='balanced',seedText='1974',minutes='30',out='run.json']=process.argv.slice(2)
let seed=Number(seedText)>>>0
Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
const cap=Number(process.env.MAX_SPEED??100)
const nap=new Int32Array(new SharedArrayBuffer(4))
let t=0
const start=Date.now()
Date.now=()=>start+t*600
const storage=new Map()
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}
const realm=mode==='realm'?new Realm(null,()=>false,{encounters:true}):null
const g=realm?realm.join('journey','Trail'):soloGame(),h=g.hero
if(!realm)soloInputs(g,ITEMS)
if(mode==='local'||mode==='near'){
  const indices=new Map(g.rivals.map((a,i)=>[a,i]))
  g.rivals=g.rivals.filter(a=>Math.abs(a.x)<85&&a.z>-96&&a.z<80&&(a.species||mode==='near'))
  g.actors=[h,...g.rivals]
  const bot=g.bot.bind(g)
  g.bot=(a,i,dt)=>bot(a,indices.get(a)??i,dt)
  g.save=()=>true // no serialization, never load altered roster
}
if(process.env.RETALIATE==='1')g.toggleRetaliate()
const variant=process.env.VARIANT||'normal',north=variant!=='west'
const diag={variant,auto:!!h.autoRetaliate,agg:{},blocked:0,attempts:0,deathPiles:[],recover:[],ammoSpent:0,tickField:0,firstShort:null}
const oldbot=g.bot.bind(g)
if(variant==='noRivals'&&!realm)g.bot=(a,i,dt)=>{if(!a.species&&!a.boss&&!a.mineSlot&&!a.catchOwner&&!a.encounterId)return; return oldbot(a,i,dt)}
let max=Math.floor(+minutes*60/STEP),now=()=>+(STEP*t).toFixed(1),count=id=>g.bag.filter(v=>v===id).length
const playStart=performance.now(),log=[],events=[],items={},camps={},ticks={},milestones={},first={},bought=[],deaths=[],taken={},equips=[]
let phase='start',meals=0,buried=0,looted=0,coins=0,hits=0,lastKill=0
const state=()=>({sec:now(),combat:h.level,kills:g.kills,health:[h.hp,h.maxHp],pos:[h.x,h.z],gold:g.gold,food:g.food,slots:g.usedSlots(g.bag),weapon:h.equipped.weapon,levels:{...g.levels}})
const note=what=>log.push({...state(),what})
function report(){
 const wall=(performance.now()-playStart)/1000
 const data={diag,policy:process.env.POLICY,retaliate:h.autoRetaliate,mode,target,seed:+seedText,roster:g.rivals.length,wall:+wall.toFixed(2),speed:Math.round(now()/wall),ticks,sec:now(),milestones,first,items,taken,equips,bought,coins,camps,buried,meals,looted,hits,deaths,state:state(),worn:h.equipped,bag:[...new Set(g.bag)].map(id=>[id,count(id)]),agility:g.agilityLevel,valid:validBuild(g),log,events:events.slice(-40)}
 writeFileSync(out,JSON.stringify(data,null,1))
 console.log(now(),h.level,g.kills,g.gold,g.food,h.x,h.z,phase,data.speed,JSON.stringify(g.levels))
}
function tick(n=1){
 for(let i=0;i<n&&t<max;i++){
  const stack=ammo?count(ammo):0,food=g.food,pre=g.gold,prayer=g.skillXP.prayer
  t++;ticks[phase]=(ticks[phase]||0)+1
  serviceRoutes(3);if(realm)realm.step(STEP);else g.update(STEP)
  if(ammo&&stack>count(ammo)&&h.hp>0)diag.ammoSpent+=stack-count(ammo)
  for(const r of g.rivals)if(r.hp>0&&r.foe===h.id&&Math.abs(r.x-h.x)<16&&Math.abs(r.z-h.z)<16)diag.agg[r.name]=(diag.agg[r.name]||0)+1
  if(g.food<food&&h.hp>0)meals+=food-g.food
  if(g.gold>pre)coins+=g.gold-pre
  if(g.skillXP.prayer>prayer)buried++
  for(const e of g.events.splice(0)){
    if(e.text?.includes('Single combat'))diag.blocked++
    if(e.text)events.push([now(),e.text])
    if(e.type==='skillXP'&&e.source==='Damage')hits++
    if(e.type==='kill'){lastKill=t;const name=e.text.split(' defeated.')[0];camps[name]=(camps[name]||0)+1;note(e.text)}
    if(e.type==='death'){const p=g.loot.findLast(p=>Math.hypot(p.x-h.x,p.z-h.z)<1.2)
    diag.deathPiles.push({t:now(),x:h.x,z:h.z,id:p?.id,items:p?.items.length,visible:!!p&&g.visibleLoot.includes(p),gold:p?.gold,own:!!p&&p.ownerId===h.id})
    deaths.push([now(),e.text]);note(e.text)}
  }
  if(realm)realm.sim.events.length=0
  for(const [k,v] of Object.entries({...g.levels,combat:h.level}))for(const goal of [3,5,10,15,20,25,30,35,40,50])if(v>=goal&&!(k+goal in first))first[k+goal]=now()
  if(h.level>=20&&!milestones.gate)milestones.gate=state()
  if([100,300,500,1000,1500,2000,3000,4500,6000,9000].includes(t))milestones[now()]=state()
  if(cap&&t%10===0){const ms=t*600/cap-(performance.now()-playStart);if(ms>=1)Atomics.wait(nap,0,0,ms)}
  if(t%300===0)report()
 }
}
const until=(f,n)=>{for(let i=0;i<n&&t<max&&!f()&&h.hp>0;i++)tick();return f()}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const walk=(x,z,n=100)=>{g.walk(x,z);tick();until(()=>!g.goal||Math.hypot(h.x-x,h.z-z)<1.1,n);tick()}
const shop=id=>{g.shop(id);tick();return until(()=>g.townShop?.id===id,130)}
const buy=(id,n)=>{if(n>0&&g.buy(id,n)){bought.push([now(),id,n,ITEMS[id].price*n]);note('bought '+id);tick(2);return true}}
function use(id){const i=g.bag.indexOf(id);if(i>=0){g.use(i);tick(2);return true}}
function wear(id){
 if(!g.meetsRequirement(id)||!count(id))return
 use(id)
 if(h.equipped[ITEMS[id].slot]===id){equips.push([now(),id]);note('equipped '+id)}
}
const visited=new Set()
function loot(p){
 visited.add(p.id)
 for(const id of p.items)items[id]=(items[id]||0)+1
 const before=g.bag.slice()
 if(!g.takeAll(p.id))return
 tick();until(()=>!g.goal||!g.loot.includes(p),18)
 if(h.hp<=0)return
 for(const id of g.bag){let i=before.indexOf(id);if(i<0){taken[id]=(taken[id]||0)+1;looted++}else before.splice(i,1)}
}
const combatType=target==='range'?'ranged':target==='mage'?'magic':'melee'
const ammo=target==='range'?'arrow':target==='mage'?'rune':null
const category=target==='range'?'bow':target==='mage'?'staff':'sword'
const skill=target==='range'?'ranged':target==='mage'?'magic':'attack'
function style(){
 if(h.style!==combatType){g.setStyle(combatType);tick(2)}
 const s=target==='switch'?(g.levels.attack<5?'accurate':g.levels.strength<10?'aggressive':'balanced'):target==='balanced'?'balanced':'accurate'
 if(s!==h.stance){g.setStance(s);tick(2)}
}
function upgrade(){
 for(const [slot,base] of [['weapon',category],['armor','armor'],['shield','shield'],['helm','helm'],['legs','legs'],['boots','boots'],['gloves','gloves'],['cape','cape']]){
 const options=g.bag.filter(id=>ITEMS[id]?.slot===slot&&(slot!=='weapon'||ITEMS[id].style===combatType)&&g.meetsRequirement(id))
 options.sort((a,b)=>ITEMS[b].price-ITEMS[a].price)
 const id=options[0];if(id&&(ITEMS[h.equipped[slot]]?.price??0)<ITEMS[id].price)wear(id)
 }
}
const center=!north?{x:-137.5,z:-49.5}:{x:.5,z:-10.5}
function depart(){
 phase='travel'
 if(!north){
   walk(-45.5,3.5,100);walk(-99.5,2.5,110);walk(-137.5,-23.5,100);walk(center.x,center.z,65)
 }else walk(.5,-2.5)
 lastKill=t
}
function rest(){
 phase='town'
 if(h.z<0){g.breakAway();tick();if(realm){walk(h.x,.5,120);if(!g.combatTimer){g.home();tick(2)}}else walk(.5,2.5)}
 if(!g.inTown||!h.hp)return
 if(g.usedSlots(g.bag)>=23){
 g.bank();tick();until(()=>g.atBank,100)
 if(g.atBank)for(const id of new Set(g.bag))if(!['food',ammo,'toolBox'].includes(id)&&ITEMS[id].slot!=='food'){g.deposit(id,count(id));tick()}
 }
 const spare=ammo&&process.env.POLICY!=='food'?Math.min(55,g.gold):0
 if(g.gold-spare>=6&&g.food<3&&shop('merchant'))buy('food',Math.min(6-g.food,Math.floor((g.gold-spare)/6)))
 const merchant=target==='range'?'rangedTrader':target==='mage'?'magicTrader':'weaponsTrader'
 const weapon=[4,2,1].map(n=>category+n).find(id=>g.meetsRequirement(id)&&ITEMS[id].price<=g.gold-(ammo?25:0)&&ITEMS[id].price>(ITEMS[h.equipped.weapon]?.price??0))
 if((weapon||(ammo&&count(ammo)<10&&g.gold))&&shop(merchant)){
  if(weapon&&buy(weapon,1))wear(weapon)
  if(ammo&&count(ammo)<10)buy(ammo,Math.min(120,Math.floor(g.gold/ITEMS[ammo].price)))
 }
 if(g.gold>=160&&shop('armorTrader')){
   for(const base of ['armor','shield','helm','legs','boots']){
    const id=[4,2,1].map(n=>base+n).find(id=>ITEMS[id]&&g.meetsRequirement(id)&&ITEMS[id].price<=g.gold&&ITEMS[id].price>(ITEMS[h.equipped[ITEMS[id].slot]]?.price??0))
    if(id&&buy(id,1))wear(id)
   }
 }
 style();until(()=>h.hp>=h.maxHp,100)
 depart()
}
assert(!h.immortal&&g.kills===0&&g.gold===0&&!g.kitClaimed)
note('new');phase='start'
g.toggleRun();tick(2)
assert(shop('merchant'),'reach Orin')
assert(g.claimKit(),'starter kit');note('starter kit');tick(3)
style();depart();note('field');diag.tickField=t;max=t+Math.floor(+minutes*60/STEP)
let stop='',lastTrip=-200,stall=0,skip=new Map()
while(t<max){
 const old=t
 if(!h.hp){phase='death';tick(5);g.respawn();tick(3);note('respawn')
 if(variant==='recover'&&diag.deathPiles.length===1&&h.hp>0){
    const d=diag.deathPiles[0]
    phase='recovery'
    const logrec=what=>diag.recover.push({what,sec:now(),pos:[h.x,h.z],visible:g.visibleLoot.some(p=>p.id===d.id),exists:g.loot.some(p=>p.id===d.id),hp:h.hp,food:g.food,coins:g.gold,count:g.bag.length})
    logrec('respawn')
    if(d.id){walk(d.x,d.z,90);logrec('reached or timed out')
    while(h.hp>0&&t<max&&now()-d.t<62&&g.loot.some(p=>p.id===d.id)&&!g.visibleLoot.some(p=>p.id===d.id))tick()
    logrec('loot check')
    const p=g.visibleLoot.find(p=>p.id===d.id)
    if(p&&h.hp>0){let ok=g.takeAll(p.id);tick(3);logrec('takeAll '+ok)}
    }
    if(h.hp>0&&t<max){if(h.z<0){g.breakAway();tick();walk(.5,2.5)}
    if(shop('merchant'))logrec('second kit '+g.claimKit())}
 }
 if(deaths.length>=3||!h.hp){stop='deaths';break}upgrade();rest();continue}
 if(h.hp<=Math.max(3,h.maxHp*.52)&&g.food&&!(h.mealDelay>0)){phase='eat';const n=g.food;g.eat();if(realm)meals+=n-g.food;tick(2);continue}
 const enemy=g.rivals.find(a=>a.id===g.targetId&&a.hp>0)
 if(enemy&&t-lastKill<170&&(ammo?count(ammo)>0:true)){
  phase='fight';tick();continue
 }
 if(enemy){g.target(null);tick();skip.set(enemy.id,t+45);lastKill=t}
 const pile=g.visibleLoot.find(p=>p.ownerId===h.id&&dist(p,h)<=12&&!visited.has(p.id))
 if(pile){phase='pickup';loot(pile);tick();continue}
 const bone=g.bag.find(id=>ITEMS[id]?.slot==='bones')
 if(bone){phase='bury';use(bone);continue}
 if(h.hp>0&&!ammo)upgrade()
 if(t-lastTrip>50&&(!g.food&&h.hp<h.maxHp*.7||g.usedSlots(g.bag)>28||ammo&&!count(ammo)||g.gold>=250&&ITEMS[h.equipped.weapon]?.price<220&&g.levels[skill]>=10)){
    lastTrip=t;rest()
    if(ammo&&!count(ammo)&&g.gold<ITEMS[ammo].price){diag.firstShort=now();stop='out of '+ammo;break}
    continue
 }
 style()
 if(h.z>=0){phase='return';depart();if(h.z>=0&&t>280){stop='lost trail';break}continue}
 const options=g.rivals.filter(a=>a.hp>0&&a.species&&!a.boss&&!a.dormant&&!a.catchOwner&&!a.mineSlot&&a.z<0&&a.z>=-96&&Math.abs(a.x-center.x)<42&&a.level<=Math.max(4,h.level+2)&&dist(a,h)<=29&&!(skip.get(a.id)>t))
 options.sort((a,b)=>((a.foe===h.id?-20:0)+dist(a,h))-((b.foe===h.id?-20:0)+dist(b,h)))
 const a=options[0]
 if(a){phase='acquire';diag.attempts++;g.target(a.id);tick(2);if(!g.targetId&&a.hp>0)skip.set(a.id,t+10)}
 else {phase='seek';if(dist(h,center)>12)walk(center.x,center.z,45);else tick(4)}
 if(t-lastKill>450){stop='no kill in 4m30';break}
 if(t===old&&++stall>3)throw Error('stall')
}
note(stop||'time');report();assert(validBuild(g))

