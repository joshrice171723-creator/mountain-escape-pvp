import {PACK_SIZE} from './pack-size.js'
import {applyScroll} from './gear-instances.js'
export {gemFamilies,legalSockets,socketInfo,equippedEnchant,baseItemId,instanceCatalog,applyEnchantBonuses,uniqueInstances} from './gear-instances.js'
import {MAX_XP,levelForXP} from './resource-xp.js'
import {miningForges} from './mining.js'
import {clearLine} from './navigation.js'

export function enchantingData(s){
  const xp=s?.enchantXP
  const salvageRevision=Number.isSafeInteger(s?.salvageRevision)&&s.salvageRevision>=0?s.salvageRevision:0
  return {salvageRevision,enchantXP:Number.isSafeInteger(xp)?Math.max(0,Math.min(MAX_XP,xp)):0}
}
const recipes=[]
const names={logs:'Logs',rune:'Air rune'}
function add(id,name,level,xp,inputs,desc){
  names[id]=name
  recipes.push({id,name,level,xp,inputs,desc})
}
add('focusRod','Focus rod',1,0,{logs:1,rune:1},'Keep in your pack to prepare and enchant scrolls.')
for(const [index,[level,xp,quality]] of [[15,24,'Cut'],[30,42,'Polished'],[50,75,'Flawless'],[70,115,'Pristine'],[85,150,'Radiant'],[99,200,'Perfect']].entries()){
  const grade=index+1,blank='blankScroll'+grade,dust='enchantDust'+grade
  const log=['logs','logs5','logs15','logs30','logs50','logs75'][index]
  names[log]=['Logs','Knotty logs','Seasoned logs','Dense logs','Heartwood logs','Ancient logs'][index]
  const gem='jewelGem'+grade
  names[gem]=quality+' gem'
  const preparation=index?level:1
  const prep=[12,28,52,90,125,155][index]
  add(blank,quality+' blank scroll',preparation,prep,{[log]:1},'Use with dust of the same grade.')
  add(dust,quality+' dust',preparation,prep,{[gem]:1},'Salvaged from a gem of the same grade.')
  add('enchantScroll'+grade,quality+' enchantment scroll',level,xp*(grade+1),{[blank]:1,[dust]:grade+1},'Apply at a forge altar. Weapons gain power. Other equipment gains defence.')
}
add('salvageEssence','Salvage essence',1,0,{enchantDust1:4},'Refine four Cut dust into one essence.')
add('salvageShard','Salvage shard',1,0,{salvageEssence:4},'Refine four essences into one shard.')
// Alternate scroll inputs consume refined material without reversing the upgrade chain.
for(const [grade,material] of [[3,'salvageEssence'],[6,'salvageShard']]){
  const scroll=recipes.find(row=>row.id==='enchantScroll'+grade)
  recipes.push({...scroll,id:'refineScroll'+grade,output:scroll.id,name:scroll.name+' from '+names[material].toLowerCase(),
    inputs:{['blankScroll'+grade]:1,[material]:1},xp:0})
}
let catalog
export function registerEnchanting(item,items){
  catalog=items
  for(const r of recipes)if(!r.output)item(r.id,r.name,1,'raw',r.id==='focusRod'?'staff':r.id.startsWith('enchantDust')?'ore':'rune',r.desc,1,null,{},{monsterOnly:true,requirement:null})
}
export function enchantingRecipes(g){
  const counts=new Map()
  for(const id of g.bag||[])counts.set(id,(counts.get(id)||0)+1)
  return recipes.map(({id,name,level,xp,inputs})=>{
    const entries=Object.entries(inputs)
    const needs=entries.map(([key,n])=>names[key]+' '+(counts.get(key)||0)+'/'+n).join(' + ')
    const available=entries.every(([key,n])=>counts.get(key)>=n)
    return {id,name,level,xp,needs,available}
  })
}
// Only plain material-series gear has an unambiguous salvage value. Plain IDs
// have no per-drop rarity, so use the material access level for these returns.
const standard=/^(?:sword|bow|shortBow|crossbow|heavyCrossbow|staff|dagger|shortSword|greatSword|greataxe|hatchet|squareShield|roundShield|helm|shield|armor|medHelm|fullHelm|plate|chain|legs|boots|gloves|cape)(?:[1-9]|1[0-2])$/
export function salvageOptions(g){
  if(!catalog||g.shortcutBusy?.()||g.inDuel?.()||g.social?.trade||g.social?.duel||g.escrow)return []
  return g.bag.flatMap((id,index)=>{
    if(!standard.test(id))return []
    const item=catalog[id]
    if(!item||item.stackable||item.bound||item.binding||item.quest||item.questItem||item.locked||item.instanceId||
      g.lockedItems?.includes?.(id)||g.lockedItems?.has?.(id)||g.lockedSlots?.includes?.(index)||g.lockedSlots?.has?.(index))return []
    const level=item.requirement?.level||1
    const rarity=item.rarity?.toLowerCase()||(level>=90?'epic':level>=70?'rare':'ordinary')
    const output=rarity==='epic'?'salvageShard':rarity==='rare'?'salvageEssence':'enchantDust1'
    return [{id,index,name:item.name,output,count:output==='enchantDust1'?2:1,outputName:names[output]}]
  })
}
function salvage(g,id,index,confirmation,revision){
  const current=enchantingData(g).salvageRevision
  if(confirmation!=='destroy'||revision!==current||current>=Number.MAX_SAFE_INTEGER||
    !Number.isSafeInteger(index)||index<0||g.bag[index]!==id||!g.bag.includes('focusRod'))return false
  const row=salvageOptions(g).find(r=>r.index===index&&r.id===id)
  if(!row)return false
  if(g.usedSlots(g.bag)+row.count-1>PACK_SIZE){g.log('Free a pack slot for salvage.');return false}
  g.bag.splice(index,1,...Array(row.count).fill(row.output))
  g.salvageRevision=current+1
  g.log('Salvaged '+row.name+' for '+row.count+' '+row.outputName+'.')
  return true
}
export function enchantCommand(g,action,id,slot,expected,revision){
  const r=recipes.find(r=>r.id===id)
  if(action==='make'?!r:!['salvage','apply','replace','fit','socket','extract'].includes(action))return false
  const fail=msg=>{g.log(msg);return false}
  const h=g.hero
  if(h.moving||h.foe||g.combatTimer>0)return fail('Stand still and leave combat first.')
  if(!miningForges.some(f=>Math.hypot(h.x-f.x,h.z-f.z)<=3.2&&clearLine(h.x,h.z,f.x,f.z)))return fail('Move to the altar at a forge.')
  if(action==='salvage')return salvage(g,id,slot,expected,revision)
  if(action!=='make')return applyScroll(g,action,id,slot,expected,revision)
  const tool=id==='focusRod'?'toolBox':'focusRod'
  if(!g.bag.includes(tool))return fail(tool==='toolBox'?'Bring your Tool Box.':'Bring a focus rod.')
  const {enchantXP}=enchantingData(g)
  if(levelForXP(enchantXP)<r.level)return fail('Enchanting level '+r.level+' needed.')
  const inputs=Object.entries(r.inputs)
  if(inputs.some(([key,n])=>g.bag.filter(k=>k===key).length<n))return fail('Check the ingredients in the Enchanting guide.')
  for(const [key,n] of inputs)for(let i=0;i<n;i++)g.bag.splice(g.bag.indexOf(key),1)
  g.bag.push(r.output||id)
  g.enchantXP=Math.min(MAX_XP,enchantXP+r.xp)
  g.log('Made '+r.name+'.'+(r.xp?' +'+r.xp+' Enchanting XP.':''))
  return true
}
