import {feedingGround} from './fishing-ground.js'
import {mineLine} from './mines.js'
import {PACK_SIZE} from './pack-size.js'
import {stock} from './resource-stock.js'
const shoals=stock(6,16)
import {ITEMS} from './game.js'
import {levelForXP as level,MAX_XP} from './resource-xp.js'
import {fishAwards,fishTier,catchId,mealFor,landChance,cookChance,cookingGloves,rods,baits,fishingChance,fishingSpots} from './fishing.js'
import {iceAccess} from './ice-access.js'
import {hookMonster,hasCatchMob} from './fishing-encounter.js'
import {nearFire,atFire} from './woodland.js'

const shore=g=>fishingSpots.find(p=>Math.hypot(p.x-g.hero.x,p.z-g.hero.z)<=3.5&&(!p.mine||mineLine(g.hero.x,g.hero.z,p.x,p.z)))
const raw=id=>!!mealFor(id)
const available=g=>!g.hero.moving&&g.hero.hp>0&&!g.hero.galleryY&&!g.inDuel()&&!g.shortcut&&!g.combatTimer&&!g.shortcutBusy?.()&&!hasCatchMob(g)
const free=g=>PACK_SIZE-g.usedSlots(g.bag)
export function fishingState(g){
  const spot=shore(g),j=g.fishJob,rod=g.lastRod||'reed',bait=g.lastBait||'worm',n=level(g.fishXP)
  const next=mealFor(g.bag.find(raw))
  const cookOdds=next?cookChance(level(g.cookXP),next.tier,next.rare,cookingGloves(g,ITEMS)):null
  const empty={}
  for(const site of fishingSpots){
    const seconds=shoals.seconds(g,site)
    if(seconds)empty[site.id]=seconds
  }
  return {waterTick:Math.floor(Date.now()/600),empty,cookOdds,level:n,cooking:level(g.cookXP),rod,bait,chance:spot?.shallow?0:fishingChance(n,rod,bait),spot:spot?.id||null,status:g.fishStatus||'',active:j?.action||false,catchCount:g.caught||0,raw:g.bag.filter(raw).length,rare:g.bag.filter(id=>id.startsWith('deepMeat')).length,free:free(g),canCook:nearFire(g),rods,baits}
}
function stop(g,msg){
  g.fishJob=null
  g.fishStatus=msg
  if(msg)g.log(msg)
  return false
}
export function fishCommand(g,action,id,rodId,baitId){
  if(action==='stop')return stop(g,'Stopped.')
  if(g.fishJob||!['start','cook'].includes(action))return false
  if(!available(g))return stop(g,'Stand still and finish combat first.')
  const spot=shore(g)
  if(spot&&!iceAccess(g,spot.x,spot.z))return false
  if(action==='cook'){
    if(!raw(id)||!g.bag.includes(id))return stop(g,'Choose a raw fish or meat in your bag.')
    const required=mealFor(id).level
    if(level(g.cookXP)<required)return stop(g,'Requires Cooking '+required+'.')
    if(!atFire(g,rodId,baitId))return stop(g,'Move closer to a lit campfire.')
    g.fishJob={action,id,x:rodId,z:baitId,time:1.5-.006*level(g.cookXP)}
    g.fishStatus='Cooking…'
    return true
  }
  const rod=rods.find(r=>r.id===rodId),bait=baits.find(b=>b.id===baitId),n=level(g.fishXP)
  if(!spot||spot.id!==id||!rod||!bait||n<Math.max(spot.level,rod.level,bait.level))return stop(g,'Check the bank, rod and bait requirements.')
  if(free(g)<1)return stop(g,'Free a bag slot first.')
  if(shoals.seconds(g,spot))return stop(g,'This spot is fished out.')
  if(g.gold<rod.cost+bait.cost)return stop(g,'Choose the free reed pole and worms.')
  g.gold-=rod.cost
  g.lastRod=rod.id
  g.lastBait=bait.id
  g.caught=0
  g.fishJob={action,spot,ground:feedingGround(spot,Math.floor(Date.now()/600)),rod,bait,time:3,period:3,cast:0}
  g.fishStatus='Line cast…'
  g.log(g.fishStatus)
  g.save()
  return true
}
export function tickFishing(g,dt,roll=Math.random){
  const j=g.fishJob
  if(!j)return
  if(!available(g))return stop(g,'Stopped to move or fight.')
  if(j.ground&&feedingGround(j.spot,Math.floor(Date.now()/600)).phase!==j.ground.phase)return stop(g,'The fish moved. Click the new ripples to cast again.')
  if(j.spot&&shoals.seconds(g,j.spot))return stop(g,'This spot is fished out.')
  if((j.time-=dt)>0)return
  if(j.action==='cook'){
    if(!atFire(g,j.x,j.z))return stop(g,'The fire is out or out of reach.')
    const i=g.bag.indexOf(j.id)
    if(i<0)return stop(g,'The selected food is no longer in your bag.')
    const id=g.bag[i],r=mealFor(id)
    if(!r||level(g.cookXP)<r.level)return stop(g,'Cooking requirement not met.')
    if(roll()<cookChance(level(g.cookXP),r.tier,r.rare,cookingGloves(g,ITEMS))){
      g.bag[i]=r.cooked
      g.cookXP=Math.min(MAX_XP,g.cookXP+r.xp)
      g.fishStatus='Cooked '+ITEMS[g.bag[i]].name+'.'
    }else{
      g.bag.splice(i,1)
      g.fishStatus=ITEMS[id].name+' burned.'
    }
    stop(g,g.fishStatus)
    g.save()
    return
  }
  const {spot,rod,bait}=j
  if(shore(g)!==spot||!iceAccess(g,spot.mobX,spot.mobZ))return stop(g,'Return to the bank.')
  if(free(g)<1)return stop(g,'Bag full.')
  if(g.gold<bait.cost)return stop(g,'Out of bait money.')
  const n=level(g.fishXP),t=fishTier(spot)
  j.cast++
  j.period=3-.008*n
  g.gold-=bait.cost
  if(roll()>=landChance(n,spot.level,rod.id,bait.id)){
    g.fishStatus='Missed the bite. Casting again…'
    j.time=j.period
    g.save()
    return
  }
  const left=shoals.take(g,spot,60000+spot.level*1000)
  g.fishXP=Math.min(MAX_XP,g.fishXP+fishAwards[t])
  if(!spot.shallow&&roll()<fishingChance(n,rod.id,bait.id)&&hookMonster(g,spot,t)){
    stop(g,'Something grabbed the line! Defeat it for rare meat.')
  }else{
    g.bag.push(catchId(spot))
    g.fishStatus='Fish landed · '+(++g.caught)
    g.log('Caught '+ITEMS[catchId(spot)].name+'.')
    j.time=j.period
    if(!left)stop(g,'This spot is fished out.')
    else if(free(g)<1)stop(g,'Bag full.')
  }
  g.save()
}
