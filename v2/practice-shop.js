import {PACK_SIZE} from './pack-size.js'
import {mealTarget,restockFood} from './npc-shop.js'
import {ITEMS} from './game.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const gear=id=>ITEMS[id].requirement && ITEMS[id].slot!=='potion'
function score(id,style){
  if(!id)return 0
  const {stats,slot}=ITEMS[id]
  const power=stats[style[0].toUpperCase()+style.slice(1)+' power']||0
  return slot==='weapon'?(stats.Power+(stats.Accuracy||0)*.5)/(stats['Seconds per hit']||2.4)
    :(stats.Defence||0)+power+(ITEMS[id].aimByStyle?.[style]||0)
}

function bestUpgrade(g,ids,buy){
  let best,gain=0
  const style=g.hero.style
  for(const id of ids){
    const item=ITEMS[id],{slot,requirement:r}=item
    if(!gear(id)||buy&&item.price>g.gold||r.level>g.levels[r.skill]+g.points)continue
    if(slot==='weapon'&&(item.style!==style||item.twoHanded&&g.equipped.shield))continue
    if(slot==='shield'&&ITEMS[g.equipped.weapon]?.twoHanded)continue
    const delta=score(id,style)-score(g.equipped[slot],style)
    if(delta>gain){best=id;gain=delta}
  }
  return best
}

function wear(g,id){
  const {skill,level}=ITEMS[id].requirement
  while(g.levels[skill]<level&&g.points)g.train(skill)
  return g.use(g.bag.indexOf(id))
}

export function manageGear(bot,leader){
  const {g}=bot,h=g.hero
  if(g.travelers.includes(g.goal)&&(leader||distance(h,g.goal)>8))g.target(null)
  for(let id;(id=bestUpgrade(g,new Set(g.bag),false));)if(!wear(g,id))break
  const bones=g.bag.findIndex(id=>ITEMS[id]?.slot==='bones')
  if(bones>=0&&g.trainedLevel('prayer')<99)g.use(bones)
  const urgent=g.food<=1||g.usedSlots(g.bag)>=15
  const canShop=g.atShop||(!leader&&!g.combatTimer&&g.area==='wild'&&
    (distance(h,g.merchant)<17||g.travelers.some(t=>distance(h,t)<=7)))
  const pile=!(urgent&&canShop&&(g.gold>=ITEMS.food.price||g.bag.some(gear)))&&g.visibleLoot.find(p=>p.ownerId===h.id&&distance(h,p)<=10&&
    (!leader||distance(leader,p)<=3&&distance(h,leader)<=4)&&
    (p.gold||g.usedSlots(g.bag)<PACK_SIZE||p.items.some(id=>ITEMS[id].stackable&&g.bag.includes(id))))
  if(pile){
    if(g.goal!==pile)g.takeAll(pile.id)
    return true
  }
  if((bot.shopDelay-=.5)>0)return false
  const extras=g.bag.filter(gear)
  const sellStacks=new Set(g.bag.filter(id=>ITEMS[id].stackable&&!bot.reserves.has(id)&&ITEMS[id].style!==h.style))
  for(const id of bot.reserves){
    const i=extras.indexOf(id)
    if(i>=0)extras.splice(i,1)
  }
  if(!extras.length&&!sellStacks.size&&!g.gold)return false
  if(g.atShop){
    for(const id of extras)g.marketService?.sell(g,id)
    for(const id of sellStacks)g.marketService?.sell(g,id,g.bag.filter(x=>x===id).length)
    restockFood(g,g.marketService)
    if(g.usedSlots(g.bag)<PACK_SIZE){
      const id=bestUpgrade(g,g.shopItems,true)
      if(id&&g.buy(id))wear(g,id)
    }
    bot.shopDelay=5
  }else if(!leader&&!g.goal&&!g.combatTimer&&g.area==='wild'){
    const trader=g.travelers.find(a=>distance(h,a)<=7)
    if((extras.length||sellStacks.size||g.food<mealTarget&&g.gold>=ITEMS.food.price||bestUpgrade(g,g.shopItems,true))&&(trader||distance(h,g.merchant)<17)){
      if(trader)g.visitTraveler(trader.id)
      else g.shop()
      bot.shopDelay=2
      return true
    }
  }
  return false
}


import {nextBuildSkill} from './fighter-build.js'
import {earnedPoints} from './progression.js'
export function spendPracticePoints(g){
  while(g.points&&g.hero.hp>0){
    const skill=nextBuildSkill(g.hero.style,g.levels,earnedPoints(g.xp)-g.points,g.hero.variant)
    if(!skill)break
    const before=g.points
    g.train(skill)
    if(before===g.points)break
  }
}
