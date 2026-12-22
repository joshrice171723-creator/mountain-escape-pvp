import {combatDistance,shotClear,anyHitCell,applyRoot} from './combat-grid.js'
import {ticks as delayTicks} from './gameplay-clock.js'
import {hasGlyph} from './glyphs.js'
import {collectionBonuses} from './apex-gear.js'
import {spendMana} from './mana.js'

import {combatOpen,multiAt,startAttack} from './combat-areas.js'
import {eliteEligible} from './district-elites.js'
import {reachable,isCastingHeal,injuryOrder} from './mastery-healing.js'
import {offenseLocked} from './mastery-offense.js'

const effects=new WeakMap(),queues=new WeakMap(),requests=new WeakMap()
const distance=combatDistance
function apply(b,name,time,data={}){
  if(!effects.has(b))effects.set(b,{})
  effects.get(b)[name]={time:delayTicks(time)*.6,...data}
}
export const specialistSpeed=a=>effects.get(a)?.sprint?1.12:1
export const specialistAim=(a,b)=>effects.get(a)?.mark?.target===b?8:0
export const specialistResistance=b=>effects.get(b)?.fracture?.85:1
export function specialistImpact(game,a,b,amount){
  const s=effects.get(b)
  if(!s||amount<=0||game.inDuel())return amount
  const reduction=Math.max(s.brace?.4:0,s.guard?.22:0,s.shelter?.15:0)
  delete s.brace
  amount=Math.round(amount*(1-Math.max(0,reduction-(s.expose?.08:0))))
  if(s.ward){
    const used=Math.min(s.ward.hp,amount)
    amount-=used
    s.ward.hp-=used
    if(!s.ward.hp)delete s.ward
  }
  const owner=s.intercept?.owner
  if(owner&&owner===game.hero&&owner.hp>1&&reachable(game,b,8)){
    const transfer=Math.min(owner.hp-1,Math.round(amount*s.intercept.fraction))
    owner.hp-=transfer
    amount-=transfer
  }
  return amount
}

function enemy(g,b,range){
  const a=g.hero
  return b&&b!==a&&g.actors.includes(b)&&b.hp>0&&!b.dormant&&!b.dead&&distance(a,b)<=range&&
    g.canFight(b)&&(!g.canPageTarget||g.canPageTarget(a,b))&&combatOpen(a,b)&&eliteEligible(a,b)&&(!g.prison||g.prison.allowed(a,b))&&
    shotClear(a,b)
}
const hits={strike:[1.15],finish:[1.5],cleave:[1.45,.9],pulverize:[1.75,1.4],
  burn:[.3,2,3,2],bleed:[.25,2,3,2],blast:[1.3,1.3],hail:[.8],inferno:[.8,0,2,1],
  volley:[.6,0,2],highArc:[.45,0,3]}
const heals={pulse:[.03,1],greaterHeal:[.12,2],renewingLight:[.02,.5,6],chainLight:[.06,1.5,1,4],
  sanctuary:[.02,1,5,5],intervention:[.25,.5,1,5],restore:[.12,1],mend:[.015,1,6]}
const durations={guard:3,brace:3,sprint:3,fracture:5,expose:4}
function schedule(g,delay,run){
  if(!delay)return run()
  if(!queues.has(g))queues.set(g,[])
  queues.get(g).push({delay:delayTicks(delay)*.6,run,owner:g.hero})
}
function prepare(g,c,b,key){
  const a=g.hero
  const {linked,counts,barrier}=collectionBonuses(a)
  const extra=linked==='Oracle'?1:0
  const group=()=>[a,...g.actors.filter(t=>t!==a&&reachable(g,t,c.range+(counts.Oracle>=4?1:0)))].slice(0,5+extra)
  if(hits[key]){
    if(typeof g.pageHit!=='function'||key==='finish'&&b.hp>=b.maxHp*.2)return
    const [power,delay=0,baseCount=1,interval=0]=hits[key]
    const meteor=c.name==='Meteor'&&hasGlyph(a,5)
    const count=meteor?3:baseCount+Number(key==='burn'&&counts.Archmage>=5||key==='bleed'&&counts.Assassin>=4)
    const radius=4+(counts.Archmage>=4?.5:0)
    const reach=c.range+(c.target==='cone'&&linked==='Titan'?1:0)
    const style=c.family==='Storm'||key==='burn'?'magic':c.family==='Volley'?'ranged':'melee'
    const center={x:b.x,z:b.z},angle=Math.atan2(b.x-a.x,b.z-a.z)
    const source={...a,equipped:{...a.equipped},jewels:{...a.jewels},boosts:{...a.boosts}}
    const rearCut=c.name==='Rear cut'&&hasGlyph(a,6)
    return ()=>{
      const warning=delayTicks(delay)*.6
      const warned=warning&&['blast','cleave','pulverize'].includes(key)
      if(warned)g.emit('pageWarning',a,{...center,originX:a.x,originZ:a.z,galleryY:a.galleryY,delay:warning,angle,key,radius,reach})
      for(let i=0;i<count;i++)schedule(g,warning+delayTicks(meteor?.3:interval)*.6*i,()=>{
        if(warned)g.emit('pageImpact',a,{...(key==='blast'?center:{}),galleryY:a.galleryY,angle,key,radius,reach})
        const area=c.target==='cone'||c.target==='ground'
        const targets=area&&multiAt(a)?g.actors:[b]
        for(const t of targets){
          if(t!==b&&!multiAt(t)||!enemy(g,t,reach))continue
          if(c.target==='ground'&&distance(t,center)>radius)continue
          if(c.target==='cone'&&!anyHitCell(t,(x,z)=>Math.cos(Math.atan2(x-a.x,z-a.z)-angle)>=Math.SQRT1_2))continue
          const storm=c.family==='Storm'
          const scale=(meteor?.3:power)*(storm&&counts.Archmage>=6?1.1:1)
          const hit=g.pageHit(a,t,style,scale,source,rearCut)
          if(hit&&storm&&linked==='Archmage'&&i===0)schedule(g,1,()=>{
            if(enemy(g,t,reach))g.pageHit(a,t,style,.2,source)
          })
          if(hit&&key==='hail'&&!t.immunity){
            t.slow=Math.max(t.slow||0,3)
            t.slowFactor=.8
          }
        }
      })
    }
  }
  if(heals[key]){
    const [fraction,delay,ticks=1,limit=1]=heals[key]
    const chain=key==='chainLight'&&hasGlyph(a,1),sanctuary=key==='sanctuary'&&hasGlyph(a,4)
    const cap=limit+Number(key==='chainLight'&&counts.Solace>=4)+Number(chain)
    const healRange=c.range+(sanctuary?2:0)
    const targets=[b,...g.actors.filter(t=>t!==b&&reachable(g,t,healRange)).sort(injuryOrder)].slice(0,cap)
    if(!targets.some(t=>t.hp<t.maxHp))return
    const {healing,selfHealing}=collectionBonuses(a)
    const bonus=healing*(1+(a.jewels?.healing||0))
    return ()=>{
      for(let i=0;i<ticks;i++)schedule(g,delayTicks(delay)*.6+i,()=>{
        if(a.dead||a.shortcutY!=null||g.shortcut)return
        for(const t of targets){
          if(!reachable(g,t,healRange))continue
          const value=Math.round(t.maxHp*fraction*(chain?.85:sanctuary?.8:1)*Math.min(1.5,bonus*(t===a?selfHealing:1)))
          const before=t.hp
          g.heal(t,value)
          const effective=Math.max(0,t.hp-before)
          const shield=Math.max(counts.Solace>=3?effective*.05:0,counts.Solace>=6?(value-effective)*.15:0)
          if(shield>=1)apply(t,'ward',5,{hp:Math.max(effects.get(t)?.ward?.hp||0,Math.round(shield))})
        }
      })
    }
  }
  if(durations[key])return ()=>apply(b,key,durations[key])
  switch(key){
    case 'chill':if(!b.immunity||b.root>0&&b.root<(delayTicks(2)+1)*.6-1e-8)return ()=>applyRoot(b,2);break
    case 'challenge':if(b.species&&!b.boss)return ()=>{apply(b,key,4,{owner:a});b.foe=a.id};break
    case 'mark':return ()=>apply(a,key,6,{target:b})
    case 'ward':case 'endure':{
      const gift=key==='ward'&&b!==a&&hasGlyph(a,8)
      const price=gift?Math.ceil(a.maxHp*.03):0
      if(a.hp<=price)return
      return ()=>{
        a.hp-=price
        const fraction=(key==='ward'?.08:.12)+(gift?.05:0)
        apply(b,'ward',(key==='ward'?5:6)+(counts.Oracle>=6?1:0),{hp:Math.ceil(b.maxHp*fraction*(1+barrier))})
      }
    }
    case 'intercept':if(b!==a)return ()=>apply(b,key,4,{owner:a,fraction:counts.Guardian>=5?.35:.30});break
    case 'shelter':return ()=>group().forEach(t=>apply(t,key,linked==='Guardian'?7:5))
    case 'drain':if(b.wardCharge>0)return ()=>{b.wardCharge*=.92;g.heal(a,Math.round(a.maxHp*.03))};break
    case 'purification':case 'cleanse':
      if(b.poison>0||b.bleed>0)return ()=>{
        const targets=[b]
        if(counts.Oracle>=5){
          const other=group().find(t=>t!==b&&(t.poison>0||t.bleed>0))
          if(other)targets.push(other)
        }
        for(const t of targets){
          if(key==='purification'||!(t.poison>0))t.bleed=0
          t.poison=0
        }
      }
      break
    case 'revive':
      if(b!==a&&b.hp<=0&&g.sameParty?.(a.id,b.id)&&g.canReviveConsentingAlly?.(a,b,c.range)&&typeof g.reviveAlly==='function')return ()=>g.reviveAlly(a,b,.25)
  }
}

// Private item-only prices. Healing and revival share canonical cooldowns across sources.
const privateCosts=new Map([
  ...'strike blast cleave finish pulverize bleed burn hail highArc volley inferno'.split(' ').map(key=>['page_'+key,8]),
  ...'ward challenge mark endure expose intercept guard fracture shelter brace chill greaterHeal renewingLight pulse chainLight sanctuary drain restore mend'.split(' ').map(key=>['page_'+key,10]),
  ...'revive intervention'.split(' ').map(key=>['page_'+key,25]),
  ...'sprint purification cleanse'.split(' ').map(key=>['page_'+key,14])
])
export function privatePageCost(canonicalId){return privateCosts.get(canonicalId)}
export function commitPage(g,c,targetId,requestId){
  if(!c||privatePageCost(c.canonicalId)!==c.cost)return false
  const a=g.hero,recent=requests.get(a)||[]
  if(!c?.castable||c.costStatus!=='private'||!(c.cost>0)||!c.eligible||!a.hp||a.dead||g.shortcut||
    g.inDuel()||isCastingHeal(g)||offenseLocked(a)||a.specialQueued||a.cd>0||g.masteryCooldowns.shared>0||
    g.masteryCooldowns[c.canonicalId]>0||requestId==null||recent.includes(requestId))return false
  const own=c.target==='self'||c.target==='party'
  const b=own||targetId===a.id||c.target==='ally'&&targetId==null?a:g.actors.find(t=>t.id===targetId)
  if(!b)return false
  const hostile=['monster','enemy','cone','ground'].includes(c.target)
  if(hostile?!enemy(g,b,c.range):!own&&c.target!=='fallenAlly'&&!reachable(g,b,c.range))return false
  const key=c.canonicalId.slice(5),run=prepare(g,c,b,key)
  if(!run||!Number.isFinite(g.mana)||g.mana<c.cost)return false
  if(hostile&&!combatOpen(a,b,true))return false
  if(!spendMana(g,c.cost))return false
  requests.set(a,[...recent.slice(-63),requestId])
  g.masteryCooldowns.shared=.6
  g.masteryCooldowns[c.canonicalId]=c.cooldown
  if(hostile){
    startAttack(a)
    if(!b.species&&!b.skull&&!b.aggro?.[a.id]&&!a.aggro?.[b.id])a.skull=120
    if(a.aggro)a.aggro[b.id]=15
    g.combatTimer=8
  }
  a.cd=delayTicks(Math.max(.8,heals[key]?.[1]||hits[key]?.[1]||0))*.6
  run()
  return true
}

export function tickSpecialistActor(g,b,dt){
  const s=effects.get(b)
  if(!s)return
  if(!b.hp||b===g.hero&&g.inDuel()){effects.delete(b);return}
  for(const key in s)if((s[key].time-=dt)<=1e-8)delete s[key]
  const owner=s.challenge?.owner
  if(owner?.hp>0&&distance(owner,b)<=8&&g.actors.includes(owner)&&combatOpen(owner,b))b.foe=owner.id
  if(!Object.keys(s).length)effects.delete(b)
}
export function tickSpecialists(g,dt){
  if(!Number.isFinite(dt)||dt<=0)return
  const duel=g.inDuel()
  const queue=queues.get(g)
  if(!queue)return
  if(!g.hero.hp||duel){queues.delete(g);return}
  queues.delete(g)
  for(const job of queue){
    if(job.owner!==g.hero)continue
    if(job.delay<=dt+1e-8)job.run()
    else{
      job.delay-=dt
      if(!queues.has(g))queues.set(g,[])
      queues.get(g).push(job)
    }
  }
}
