import assert from 'node:assert/strict'
import {signatureWeapons,fullSet,setHit,tickBurn} from './sets.js'
import {combatStats} from './combat.js'
function fighter(t){
 const equipped={weapon:signatureWeapons[t-8],armor:'plate'+t}
 for(const key of ['helm','boots','legs','gloves','cape'])equipped[key]=key+t
 return {equipped,armed:true,armored:true,style:t===12?'magic':t===11?'ranged':'melee',rank:50,hp:500,maxHp:1000}
}
for(let t=8;t<=12;t++){
 const a=fighter(t)
 assert.equal(fullSet(a.equipped),t)
 for(const key of Object.keys(a.equipped)){
  assert.equal(fullSet({...a.equipped,[key]:'other'}),0)
  assert.equal(fullSet(a.equipped,[key]),0)
 }
 a.spell='fire4'
 const stats=()=>combatStats({},ITEMS,SPELLS,{rank:50},a)
 const active=stats()
 a.inactive=['cape']
 const base=stats()
 assert.equal(base.set,0)
 assert.equal(active.set,t)
 const ticks=t===8?5:t===11?6:t===12?5:6
 assert.equal(base.speed,ticks*.6)
 assert.equal(active.speed,(ticks-Number(t===8||t===11))*.6)
 assert.equal(active.maxHit,Math.round(base.maxHit*(t===9?1.25:t===11?1.15:t===12?1.05:1)))
 if(t===11||t===12){
   assert.equal(active.attackRoll,Math.floor(base.attackRoll*(t===11?1.15:1.45)))
   assert(active.accuracy>base.accuracy&&active.accuracy<1)
 }
 if(t===12){a.inactive=[];a.style='melee';assert.equal(stats().set,0)}
}
const a=fighter(10),b=fighter(8),g={hero:a,isDuel:()=>false,sameParty:()=>false,emit(){},heal(x,n){x.hp+=n}}
function tick(n){tickBurn(g,b,n,()=>false)}
for(const hit of [20,40,60,80,100,120])setHit(g,a,b,10,hit,false)
tick(1);assert.equal(b.hp,480)
tick(5);assert.equal(b.hp,380)
tick(1);assert.equal(b.hp,380)
setHit(g,a,b,10,10,false);tick(2);assert.equal(b.hp,379)
delete a.equipped.cape;tick(3);assert.equal(b.hp,379)
setHit(g,a,b,12,17,false);setHit(g,a,b,12,23,false);assert.equal(a.hp,504)
console.log('Set modifiers, burn and healing passed')

// Check actual releases against the displayed interval. Report the realized cadence
// separately because a raw modifier can round to the same number of ticks.
import {Game,ITEMS,SPELLS} from './game.js'
import {Realm} from './realm.js'
import {MAX_XP} from './progression.js'
import {beginRound,endRound,STEP} from './gameplay-clock.js'
const mem=new Map()
globalThis.localStorage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)}
for(const mode of ['Solo','Realm']){
 const game=mode==='Solo'?new Game():new Realm().join('p1','QA')
 const h=game.hero,target=game.rivals.find(r=>r.id==='r0')
 assert(target)
 // The target must remain within the PvP bracket as hits award XP.
 for(const k of Object.keys(game.levels)){game.levels[k]=99;game.skillXP[k]=MAX_XP*12}
 Object.assign(h,{x:53.5,z:-257.5})
 let t=0
 for(const tier of [8,11])for(const full of [false,true]){
  h.equipped={weapon:signatureWeapons[tier-8],armor:'plate'+tier}
  for(const k of ['gloves','legs','helm','boots','cape'])if(full||k!=='cape')h.equipped[k]=k+tier
  h.cd=0
  h.bag=Array(30).fill('arrow')
  game.stats()
  Object.assign(target,{x:52.5,z:-257.5,hp:100000,maxHp:100000,level:h.level})
  const stats=game.combatStats(target),attacks=[]
  for(let n=0;n<31;n++){
   beginRound([game],++t)
   game.tickActor(h,STEP)
   game.fight(h,target,STEP)
   endRound([game])
   if(h.attackTick===t)attacks.push(n)
  }
  console.log(mode,h.equipped.weapon,full?'full':'no cape','raw',stats.rawSpeed,'release ticks',attacks.join(','))
  assert.equal(stats.set,full?tier:0)
  assert(attacks.length>=5)
  assert.equal(attacks[1]-attacks[0],(tier===8?5:6)-Number(full))
  for(let i=1;i<attacks.length;i++)assert.equal((attacks[i]-attacks[i-1])*STEP,stats.speed)
 }
}
