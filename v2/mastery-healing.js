import {combatDistance,shotClear} from './combat-grid.js'
import {ticks} from './gameplay-clock.js'
import {passiveBonus} from './passive-values.js'
import {collectionBonuses} from './apex-gear.js'
const aidIds=new Set(['P03','P07','P10','SP03','HP03','RP03','THRP','THMP'])
export const healingIds=new Set([...aidIds,'H01','H04','H09','AH01','SH04','DP04','HR04','DP01M','DP03M','DP01','DP06','PM01','PM03','PM04','PM06'])
const effects=new WeakMap()
export const supportStates=new WeakMap()
const durations={P07:6,H01:6,H09:8,DP06:6,PM04:4}
const casts={PM01:1,PM06:2}
export function isCastingHeal(game){
  return effects.get(game.hero)?.some(effect=>effect.cast>0)??false
}
function living(actor){
  return actor.hp>0&&!actor.dead&&actor.shortcutY==null
}
export function reachable(game,b,radius=16){
  const a=game.hero
  if(a===b)return living(a)
  if(!living(b)||!game.actors.includes(b)||!game.sameParty?.(a.id,b.id)||game.isContestant?.(b.id))return false
  if(combatDistance(a,b)>radius||a.towerY!==b.towerY||a.galleryY!==b.galleryY||!!a.upper!==!!b.upper)return false
  return shotClear(a,b)
}
export const injuryOrder=(a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||String(a.id).localeCompare(String(b.id))
export function breakRenewal(actor){
  const list=effects.get(actor)
  if(list)effects.set(actor,list.filter(e=>e.id!=='H09'))
}
function recipients(game,id,target){
  const h=game.hero
  if(!aidIds.has(id)&&!id.startsWith('PM')&&!['DP01M','DP03M'].includes(id))return [h]
  const party=id==='PM06'||id==='P10'
  const allies=game.actors.filter(b=>b!==h&&reachable(game,b,party?8:16)).sort(injuryOrder)
  if(party)return [h,...allies.slice(0,4)]
  if(id==='THRP')return allies.filter(b=>b.hp<b.maxHp*.5).slice(0,2)
  if(id==='RP03'){
    const distance=b=>combatDistance(h,b)
    return allies.filter(b=>b.hp<b.maxHp).sort((a,b)=>distance(a)-distance(b)).slice(0,1)
  }
  const self=id!=='PM03'&&id!=='THMP'
  const first=target==null?(self?h:allies[0]):self&&target===h.id?h:allies.find(b=>b.id===target)
  if(!first||first.hp>=first.maxHp)return []
  if(id!=='PM03')return [first]
  const second=allies.filter(b=>b!==first&&b.hp<b.maxHp).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]
  return second?[first,second]:[first]
}
export function useHealing(game,row,target,power){
  const h=game.hero,id=row.id,bonus=collectionBonuses(game.hero)
  if(!living(h)||game.inDuel()||isCastingHeal(game)||!healingIds.has(id))return false
  const status=supportStates.get(h)
  if((id==='AH01'||id==='SP03')&&!status?.contact||id==='SH04'&&!status?.kill||id==='DP04'&&!status?.block)return false
  if(id==='HR04'&&!game.actors.some(b=>b.foe===h.id&&living(b)&&combatDistance(h,b)<=16&&!shotClear(h,b)))return false
  if(id==='H04'&&h.hp>=h.maxHp*.35)return false
  const targets=recipients(game,id,target)
  const cleanse=id==='DP01'&&h.poison>0
  if(!cleanse&&!targets.some(b=>b.hp<b.maxHp))return false
  const price=Math.ceil(h.maxHp*(id==='THMP'?.08:id==='HP03'?.06:0))
  if(h.hp<=price)return false
  const healing=bonus.healing*(1+(h.jewels?.healing??0))*(1+passiveBonus(h,'grace')/100)
  h.hp-=price
  if(cleanse){h.poison=0;h.poisonTick=0;h.poisonSource=null}
  const cast=ticks(row.cast_s||casts[id]||0)*.6,duration=ticks(durations[id]||0)*.6
  const list=effects.get(h)??[]
  for(const b of targets){
    const total=Math.max(1,Math.round(b.maxHp*power/100*healing*(b===h?bonus.selfHealing:1)))
    if(!cast&&!duration)game.heal(b,total)
    else list.push({id,b,total,cast,duration,elapsed:0,paid:0})
  }
  if(list.length)effects.set(h,list)
  if(cast)h.cd=Math.max(h.cd||0,cast)
  return true
}
export function tickHealing(game,dt){
  const h=game.hero,list=effects.get(h)
  if(!list)return
  if(!living(h)||game.shortcut||game.inDuel()){effects.delete(h);return}
  const pending=list.filter(e=>{
    if(!reachable(game,e.b,e.id==='PM06'?8:16))return false
    if(e.cast>0){
      e.cast-=dt
      if(e.cast>1e-9)return true
      game.heal(e.b,e.total)
      return false
    }
    e.elapsed=Math.min(e.duration,e.elapsed+dt)
    const done=e.elapsed>=e.duration-1e-9
    const due=done?e.total:Math.floor(e.total*e.elapsed/e.duration)
    if(due>e.paid)game.heal(e.b,due-e.paid)
    e.paid=due
    return !done
  })
  if(pending.length)effects.set(h,pending)
  else effects.delete(h)
}
