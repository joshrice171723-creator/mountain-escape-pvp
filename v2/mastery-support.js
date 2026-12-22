import {combatDistance,shotClear} from './combat-grid.js'
import {passiveBonus} from './passive-values.js'
import {ticks} from './gameplay-clock.js'
import {clearSetEffects} from './sets.js'
import {supportStates as states,reachable,injuryOrder,breakRenewal} from './mastery-healing.js'

const wards='H03 H06 H10 P01 P04 P09 AH03 AP04 DM03 HR01 HM04 HP04 TAHP TDRP'.split(' ')
const partyTime={P06:5,P13:6,DH04:4,DH06:6,HP06:4,TSDP:4,TDHP:5}
const blocks={D13:5,AD04:4,DH01:4,DH03:3,HP01:4,TADH:3,TADM:1,TSDH:3,TDHR:4}
export const supportIds=new Set([...wards,...Object.keys(partyTime),...Object.keys(blocks),'H13'])

function state(a){
  if(!states.has(a))states.set(a,{})
  return states.get(a)
}
export function markMasteryKill(a){if(a&&typeof a==='object')state(a).kill=3}
export function markMasteryBlock(a){state(a).block=3}
export function supportAccuracy(a){return states.get(a)?.aim>0?.04:0}
export function supportSpeed(a){return states.get(a)?.guard?.id==='D13'?.5:1}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const facing=(a,b)=>(b.x-a.x)*Math.sin(a.yaw)+(b.z-a.z)*Math.cos(a.yaw)>=Math.cos(40*Math.PI/180)*distance(a,b)
function allies(game,radius){
  return game.actors.filter(b=>b!==game.hero&&reachable(game,b,radius)).sort(injuryOrder).slice(0,4)
}
function ward(caster,b,power,id){
  power*=1+passiveBonus(caster,'ward')/100
  state(b).ward={id,time:ticks(id==='H03'?4:5)*.6,hp:Math.ceil(b.maxHp*power/100)}
}
function guard(b,id,power,time,game){
  state(b).guard={id,power,time:ticks(time)*.6,game,x:b.x,z:b.z}
}
export function useSupport(game,row,target,power){
  const h=game.hero,id=row.id,s=state(h)
  if(game.inDuel()||!supportIds.has(id)||h.hp<=0||h.dead||game.shortcut)return false
  const single=['P01','DH03','HP01','HP04','TAHP','TDRP'].includes(id)
  const b=single?game.actors.find(a=>a.id===target):h
  if(!b||single&&(b===h||!reachable(game,b)))return false
  if(id==='TDRP'&&!h.equipped?.shield||id==='DH04'&&!h.equipped?.shield||
    id==='TDHR'&&h.moving||id==='TSDP'&&!s.contact||id==='H10'&&!s.fed)return false
  if(id==='H13'){s.save=4;return true}
  if(id==='HM04'){
    const price=Math.ceil(h.maxHp*.04)
    if(h.hp<=price)return false
    h.hp-=price
  }
  if(id==='H06'||id==='P04')h.slow=0
  if(id==='P09'){
    if(h.poison>0){h.poison=0;h.poisonTick=0;h.poisonSource=null}
    else clearSetEffects(h)
  }
  if(id==='HR01'||id==='TAHP'){
    if(h.root>0)return false
    const d=id==='HR01'?2:Math.min(3,distance(h,b))
    const yaw=id==='HR01'?h.yaw+Math.PI:Math.atan2(b.x-h.x,b.z-h.z)
    if(d>0)game.step(h,{x:h.x+d*Math.sin(yaw),z:h.z+d*Math.cos(yaw)},0,.6,true,null,Math.min(2,Math.ceil(d)))
  }
  if(wards.includes(id)){ward(h,b,power,id);return true}
  if(['DH01','DH06','TSDH'].includes(id)){
    const mobs=game.actors.filter(a=>a.species&&a.hp>0&&!a.boss&&combatDistance(h,a)<=8&&shotClear(h,a)&&game.canFight(a)).slice(0,5)
    for(const mob of mobs)mob.foe=h.id
    s.taunt={mobs,time:id==='DH06'?6:blocks[id]}
  }
  if(partyTime[id]){
    const radius=id==='P13'?10:id==='TDHP'?5:8
    for(const member of [h,...allies(game,radius)]){
      if(id!=='DH04'||member===h||facing({x:h.x,z:h.z,yaw:h.yaw+Math.PI},member))guard(member,id,power,partyTime[id],game)
    }
  }else guard(b,id,power,blocks[id],game)
  return true
}
function rider(game,a,id){
  if(a!==game.hero)return
  if(id==='TDHM'){ward(a,a,8,id);return}
  if(id==='TADR'){guard(a,id,100,3,game);return}
  const party=['SP06','RP06','TSRP'].includes(id)
  const targets=allies(game,id==='TSMP'?4:party?8:16)
  if(party)targets.unshift(a)
  if(['TRMP','TAMP'].includes(id))targets.sort((b,c)=>distance(a,b)-distance(a,c))
  if(id==='TADP'){
    const b=targets.find(b=>b.slow>0)
    if(b)b.slow=0
    return
  }
  const n=targets.length
  for(const b of party||['TSMP','TSHP'].includes(id)?targets:targets.slice(0,1)){
    if(id==='TSRP')state(b).aim=4
    else if(['RP01','RP06','TAMP'].includes(id))ward(a,b,id==='RP01'?4:6,id)
    else{
      const pct={SP01:3,SP06:5,TASP:6,TARP:7,TSHP:6/n,TSMP:4,TRMP:8}[id]
      if(pct)game.heal(b,Math.round(b.maxHp*pct/100))
    }
  }
}
export function supportImpact(game,a,b,id,style,rolled,critical){
  if(critical)breakRenewal(b)
  if(style==='melee'&&(a.player||a===game.hero))state(a).contact=3
  if(id&&/^(SP01|SP06|RP01|RP06|TASP|TADR|TADP|TARP|TAMP|TSHP|TSRP|TSMP|TDHM|TRMP)$/.test(id))rider(game,a,id)
  if(style==='ranged'&&states.get(a)?.guard?.id==='TDHR')rolled=Math.round(rolled*1.1)
  const s=states.get(b)
  if(!s)return rolled
  if(['SP04','AP03','RM04'].includes(id))delete s.ward
  const g=s.guard
  if(g&&g.game.hero.hp>0&&!g.game.inDuel()&&reachable(g.game,b)&&
    (g.id!=='AD04'||facing(b,a))&&(g.id!=='TADM'||style==='magic')&&(g.id!=='TADR'||style==='ranged')){
    let prevented=Math.round(rolled*g.power/100)
    const owner=g.game.hero
    if(owner!==b&&['DH03','HP01','HP06'].includes(g.id)){
      const transfer=Math.min(owner.hp-1,Math.ceil(prevented*(g.id==='HP06'?.5:1)))
      owner.hp-=transfer
      if(g.id!=='HP06')prevented=transfer
    }
    if(['TADH','TADM'].includes(g.id)&&!a.immortal&&a.hp>1)
      a.hp-=Math.min(a.hp-1,g.id==='TADH'?Math.round(rolled*.15):prevented)
    rolled-=prevented
    if(prevented)markMasteryBlock(b)
    if(['TADH','TADM','DH03','TADR'].includes(g.id))delete s.guard
  }
  if(s.ward&&(s.ward.id!=='AP04'||style==='magic')){
    const used=Math.min(s.ward.hp,rolled)
    s.ward.hp-=used;rolled-=used
    if(!s.ward.hp)delete s.ward
  }
  if(s.save>0&&rolled>=b.hp){delete s.save;return Math.max(0,b.hp-1)}
  return rolled
}
export function tickAllySupport(actor,dt){
  const s=states.get(actor)
  if(!s)return
  if(actor.hp<=0){states.delete(actor);return}
  if(s.aim&&(s.aim-=dt)<=0)delete s.aim
  for(const key of ['guard','ward'])if(s[key]&&(s[key].time-=dt)<=1e-8)delete s[key]
}
export function tickSupport(game,dt){
  const h=game.hero,s=state(h)
  if(h.hp<=0||game.inDuel()){states.delete(h);return}
  for(const key of ['save','kill','contact','block','fed','aim'])if(s[key]&&(s[key]-=dt)<=1e-8)delete s[key]
  if(s.meal>0&&!h.mealDelay)s.fed=3
  s.meal=h.mealDelay
  for(const key of ['guard','ward','taunt'])if(s[key]&&(s[key].time-=dt)<=1e-8)delete s[key]
  if(s.guard?.id==='TDHR'&&(s.guard.x!==h.x||s.guard.z!==h.z))delete s.guard
  if(s.taunt)for(const mob of s.taunt.mobs)if(mob.hp>0&&combatDistance(h,mob)<=8&&shotClear(h,mob)&&game.actors.includes(mob))mob.foe=h.id
}
