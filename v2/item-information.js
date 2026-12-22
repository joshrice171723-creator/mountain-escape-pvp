import {ITEMS} from './game.js'
import {transferable} from './gear-transfer.js'
import {forgeRecipes,miningNodes} from './mining.js'
import {logGrades} from './woodland.js'
import {tradePrice,shopBasis} from './market.js'
import {compareGear} from './gear-compare.js'

const raw=new Map()
for(const r of miningNodes)raw.set(r.ore,Math.min(raw.get(r.ore)??99,r.level))
const timber=new Map(logGrades.map(r=>[r.id,r.level]))
const forged=new Map(forgeRecipes.map(r=>[r.id,r]))
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')

// Some resources share the monsterOnly flag with rare equipment. It excludes
// fresh retail stock, but does not say how the player acquired the item.
export function itemOrigin(id){
  const item=ITEMS[id]
  if(!item)return ''
  if(item.instanceId)return 'Modified gear'
  if(raw.has(id))return 'Mining '+raw.get(id)+' · Mine at a rock'
  if(timber.has(id))return 'Woodcutting '+timber.get(id)+' · Cut with a hatchet'
  const recipe=forged.get(id)
  if(recipe)return 'Smithing '+recipe.level+' · '+recipe.needs
  if(id==='rawFish6')return 'Fishing 38 · Deep Ledger'
  if(id==='rawFish7')return 'Fishing 54 · Nightfall depths'
  if(/^rawFish[1-5]$/.test(id))return 'Fishing · Cast at a fishing bank'
  if(/^(grilledFish|roastMeat)[1-7]$/.test(id))return 'Cooking · Use a campfire'
  return [item.rarity,item.monsterOnly?'Outside regular shop stock':''].filter(Boolean).join(' · ')
}
// Explain what the item does. The exchange only knows current asks.
export function itemUse(id){
  const item=ITEMS[id]
  if(!item)return ''
  const {slot,stats}=item
  if(slot==='bones')return '+'+stats['Prayer XP']+' Prayer XP'
  if(slot==='food')return (item.quick?'Quick bite · ':'')+'+'+stats.Healing+' HP'
  if(slot==='weapon'){
    const power=item.style==='magic'?'Spell +'+stats['Spell damage %']+'%':item.style==='ranged'?(stats.Power?'Frame +'+stats.Power+' · ':'')+item.ammo+'s up to +'+item.ammoCap:'Power '+stats.Power
    return [item.type,power,'Aim '+stats.Accuracy,stats['Seconds per hit']+'s'].join(' · ')
  }
  if(slot==='ammo')return item.desc
  if(raw.has(id))return id==='coal'?'Fuel for smelting':id==='wyrmOre'?'Dragonsteel bars':'Smelting · Smithing'
  if(id.endsWith('Bar'))return 'Forge equipment'
  if(timber.has(id))return 'Fletching · Firemaking'
  if(/^rawFish|^rawMeat/.test(id))return 'Cooking'
  const traits=Object.entries(stats||{}).filter(([key,n])=>n&&/^(Defence|.* power|.* aim|Ammo recovery %)$/.test(key))
  if(traits.length)return traits.map(([key,n])=>key==='Ammo recovery %'?'Ammo saved '+n+'%':key+' +'+n).join(' · ')
  return item.desc||slot
}
export const itemUseHtml=id=>safe(itemUse(id))
export function saleValue(id){
  const item=ITEMS[id]
  if(!item||!transferable(id))return 'Cannot sell'
  if(!(shopBasis(id)>0))return 'No shop offer'
  const lot=Math.ceil(4/shopBasis(id))
  if(!transferable(id,lot))return 'Cannot sell'
  return tradePrice('sell',id,lot).toLocaleString('en-US')+' gold '+(lot===1?'each':'for '+lot)
}
export function compareCard(game,id){
  const data=compareGear(game,id)
  if(!data)return ''
  const {changes,replaces,note}=data
  const slots=replaces.map(key=>ITEMS[key]?.name).filter(Boolean)
  const heading=slots.length?'Replaces '+slots.join(' + '):changes.length?'After equipping':'Equip check'
  const rows=changes.map(({label,before,after,better})=>{
    const marker=better===true?'gain':better===false?'loss':'neutral'
    return '<div class="'+marker+'"><span>'+safe(label)+'</span><span>'+safe(before)+'</span><span>→</span><b>'+safe(after)+'</b></div>'
  })
  return '<div class="gear-delta"><strong>'+safe(heading)+'</strong>'+rows.join('')+
    (note?'<small>'+safe(note)+'</small>':'')+'</div>'
}
