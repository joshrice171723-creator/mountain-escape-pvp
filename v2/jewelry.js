import {levelForXP,MAX_XP} from './resource-xp.js'
import {gemFamilies} from './gear-instances.js'
import {miningForges} from './mining.js'
import {clearLine} from './navigation.js'

const grades=[
  [1,12,'Chipped','ironOre'],[15,28,'Cut','coal'],[30,60,'Polished','mithrilOre'],
  [50,110,'Flawless','adamantOre'],[70,175,'Pristine','runiteOre'],
  [85,230,'Radiant','obsidianShard'],[99,320,'Perfect','wyrmOre']
]
const pieces={
  pursuitRing:[0,{runDrain:-.08},'Run drain −8%.'],
  recoveryRing:[1,{energyRecovery:.10},'Energy recovery +10%.'],
  fortificationRing:[2,{armor:.05},'Armor +5%.'],
  precisionRing:[3,{crit:.02},'Critical chance +2 points.'],
  berserkerRing:[4,{physicalPower:4},'Physical power +4.'],
  vitalityRing:[5,{foodBonus:15},'Food restores 15% more health.'],
  siphoningRing:[6,{leech:.03},'Recover 3% of direct damage dealt.'],
  titanNecklace:[1,{heavyDamage:.08,accuracy:-6},'Heavy damage +8%, accuracy −6.'],
  mountainNecklace:[2,{armor:.10,weight:4},'Armor +10%, weight +4.'],
  lifebinderNecklace:[3,{healing:.12,damage:-.08},'Healing +12%, damage −8%.'],
  furyNecklace:[5,{power:3},'All power +3.']
}
const label=id=>id.replace(/([A-Z])/g,' $1').toLowerCase().replace(/^./,c=>c.toUpperCase())
// Higher grades require scarcer ore. The family roll stays uniform.
const stonePools=new Map()
const poolLabel=gemFamilies.join(', ')+' · 10% each'
const recipes=[]
function recipe(id,name,i,materials,xp=grades[i][1]){
  const needs=Object.entries(materials).map(([key,n])=>n+' '+(names[key]||label(key))).join(' + ')
  recipes.push({id,name,level:grades[i][0],xp,materials,needs})
  names[id]=name
}
const names={}
recipe('jewelWire','Wire',0,{ironBar:1},4)
for(const [i,[,,quality,ore]] of grades.entries()){
  const stone='uncutStone'+i,gem='jewelGem'+i
  recipe(stone,'Prospect '+quality.toLowerCase()+' stone',i,{[ore]:[5,4,3,2,2,1,1][i]},Math.round(grades[i][1]*.45))
  const pool=gemFamilies.map((family,n)=>stone+'_'+n)
  pool.forEach((key,n)=>{names[key]=quality+' uncut '+gemFamilies[n]})
  stonePools.set(stone,pool)
  names[stone]=quality+' uncut stone'
  recipe(gem,quality+' gem',i,{[stone]:1})
  for(const [id,[grade]] of Object.entries(pieces)){
    if(i===grade)recipe(id,label(id),i,{jewelWire:id.endsWith('Ring')?1:2,[gem]:1})
  }
}
export function registerJewelry(item){
  for(const pool of stonePools.values())for(const key of pool)
    item(key,names[key],1,'raw','ore','Cut at a forge bench into a gem of this grade.',1,null,{},{monsterOnly:true,requirement:null})
  for(const {id,name} of recipes){
    const piece=pieces[id],slot=piece?id.endsWith('Ring')?'ring':'necklace':'raw'
    item(id,names[id]??name,piece?10+piece[0]*5:1,slot,piece?slot:'ore',piece?.[2]||'Use at a forge bench.',1,null,{},
      {requirement:null,monsterOnly:true,...(piece?{family:id}:{})})
  }
}
export function jewelryEffects(equipped={}){
  const out={physicalPower:0,crit:0,armor:0,foodBonus:0,runDrain:0,leech:0,energyRecovery:0,heavyDamage:0,accuracy:0,weight:0,damage:0,healing:0,power:0}
  for(const id of new Set([equipped.ring,equipped.ring2,equipped.necklace])){
    if(!Object.hasOwn(pieces,id))continue
    for(const [key,value] of Object.entries(pieces[id][1]))out[key]+=value
  }
  return out
}
const atBench=g=>miningForges.some(f=>Math.hypot(g.hero.x-f.x,g.hero.z-f.z)<=3.2&&clearLine(g.hero.x,g.hero.z,f.x,f.z))
// Preserve legacy grade-only stones. Cutting feeds the existing grade-based
// jewelry, enchanting and socket systems, which choose family at application.
const matches=(key,id)=>key===id||stonePools.get(id)?.includes(key)
const hasMaterials=(bag,r)=>Object.entries(r.materials).every(([id,n])=>bag.filter(k=>matches(k,id)).length>=n)
// Partial network updates omit recipe tables. Derive availability from the live pack.
export function jewelryRecipes(g,showCounts=false){
  const level=levelForXP(g.jewelXP||0)
  const counts=new Map()
  for(const id of g.bag||[])counts.set(id,(counts.get(id)||0)+1)
  for(const [id,pool] of stonePools){
    for(const key of pool)if(counts.has(key))counts.set(id,(counts.get(id)||0)+counts.get(key))
  }
  return recipes.map(({materials,...r})=>{
    const inputs=Object.entries(materials)
    const available=level>=r.level&&inputs.every(([id,n])=>(counts.get(id)||0)>=n)
    if(showCounts)r.needs=inputs.map(([id,n])=>(names[id]||label(id))+' '+(counts.get(id)||0)+'/'+n).join(' + ')
    if(stonePools.has(r.id))r.needs+=' · '+poolLabel
    return {...r,available,oreCount:stonePools.has(r.id)?inputs[0][1]:undefined}
  })
}
export function jewelryState(g,full){
  const xp=g.jewelXP||0,level=levelForXP(xp),state={xp,level,atBench:atBench(g)}
  if(full)state.recipes=jewelryRecipes(g)
  return state
}
export function makeJewelry(g,id){
  const r=recipes.find(r=>r.id===id)
  if(!r)return false
  const fail=msg=>{g.log(msg);return false}
  if(g.hero.moving||g.combatTimer>0||g.hero.foe)return fail('Stand still and leave combat first.')
  if(!atBench(g))return fail('Move within 3.2 units of a forge bench.')
  if(!g.bag.includes('toolBox'))return fail('Bring the chisel in your Tool Box.')
  if(levelForXP(g.jewelXP||0)<r.level)return fail('Jewelcrafting level '+r.level+' needed.')
  if(!hasMaterials(g.bag,r))return fail('You need '+r.needs+'.')
  const pool=stonePools.get(id)
  const output=pool?pool[Math.floor((g.resourceRoll??Math.random)()*pool.length)]:id
  if(!output)return false
  for(const [key,n] of Object.entries(r.materials))for(let i=0;i<n;i++)
    g.bag.splice(g.bag.findIndex(entry=>matches(entry,key)),1)
  g.bag.push(output)
  g.jewelXP=Math.min(MAX_XP,(g.jewelXP||0)+r.xp)
  g.log('Made '+names[output]+'.'+(r.xp?' +'+r.xp+' Jewelcrafting XP.':''))
  return true
}
