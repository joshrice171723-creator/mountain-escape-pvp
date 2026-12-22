import {MAX_XP} from './resource-xp.js'
import {fishingSpots as surfaceBanks} from './fishing-spots.js'
import {mineBanks} from './mines.js'
export const fishingSpots=Object.freeze([...surfaceBanks,...mineBanks])
export const rods=[{id:'reed',name:'Reed pole',level:1,cost:0},{id:'ash',name:'Ash rod',level:12,cost:2},{id:'tide',name:'Tide rod',level:40,cost:5}]
export const baits=[{id:'worm',name:'Worms',level:1,cost:0},{id:'shrimp',name:'Shrimp',level:8,cost:1},{id:'blood',name:'Blood bait',level:28,cost:2}]
export function fishingChance(level,rod,bait){
  return .09+.0006*(level-1)+.015*Math.max(0,rods.findIndex(r=>r.id===rod))+.02*Math.max(0,baits.findIndex(b=>b.id===bait))
}
export function fishingData(s){
  const xp=n=>Number.isSafeInteger(n)?Math.max(0,Math.min(n,MAX_XP)):0
  return {fishXP:xp(s.fishXP),cookXP:xp(s.cookXP)}
}
export const fishAwards=[0,20,40,65,95,130],cookAwards=[0,30,60,95,130,165]
export const fishTier=spot=>spot.fishTier??Math.ceil(spot.level/20)
export const catchId=spot=>spot.catchId??'rawFish'+fishTier(spot)
const fishLevels=[0,1,15,30,50,76],meatLevels=[0,8,23,42,64,90]
export const cookingLevel=(tier,rare)=>(rare?meatLevels:fishLevels)[tier]
export const meals=[]
function meal(tier,rare,name,index=tier){
  const raw=(rare?'deepMeat':'rawFish')+index,cooked=(rare?'roastMeat':'grilledFish')+index
  const heal=(rare?[0,8,11,15,18,22]:[0,4,7,10,13,16])[tier],price=rare?48*tier*tier:2*tier
  meals.push({raw,cooked,name,tier,rare,price,heal,level:cookingLevel(tier,rare),xp:Math.round(cookAwards[tier]*(rare?1.5:1))})
}
for(let t=1;t<=5;t++){
  meal(t,false,['','dace','bream','perch','pike','arctic char'][t])
  meal(t,true,['','brook','marsh','reef','abyss','glacial'][t]+' spider')
}
// The two named mine catches are regional variants of their tier. Their
// cooking, spider, healing and fish-oil rules remain identical.
meal(3,false,'slate char',6)
meal(4,false,'umbral eel',7)
export const mealFor=id=>meals.find(r=>r.raw===id)
export function registerFish(item){
  for(const {raw,cooked,tier,rare,name,price,heal,level} of meals){
    const flags={monsterOnly:true,requirement:null}
    item(raw,'Raw '+name,price,'raw',rare?'meat':'rawFish','Cooking '+level+' · Select a campfire.',tier,null,{},{...flags,cookLevel:level})
    item(cooked,(rare?'Roast ':'Grilled ')+name,Math.ceil(price*1.4),'food',rare?'steak':'food','Eat to restore up to '+heal+' health.'+(rare?'':' Quick bite. Eat right after a regular meal.'),tier,null,{Healing:heal},flags)
  }
}

export function landChance(level,required,rod,bait){
  if(level<required)return 0
  const gear=rods.findIndex(r=>r.id===rod)*6+baits.findIndex(b=>b.id===bait)*4
  return Math.min(.98,(56+Math.max(0,gear)+.55*(level-required))/100)
}
export function cookChance(level,tier,rare,gloves){
  if(!cookingLevel(tier,rare)||level<cookingLevel(tier,rare))return 0
  const bonus=gloves?Math.min(12,3+Math.floor(gloves/10)):0
  return Math.min(100,Math.max(10,Math.round(77+bonus-12*(tier-1)-(rare?8:0)+level*.76)))/100
}
export function cookingGloves(g,items){
  const id=g.hero.equipped.gloves
  return id&&g.meetsRequirement(id)?items[id]?.requirement?.level||0:0
}
