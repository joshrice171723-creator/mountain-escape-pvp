import {tickPassiveStreaks} from './passive-values.js'
import {hasShield} from './apex-gear.js'
import {ticks} from './gameplay-clock.js'
import {applyRoot} from './combat-grid.js'
import {vanish,revealActor,tickVisibility,concealedFrom} from './mastery-visibility.js'
import {masteryRows} from './mastery-data.js'
import {validBuild} from './progression.js'
import {spendMana} from './mana.js'

import {healingIds,useHealing,tickHealing,isCastingHeal} from './mastery-healing.js'

import {supportIds,useSupport,tickSupport,supportImpact,markMasteryBlock} from './mastery-support.js'
import {offensiveIds,offenseLocked,validateWindup,canLaunch,launchOffense,offenseImpact} from './mastery-offense.js'

const duelAttacks=new Set(['A01','S01','R01','M01','A03','A09','S09','R09'])
const styles={hit:'melee',shot:'ranged',spell:'magic'}
const bloodCost={TSHM:8,SM04:5,H07:3,M10:8,SH01:5,HM01:5,TASH:8,TAHM:4}
// Duration, matching attack style, single impact, stationary.
const guards={
  D01:[3],D03:[3,null,true],D06:[4,null,false,true],D09:[3,null,false,true],
  AD01:[.6,'melee',true],SD04:[4],DR03:[4,'ranged'],DP03:[4],TDMP:[4,'magic']
}
const attacks='AR03 SP01 SP06 RP01 RP06 TASP TADR TADP TARP TAMP TSHP TSRP TSMP TDHM TRMP A03 A09 A10 S09 D10 R09 AD03 AH04 AH06 AP03 SD01 SD03 SH03 SH06 SP04 DR01 DR06 DM01 HR03 HM03 HM06 RM01 RM04 RP04 TAHR TSHR'.split(' ')
const available=new Set([...Object.keys(bloodCost),...Object.keys(guards),...healingIds,...supportIds,...offensiveIds,...attacks])
const peaks=[null,[99],[46,41],[26,21,16]]
export const MASTERIES=masteryRows.map(row=>({
  ...row,rule:row.effect_family==='life'?'Improve healing from meals.'+(row.rule==='Max HP'?'':' '+row.rule):row.rule,
  implemented:row.slot==='passive'||available.has(row.id),
  cost:row.slot==='passive'?0:row.slot==='ultimate'?25:row.branch.length===3?16:styles[row.effect_family]?8:10,
  requirements:row.pvp_minima.split(' + ').map(part=>{
    const [name,n]=part.split(' ')
    return [name.toLowerCase(),Number(n)]
  })
}))
for(const [base,working_name,cast_s,cooldown_s,cost,ceiling] of [
  ['DP01','Quick mercy',1,1.5,5,7.5],['DP03','Deep mercy',3,5,11,24.5]
]){
  MASTERIES.push({...MASTERIES.find(row=>row.id===base),id:base+'M',working_name,cast_s,cooldown_s,cost,ceiling,
    effect_family:'heal',rule:'Heal self or one living ally after '+cast_s+'s',implemented:true})
}
MASTERIES.push({...MASTERIES.find(row=>row.id==='AS03'),id:'Vanish',working_name:'Vanish',cost:14,
  cooldown_s:60,effect_family:'conceal',ceiling:3,rule:'Break target locks for up to 3s. Damage or attacking ends concealment.'})
for(const row of MASTERIES){
  row.cooldownTicks=row.slot==='passive'?0:ticks(row.cooldown_s||0)
  row.cooldown_s=row.cooldownTicks*6/10
}
const catalog=new Map(MASTERIES.map(row=>[row.id,row]))
function allocation(game){
  const counts={}
  for(const key of game.allocations??[])counts[key]=(counts[key]??0)+1
  return counts
}
export function masteryEligible(game,row){
  if(!row||!game.levels||!validBuild(game))return false
  const counts=allocation(game)
  while(row){
    if(!row.requirements.every(([key,min])=>counts[key]>=min))return false
    if(row.prior==='-')return true
    row=catalog.get(row.prior)
  }
  return false
}
export function masteryScale(game,row){
  if(row.id==='Vanish')return 3
  const counts=allocation(game),peak=peaks[row.branch.length]
  const depth=Math.min(1,...row.requirements.map(([key],i)=>(counts[key]??0)/peak[i]))
  const base=styles[row.effect_family]?100:0
  return base+(row.ceiling-base)*(.35+.65*depth**1.4)
}

const states=new WeakMap(),requests=new WeakMap()
function state(actor){
  if(!states.has(actor))states.set(actor,{blocked:0,parried:0,exposed:0})
  return states.get(actor)
}
function guardActor(actor,id,power){
  const [time,style,once,stationary]=guards[id]??[4]
  state(actor).guard={id,time:ticks(time)*.6,style,once,stationary,power,x:actor.x,z:actor.z}
}
function moved(actor,g){
  return g.stationary&&(actor.x!==g.x||actor.z!==g.z)
}
export function masteryImpact(game,a,b,style,rolled,id,critical){
  if(b.immortal)return rolled
  const defender=states.get(b)
  if(defender){
    if(id==='A03'||id==='SD03'){
      if(defender.guard?.id==='AD01')delete defender.guard
    }
    if(defender.exposed>0)rolled*=1.2
    const g=defender.guard
    if(g&&!moved(b,g)&&(!g.style||g.style===style)){
      rolled*=1-g.power/100
      markMasteryBlock(b)
      defender.blocked=3
      if(g.id==='AD01')defender.parried=3
      if(g.once)delete defender.guard
    }
  }
  if(id==='A09')b.cd=(b.cd||0)+.6
  if(id==='AP03'||id==='RM04')b.ward=null
  if(id==='SP04')b.barrierTime=0
  if(id==='SD01'&&b.barrierTime>0)rolled*=2
  if(id==='A10'&&b.hp<b.maxHp*.25)rolled*=1.15
  if((id==='DM01'||id==='RM01')&&applyRoot(b,id==='DM01'?1:2))b.comboOwner=a.id
  if(!b.immunity&&(id==='HR03'||id==='RP04'))b.slow=Math.max(b.slow||0,ticks(2)*.6)
  rolled=offenseImpact(game,a,b,style,id,rolled)
  rolled=supportImpact(game,a,b,id,style,rolled,critical)
  const damage=Math.max(0,Math.round(rolled))
  if(id==='AR03'&&damage>0)revealActor(b)
  if(id==='HM03'||id==='HM06')game.heal(a,Math.round(Math.min(damage,b.hp)*(id==='HM03'?.15:.2)))
  if(id==='AH06')game.heal(a,Math.round((a.maxHp-a.hp)*.12))
  return damage
}
export function useMastery(game,id,target,requestId){
  const row=catalog.get(id),h=game.hero
  if(game.inDuel()&&(!game.duelRules()?.masteries||!duelAttacks.has(id)))return false
  if(row?.slot==='passive'||game.masteryLoadout!=null&&!game.masteryLoadout.includes(id))return false
  if((id==='Vanish'||id==='AS03')&&game.masteryLoadout?.includes(id==='Vanish'?'AS03':'Vanish'))return false
  if(/^DP0[13]M?$/.test(id)&&game.masteryLoadout?.includes(id.endsWith('M')?id.slice(0,-1):id+'M'))return false
  if(game.shortcut||offenseLocked(h)||isCastingHeal(game)||game.masteryCooldowns.shared>0||!row?.implemented||!masteryEligible(game,row)||!(h.hp>0)||h.dead||game.masteryCooldowns[id]>0||
    !Number.isFinite(game.mana)||game.mana<row.cost)return false
  const recent=requests.get(h)??[]
  if(requestId!=null&&recent.includes(requestId))return false
  const power=masteryScale(game,row)
  if(id==='Vanish'){
    if(!vanish(game))return false
  }else if(healingIds.has(id)){
    if(!useHealing(game,row,target,power))return false
  }else if(supportIds.has(id)){
    if(!useSupport(game,row,target,power))return false
  }else if(guards[id]){
    if(game.inDuel()||guards[id][3]&&h.moving)return false
    if(id==='D09')h.root=0
    guardActor(h,id,power)
  }else{
    const b=game.actors.find(actor=>actor.id===target)
    if(!b||b===h||concealedFrom(h,b)||target!==game.targetId||!game.canFight(b)||h.specialQueued||h.cd>0||
      h.style!==styles[row.effect_family]||game.inDuel()&&!game.isDuel(h,b))return false
    if(!canLaunch(h,b,id))return false
    const status=state(h)
    if((id==='AH04'||id==='SH03')&&h.hp>=h.maxHp*.5)return false
    if(id==='D10'&&!status.blocked||id==='AD03'&&!status.parried)return false
    if(id==='DR01'&&!hasShield(h))return false
    const price=Math.ceil((id==='H07'?h.hp:h.maxHp)*(bloodCost[id]??0)/100)
    if(h.hp<=price||id==='TSHR'&&h.hp>=h.maxHp*.35)return false
    // Let normal combat own range, legal targets, ammunition and impact checks.
    const index=game.pendingStrikes.length
    game.fight(h,b,0,false,id)
    const strike=game.pendingStrikes[index]
    if(!strike||strike.a!==h||strike.b!==b)return false
    strike.masteryId=id
    const percent=id==='SH06'&&h.hp>=h.maxHp*.3?150:power
    launchOffense(game,strike,id,percent)
    // Windup, multi-hit spacing and flight are known only after launchOffense.
    for(let i=index;i<game.pendingStrikes.length;){
      const part=game.pendingStrikes[i]
      if(part.remaining<=0&&game.queueHit){
        game.pendingStrikes.splice(i,1)
        game.queueHit(part)
      }else{
        if(Number.isInteger(game.worldTick))part.dueTick=game.worldTick+ticks(part.remaining)
        i++
      }
    }
    if(id==='D10')status.blocked=0
    if(id==='AD03')status.parried=0
    if(id==='DR06')guardActor(h,id,30)
    if(id==='S09')status.exposed=3
    if(id==='TAHR')game.energy=Math.min(100,game.energy+10)
    h.hp-=price
    if(id==='R09'){h.slow=0;h.masterySlow=0}
  }
  spendMana(game,row.cost)
  game.masteryCooldowns.shared=.6
  game.masteryCooldowns[id]=row.cooldown_s
  if(requestId!=null)requests.set(h,[...recent.slice(-63),requestId])
  game.log(row.working_name+'!')
  return true
}
export function tickMastery(game,dt,deferHealing=false){
  if(!Number.isFinite(dt)||dt<=0)return
  const timers=game.masteryCooldowns
  for(const id in timers)if((timers[id]-=dt)<=1e-8)delete timers[id]
  tickPassiveStreaks(game.hero,dt,game.combatTimer>0||game.inDuel())
  tickVisibility(game,dt)
  validateWindup(game)
  if(!deferHealing)tickHealing(game,dt)
  tickSupport(game,dt)
  const h=game.hero,status=states.get(h)
  if(!status)return
  if(h.hp<=0||game.inDuel()){states.delete(h);return}
  for(const key of ['blocked','parried','exposed'])status[key]=status[key]>dt+1e-8?status[key]-dt:0
  const g=status.guard
  if(g&&((g.time-=dt)<=1e-8||moved(h,g)))delete status.guard
}
