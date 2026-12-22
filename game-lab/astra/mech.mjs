import {Realm} from '../../v2/realm.js'
import {soloGame} from '../../v2/solo-profiles.js'
import {actor,ITEMS} from '../../v2/game.js'
import {xpForLevel} from '../../v2/progression.js'
import {soloInputs,enqueue} from '../../v2/gameplay-clock.js'
import {writeFileSync} from 'node:fs'
globalThis.localStorage={getItem(){return null},setItem(){},removeItem(){}}
let seed=1974
Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
const result={thresholds:[2,5,10,20,50,99].map(l=>[l,xpForLevel(l)])}
for(const mode of ['solo','realm']){
 const realm=mode==='realm'?new Realm(null,()=>false,{encounters:true}):null,g=realm?realm.join('qa','Tester'):soloGame(),h=g.hero
 const step=s=>realm?realm.step(s):g.update(s)
 const row=result[mode]={}
 step(.6)
 const dist=(a,x=.5,z=-2.5)=>Math.hypot(a.x-x,a.z-z)
 function census(g){
  const living=g.rivals.filter(a=>a.hp>0&&!a.dormant&&a.z<0&&!a.upper&&!a.mineSlot&&!a.boss&&!a.catchOwner&&a.species).sort((a,b)=>dist(a)-dist(b))
  const nearest=a=>a&&[a.name,a.level,a.x,a.z,+dist(a).toFixed(1)]
  return {roster:g.rivals.length,activeNear:g.rivals.filter(a=>!a.dormant&&dist(a)<30).length,eligible:living.filter(a=>a.level<=4&&dist(a)<=29).length,nearest:living.slice(0,3).map(nearest),nearestLow:living.filter(a=>a.level<=4).slice(0,3).map(nearest)}
 }
 row.gate=census(g)
 const pos={x:h.x,z:h.z}
 Object.assign(h,{x:30.5,z:11.5})
 row.kit=[g.claimKit(),{...h.equipped},g.food,g.bag.filter(i=>i==='arrow').length,g.bag.filter(i=>i==='rune').length]
 h.bag=[];g.gold=0
 row.restock={secondKit:g.claimKit(),buyFoodNoGold:g.buy('food',1),items:g.bag.length,canMelee:h.equipped.weapon}
 Object.assign(h,pos)
 row.damage=[]
 for(const [style,stance,rolled] of [['melee','balanced',3],['melee','accurate',3],['melee','aggressive',3],['melee','defensive',3],['ranged','accurate',3],['magic','accurate',3],['melee','balanced',0]]){
  const old={...g.skillXP},enemy=actor('dummy','Training dummy',h.x+1,h.z,100)
  enemy.hp=100;enemy.maxHp=100
  g.resolveStrike({a:h,b:enemy,style,stance,rolled,duel:false})
  row.damage.push({style,stance,rolled,dealt:100-enemy.hp,xp:Object.fromEntries(Object.entries(g.skillXP).filter(([k,v])=>v!==old[k]).map(([k,v])=>[k,(v-old[k])/12]))})
 }
 h.hp=h.maxHp-5;h.cd=0;h.bag=['roastMeat1'];h.mealDelay=0;row.roast=[h.hp,h.maxHp,g.use(0),h.hp,h.bag.length]
 if(!realm)soloInputs(g,ITEMS)
 const send=()=>realm?enqueue(g,'eat',()=>g.eat(),(g.worldTick??0)+1):g.eat()
 row.timing=[]
 for(const offset of [100,550]){
  step(1.2);step(1.2)
  Object.assign(h,{hp:1,maxHp:10,cd:0,mealDelay:0,bag:['food','grilledFish1']})
  const start=g.worldTick
  step(offset/1000);send();step(.100);send()
  step((1200-offset-100)/1000)
  row.timing.push({offset,gap:100,elapsedTicks:g.worldTick-start,hp:h.hp,remaining:[...g.bag]})
 }
}
console.log(JSON.stringify(result,null,0))
writeFileSync(process.env.A+'/mechanics.json',JSON.stringify(result))

