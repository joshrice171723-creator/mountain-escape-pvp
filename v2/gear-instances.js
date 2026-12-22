import {parseModifiers,modifierDescription} from './gear-modifiers.js'
import {PACK_SIZE} from './pack-size.js'
import {levelForXP} from './resource-xp.js'
let ITEMS
export const gemFamilies=Object.freeze(['Ruby','Sapphire','Emerald','Diamond','Amethyst','Topaz','Onyx','Bloodstone','Aquamarine','Fire opal'])
const defaultFamily=item=>item.slot!=='weapon'?3:item.style==='magic'?1:item.style==='ranged'?2:0

const slots=new Set(['weapon','shield','armor','helm','legs','gloves','boots','cape','ring','ring2','necklace'])
// The containing inventory owns the instance. No account identity travels in a trade.
const encoded=/^([a-zA-Z0-9_-]{1,64})~([0-6])~([1-9][0-9]{0,8})~([a-f0-9]{32})(?:~([01])([0-6]{0,4})(?:~([0-9]{1,4}))?)?$/
function parse(id){
  if(typeof id!=='string'||id.length>120||!id.includes('~'))return null
  const marker=id.indexOf('~m')
  const modifierSuffix=marker<0?'':id.slice(marker)
  if(modifierSuffix&&!parseModifiers(modifierSuffix))return null
  const m=encoded.exec(marker<0?id:id.slice(0,marker))
  if(!m||m[7]&&m[7].length!==m[6].length)return null
  return {modifierSuffix,baseId:m[1],grade:Number(m[2]),revision:Number(m[3]),instanceId:m[4],fitted:m[5]==='1',gems:Array.from(m[6]||'',Number),familyIds:m[7]?Array.from(m[7],Number):null}
}
export const baseItemId=id=>parse(id)?.baseId??id
function socketLimits(base,fitted){
  const level=base.requirement?.level||1
  const limit=base.twoHanded?4:({armor:3,weapon:2,helm:2,legs:2,shield:2,necklace:2}[base.slot]||1)
  const cap=Math.min(limit,level<20?0:level<40?1:level<60?2:level<99?3:4)
  return {level,cap,capacity:Math.max(0,cap-Number(!fitted)),cost:Math.ceil(base.price/10)}
}
export function socketInfo(g,slot){
  const id=g.hero?.equipped?.[slot],item=ITEMS[id]
  if(!slots.has(slot)||!item)return null
  const {gems=[],fitted=false,revision=0}=item
  return {...socketLimits(item,fitted),gems,fitted,revision,families:(item.familyIds||[]).map(i=>gemFamilies[i])}
}
function resolve(target,id){
  const record=parse(id)
  if(!record||!Object.hasOwn(target,record.baseId))return
  const base=target[record.baseId]
  if(!slots.has(base.slot)||base.stackable)return
  const limits=socketLimits(base,record.fitted)
  if(record.gems.length>limits.capacity||record.fitted&&!limits.cap||!record.grade&&!limits.capacity&&!record.modifierSuffix)return
  record.familyIds??=record.gems.map(()=>defaultFamily(base))
  const detail=(record.grade?' +'+record.grade:'')+(record.fitted||record.gems.length?' ['+record.gems.map(n=>n+1).join(',')+'/'+limits.capacity+']':'')
  return {...base,...record,...limits,schemaVersion:1,stackable:false,monsterOnly:true,enchantGrade:record.grade,
    name:base.name+detail,desc:base.desc+modifierDescription(record.modifierSuffix)+(record.grade?' Enchantment +'+record.grade+'.':'')+(record.gems.length?' Gem ratings '+record.gems.map((n,i)=>gemFamilies[record.familyIds[i]]+' '+(n+1)).join(', ')+'.':'')}
}
// Virtual entries stay out of shop, loot and item-registration enumerations.
export function instanceCatalog(items){
  const catalog=new Proxy(items,{
    get(target,key,receiver){
      if(typeof key==='string'&&key.includes('~'))return resolve(target,key)
      return Reflect.get(target,key,receiver)
    },
    getOwnPropertyDescriptor(target,key){
      const descriptor=Reflect.getOwnPropertyDescriptor(target,key)
      if(descriptor)return descriptor
      const value=resolve(target,key)
      if(value)return {value,enumerable:false,configurable:true,writable:false}
    },
    has(target,key){return Reflect.has(target,key)||!!resolve(target,key)}
  })
  ITEMS??=catalog
  return catalog
}
export function equippedEnchant(g,slot){
  const id=g.hero?.equipped?.[slot]
  return slots.has(slot)&&ITEMS[id]?.enchantGrade?parse(id):null
}
export function legalSockets(equipped){
  const counts=Array(70).fill(0)
  let total=0,cores=0
  for(const id of Object.values(equipped)){
    if(typeof id!=='string'||!id.includes('~'))continue
    const item=ITEMS[id]
    if(!item)return false
    if(parseModifiers(item.modifierSuffix)?.core>=0&&++cores>2)return false
    for(const [i,grade] of item.gems.entries())if(++counts[item.familyIds[i]*7+grade]>4||++total>18)return false
  }
  return true
}
export function uniqueInstances(...lists){
  const seen=new Set()
  if(lists.some(list=>list!=null&&!Array.isArray(list)))return false
  for(const list of lists)for(const id of list||[]){
    if(typeof id!=='string'||!id.includes('~'))continue
    const record=parse(id)
    if(!record||!ITEMS[id]||seen.has(record.instanceId))return false
    seen.add(record.instanceId)
  }
  return true
}
export function applyEnchantBonuses(owner,a,active){
  let guard=0
  const stones=gemFamilies.map(()=>[])
  for(const [slot,id] of Object.entries(active)){
    const item=ITEMS[id]
    if(!item?.instanceId)continue
    if(slot==='weapon')a.gearPower+=item.enchantGrade
    else guard+=item.enchantGrade
    item.gems.forEach((grade,i)=>stones[item.familyIds[i]].push(grade+1))
  }
  // Apply diminishing returns independently and round once at the final stat precision.
  const ratings=stones.map(group=>group.sort((x,y)=>y-x).slice(0,4).reduce((n,q,i)=>n+q*(1-i*.25),0))
  const [ruby,sapphire,emerald,diamond,amethyst,topaz,onyx,bloodstone,aquamarine,opal]=ratings
  a.gearPower+=Math.round(a.style==='magic'?sapphire:a.style==='ranged'?emerald:ruby)
  guard+=Math.round(diamond)
  const j=a.jewels??={}
  for(const [key,value] of Object.entries({healing:amethyst*.004,accuracy:Math.round(topaz),critMultiplier:onyx*.005,
    foodBonus:Math.round(bloodstone*2),runDrain:-aquamarine*.005,armorIgnore:opal*.004})){
    if(value)j[key]=(j[key]||0)+value
  }
  if(guard){
    a.defence+=guard
    for(const type of Object.keys(a.resistances))a.resistances[type]+=guard
  }
}
export function applyScroll(g,action,scroll,slot,expected,revision){
  const worn=g.hero.equipped
  if(!slots.has(slot)||!Object.hasOwn(worn,slot)||worn[slot]!==expected)return false
  const item=ITEMS[expected],old=equippedEnchant(g,slot)
  if(!item||item.stackable||!(item.slot===slot||slot==='ring2'&&item.slot==='ring'||slot==='shield'&&item.offhand))return false
  const info=socketInfo(g,slot)
  if(info.revision!==revision||revision>=999999999)return false
  if(!uniqueInstances(Object.values(worn),g.bag,g.stash,...(g.loot||[]).map(p=>p.items)))return false
  const fail=msg=>{g.log(msg);return false}
  const gems=info.gems.slice(),families=(item.familyIds||[]).slice()
  let grade=old?.grade||0,fitted=info.fitted,refund='',cost=0
  if(action==='apply'||action==='replace'){
    if(action!==(old?'replace':'apply')||!/^enchantScroll[1-6]$/.test(scroll))return false
    grade=Number(scroll.at(-1))
    if(old?.grade===grade)return fail('That enchantment is already active.')
  }else{
    if(!g.bag.includes('toolBox'))return fail('Bring a Tool Box.')
    if(action==='fit'){
      if(scroll!=='ironBar'||!info.cap||fitted)return false
      if(levelForXP(g.smithXP||0)<info.level)return fail('Smithing level '+info.level+' needed.')
      fitted=true
    }else if(action==='socket'){
      const match=/^(jewelGem[0-6])(?::([0-9]))?$/.exec(scroll)
      if(!match||gems.length>=info.capacity)return false
      scroll=match[1]
      gems.push(Number(scroll.at(-1)))
      families.push(match[2]===undefined?defaultFamily(item):Number(match[2]))
    }else if(action==='extract'){
      if(!/^[0-3]$/.test(scroll)||Number(scroll)>=gems.length)return false
      if(g.usedSlots(g.bag)>=PACK_SIZE)return fail('Free one pack slot for the gem.')
      cost=info.cost
      if(g.gold<cost)return fail('Extraction costs '+cost+' gold.')
      families.splice(Number(scroll),1)
      refund='jewelGem'+gems.splice(Number(scroll),1)[0]
    }else return false
  }
  const i=g.bag.indexOf(scroll)
  if(!refund&&i<0)return false
  const instance=item.instanceId??crypto.randomUUID().replaceAll('-','')
  const suffix=fitted||gems.length||!grade?'~'+Number(fitted)+gems.join('')+(families.length?'~'+families.join(''):''):''
  const id=[baseItemId(expected),grade,revision+1,instance].join('~')+suffix+(item.modifierSuffix||'')
  if(!ITEMS[id])return false
  if(!legalSockets({...worn,[slot]:id}))return fail('Use up to four identical stones and 18 stones in total.')
  // Only mutate after checking ownership, materials, revision and space.
  worn[slot]=id
  if(refund){g.bag.push(refund);g.gold-=cost}
  else g.bag.splice(i,1)
  try{g.stats()}catch(error){
    worn[slot]=expected
    if(refund){g.bag.pop();g.gold+=cost}
    else g.bag.splice(i,0,scroll)
    throw error
  }
  g.log('Updated '+ITEMS[id].name+'.')
  return true
}
