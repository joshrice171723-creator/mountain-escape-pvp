import {ITEMS} from './game.js'
import {gemFamilies} from './gear-instances.js'
import {modifierDescription} from './gear-modifiers.js'

// An encoded key includes the revision. Count ownership by the stable instance ID
// so two revisions cannot represent two independent transferable objects.
export function transferable(key,n=1){
  if(typeof key!=='string'||!Object.hasOwn(ITEMS,key))return false
  const item=ITEMS[key]
  if(item.bound||item.binding&&item.binding!=='unbound'||item.tradeable===false)return false
  if(!key.includes('~'))return !item.instanceId
  return n===1&&item.schemaVersion===1&&!!item.instanceId&&item.revision>0&&!item.stackable
}

export function transferReady(g,items,{exchange=g.resourceRealm?.exchange,row,escrow}={}){
  const wanted=new Map()
  for(const [key,n] of Object.entries(items)){
    if(!transferable(key,n))return false
    if(!key.includes('~'))continue
    const id=ITEMS[key].instanceId
    if(wanted.has(id))return false
    wanted.set(id,key)
  }
  if(!wanted.size)return true
  const realm=g.resourceRealm
  let ok=true
  const seen=new Set()
  function visit(key,source=false,n=1){
    if(!ok||typeof key!=='string'||!key.includes('~'))return
    const id=ITEMS[key]?.instanceId
    if(!wanted.has(id))return
    if(!source||n!==1||wanted.get(id)!==key||seen.has(id))ok=false
    seen.add(id)
  }
  function scan(list,source=false){for(const key of list??[])visit(key,source)}
  const players=new Set([g,...(realm?.players.values()??[])])
  for(const player of players){
    const h=player.hero,match=realm?.social.duels.active.get(h.id)
    const overlay=match?.overlays.get(h.id)
    scan(player.bag,player===g&&!row&&!escrow)
    scan(player.stash)
    scan(Object.values(h.equipped??{}))
    for(const held of Object.values(h.packs??{}))visit(held.id,false,held.n)
    if(overlay?.kit){scan(overlay.kit.bag);scan(Object.values(overlay.kit.equipped))}
    visit(overlay?.shield)
    const held=match?.escrow.get(h.id)
    if(held)scan(held,held===escrow)
  }
  for(const pile of realm?.sim.loot??g.loot??[])scan(pile.items)
  for(const listing of exchange?.rows.values()??[])visit(listing.key,listing===row,listing.n)
  return ok&&seen.size===wanted.size
}

export function offerName(key){
  const item=ITEMS[key]
  if(!item?.instanceId)return item?.name??key
  const gems=item.gems.map((grade,i)=>gemFamilies[item.familyIds[i]]+' '+(grade+1))
  const details=['Revision '+item.revision,'ID '+item.instanceId.slice(-8)]
  if(item.fitted)details.push('Fitted')
  if(gems.length)details.push(...gems)
  if(item.modifierSuffix)details.push(modifierDescription(item.modifierSuffix).trim())
  return item.name+' · '+details.join(' · ')
}
