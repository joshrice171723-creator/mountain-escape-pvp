import {PACK_SIZE} from './pack-size.js'
import {MATERIALS} from './equipment.js'
import {tradePrice} from './market.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const specialty={melee:'Melee power',ranged:'Ranged power',magic:'Magic power'}

// Keep five meals before spending the remaining coins on equipment.
export const mealTarget=5
export function restockFood(g,market){
  while(g.food<mealTarget&&g.usedSlots(g.bag)<PACK_SIZE){
    if(market?.stock.has('food')&&market.buy(g,'food'))continue
    if(!g.buy('food'))break
  }
}
export function rivalTrading(items,slots,compatible,refresh,qualifies){
  const catalog=Object.keys(items).filter(id=>slots.includes(items[id].slot))
  function starter(a,base,tier){
    const {skill,level}=items[base+tier].requirement
    const cap=Math.min(level,a.training.levels[skill])
    return base+MATERIALS.findLast(m=>m.level<=cap).tier
  }
  function score(id,style){
    if(!id)return 0
    const s=items[id].stats
    return (s.Power||0)+(s.Accuracy||0)*.35+(s.Defence||0)+(s[specialty[style]]||0)+(items[id].aimByStyle?.[style]||0)
  }
  function gain(a,id){
    const it=items[id],slot=it.slot
    const r=it.requirement
    if(!slots.includes(slot)||r?.pvp)return 0
    if(r&&!qualifies(it,a.training?.levels??{[r.skill]:a.rank,strength:a.rank}))return 0
    if(slot==='weapon'&&it.style!==(a.training?.style||a.style))return 0
    if(!compatible({...a.equipped,[slot]:id}))return 0
    return score(id,a.style)-score(a.equipped[slot],a.style)
  }
  function equip(a,id){
    if(!id||gain(a,id)<=0)return
    a.equipped[items[id].slot]=id
    refresh(a)
  }
  function surplus(a){
    const counts=new Map()
    for(const id of a.bag){
      const it=items[id]
      if(id==='food'||(it.slot==='ammo'&&it.style===a.style))continue
      counts.set(id,(counts.get(id)||0)+1)
    }
    for(const id of Object.values(a.equipped))counts.set(id,(counts.get(id)||0)-1)
    return [...counts].filter(([id,n])=>n>0&&tradePrice('sell',id,n)>0)
  }
  function needsSupplies(a){
    return !a.species&&a.claimed>0&&a.shopDelay<=0&&(
      (a.gold>=items.food.price&&a.bag.filter(id=>id==='food').length<mealTarget)||surplus(a).length>0)
  }
  function choose(g,a){
    if(a.species||!g.marketService||!a.claimed||a.shopDelay>0)return null
    const near=g.travelers.filter(t=>distance(a.home,t)<=10&&distance(a,t)<=10)
    if(!near.length)return null
    if(!needsSupplies(a)&&!catalog.some(id=>tradePrice('buyResale',id,1)<=a.gold&&gain(a,id)>0&&
      (items[id].price<=a.gold||g.marketService.stock.has(id))))return null
    return near.sort((l,r)=>distance(a,l)-distance(a,r))[0].id
  }
  function visit(g,a,dt){
    const t=g.travelers.find(t=>t.id===a.shopTarget)
    if(!t||!g.marketService||distance(a.home,t)>10){a.shopTarget=null;return false}
    // The same reach, sight and inventory checks as a player, with a separate purse.
    const customer=Object.create(Object.getPrototypeOf(g))
    Object.assign(customer,{hero:a,travelers:[t],gold:a.gold,log(){},save(){}})
    if(!customer.atTraveler){g.step(a,t,2.3,dt);return true}
    const market=g.marketService
    function sell(){
      for(const [id,n] of surplus(a))market.sell(customer,id,n)
    }
    // Recover the weapon put away when ammunition ran out before selling surplus.
    if(!a.equipped.weapon)for(const id of a.bag)if(items[id].slot==='weapon')equip(a,id)
    sell()
    market.expire()
    restockFood(customer,market)
    function ammoFor(id){
      const weapon=items[id]
      if(!weapon||weapon.slot!=='weapon')return null
      return weapon.style==='ranged'?(weapon.ammo||'arrow'):weapon.style==='magic'?'rune':null
    }
    function refill(){
      const ammo=ammoFor(a.equipped.weapon)
      if(ammo&&a.bag.filter(id=>id===ammo).length<5){
        for(let n=a.bag.filter(id=>id===ammo).length;n<12&&customer.gold>=items[ammo].price;n++)if(!customer.buy(ammo))break
        if(ammo==='rune'&&!a.bag.includes('voidRune')&&!a.bag.includes('fireRune'))a.spell='spark'
      }
    }
    refill()
    let best=null,value=0,cost=Infinity
    for(const id of customer.shopItems){
      const price=market.stock.has(id)?tradePrice('buyResale',id,1):items[id].price
      const ammo=ammoFor(id)
      const reserve=ammo?Math.max(0,5-a.bag.filter(item=>item===ammo).length)*items[ammo].price:0
      if(price+reserve>customer.gold)continue
      const improvement=gain(a,id)
      if(improvement<=0)continue
      const priority=!a.equipped.weapon&&items[id].slot==='weapon'
      const bestPriority=!a.equipped.weapon&&items[best]?.slot==='weapon'
      if(priority!==bestPriority?priority:improvement>value||improvement===value&&price<cost){
        best=id;value=improvement;cost=price
      }
    }
    if(best&&(market.stock.has(best)?market.buy(customer,best):customer.buy(best))){
      equip(a,best)
      sell()
      refill()
    }
    a.gold=customer.gold
    a.shopTarget=null
    a.shopDelay=6
    return true
  }
  return {starter,equip,choose,visit,needsSupplies}
}
