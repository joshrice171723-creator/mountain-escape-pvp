import {PACK_SIZE} from './pack-size.js'
import {ITEMS} from './game.js'

// One slot per follower. Keep custody on the leader so a server restart,
// follower death or full bag can never transfer goods to another party.
export function packSnapshot(s,id){
  const leader=s.players.get(id)?.hero
  if(!leader)return []
  const rows=[]
  for(const bot of s.companions){
    const active=s.leaders.get(bot)===leader
    const held=leader.packs?.[bot]
    if(!active&&!held)continue
    const h=s.players.get(bot)?.hero
    const near=!!(h?.hp&&Math.hypot(h.x-leader.x,h.z-leader.z)<=6)
    rows.push({bot,name:h?.name||'Companion',active,near,...held})
  }
  return rows
}

export function returnCargo(leader,bot,gold=leader.gold){
  const held=leader.packs?.[bot]
  if(!held)return false
  const seen=new Set()
  let used=0
  for(const key of leader.bag){
    if(!ITEMS[key].stackable||!seen.has(key))used++
    seen.add(key)
  }
  // A detached slot remains withdraw-only when the backpack is full.
  if(used+Number(gold>0)>=PACK_SIZE&&!(ITEMS[held.id].stackable&&seen.has(held.id)))return false
  leader.bag=leader.bag.concat(Array(held.n).fill(held.id))
  delete leader.packs[bot]
  return true
}

export function packAction(s,g,bot,value){
  const h=g.hero
  if(!s.companions.has(bot)||!h.hp||s.trades.has(h.id))return false
  const slot=packSnapshot(s,h.id).find(row=>row.bot===bot)
  if(!slot)return false
  if(slot.active&&!slot.near){g.log('Move closer to your companion.');return false}
  if(value==='take'){
    if(!slot.id)return false
    if(!returnCargo(h,bot,g.gold)){g.log('Make room in your inventory.');return false}
  }else{
    if(!slot.active||slot.id||!Number.isSafeInteger(value?.index)||g.bag[value.index]!==value.id||!Object.hasOwn(ITEMS,value.id))return false
    const id=value.id
    const n=ITEMS[id].stackable?g.bag.filter(k=>k===id).length:1
    if(n>1000000)return false
    if(n===1)g.bag.splice(value.index,1)
    else h.bag=g.bag.filter(k=>k!==id)
    h.packs??={}
    h.packs[bot]={id,n}
  }
  g.save()
  return true
}
