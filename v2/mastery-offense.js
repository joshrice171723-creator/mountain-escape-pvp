import {combatDistance,shotClear,anyHitCell,applyRoot} from './combat-grid.js'
import {ticks as delayTicks} from './gameplay-clock.js'

import {multiAt,combatOpen} from './combat-areas.js'
import {eliteEligible} from './district-elites.js'

const pierce={A01:.15,AR01:.1,A13:.2}
const windup={S04:.9,S07:1,S10:1.2,S13:1.5,R07:1,R13:1.4,M04:1,M13:2,SR06:1.8,SM06:1.6,TSDR:1,TSRM:1}
const cones={D07:4,S03:4,S13:5,M03:6,SM03:5,DR04:8,TSDM:5}
const lines={S07:9,M04:14,TDRM:8}
const circles={R07:3,M07:4,M13:6,SM06:4,DM04:3,DM06:5,RM03:3,RM06:4,TSHM:4,TSRM:3}
const backstep={R06:4,M06:3,HR06:5,THRM:3}
const roots={DM06:2,RM06:2,TDRM:1.5}
const statuses=new WeakMap()
function effects(a){
  if(!statuses.has(a))statuses.set(a,{})
  return statuses.get(a)
}
export const offensiveIds=new Set([...Object.keys(pierce),...Object.keys(windup),...Object.keys(cones),
  ...Object.keys(lines),...Object.keys(circles),...Object.keys(backstep),
  ...'A06 A07 S06 AS01 AS03 AD06 AM01 AM06 SR01 SR04 SM01 TASD TASR TASM A04 S01 D04 R01 R03 R04 R10 M01 M09 AS04 AS06 AR04 AR06 AM03 AM04 AP01 AP06 SD06 SR03 TARM'.split(' ')])
export function tickOffenseActor(a,dt){
  if(a.masterySlow>0)a.masterySlow=Math.max(0,a.masterySlow-dt)
  const s=statuses.get(a)
  if(!s)return
  if(!a.hp){
    if(s.wind&&!s.wind.released)s.wind.cancelled=true
    statuses.delete(a)
    return
  }
  if(s.casting>0){
    const wind=s.wind
    if(!windReady(a,wind))cancelWind(s)
    else if(s.casting<=dt+1e-8){
      wind.released=true
      s.casting=0
    }
  }
  if(s.taunt>0&&s.taunter.hp>0&&distance(a,s.taunter)<8)a.foe=s.taunter.id
  for(const key of ['taunt','seam','reflection','cracked','mark','breach','brand','silence','casting'])if(s[key]>0)s[key]=s[key]>dt+1e-8?s[key]-dt:0
}
export function offenseArmor(a,b,id){
  const s=statuses.get(b)
  const seam=s?.seam>0&&s.allies.has(a) ? .85 : 1
  const cracked=s?.cracked>0&&b.equipped?.shield ? .75 : 1
  return seam*cracked*(1-(pierce[id]||0))*(s?.breach>0?1-s.fracture:1)
}
export function offenseAim(a,b){
  const s=statuses.get(b)
  return s?.mark>0&&s.owner===a?5:0
}
function facing(a,b){
  const dx=a.x-b.x,dz=a.z-b.z
  return (dx*Math.sin(b.yaw)+dz*Math.cos(b.yaw))/(Math.hypot(dx,dz)||1)
}
export function offenseLocked(a){
  const s=statuses.get(a)
  return s?.silence>0||s?.casting>0
}
export function canLaunch(a,b,id){
  if(id==='SR01'&&!/^heavyCrossbow/.test(a.equipped?.weapon))return false
  if((id==='A06'||id==='S06')&&a.root>0)return false
  if(offenseLocked(a))return false
  if(id==='S04'&&!/^(greatSword|slateHammer|warhammer|maul)/i.test(a.equipped?.weapon))return false
  if(id==='AR04'&&!(Math.abs(facing(a,b))<.65))return false
  if((id==='SR03'||id==='TSDR')&&a.moving)return false
  if(id==='M09'&&!(b.root>0&&b.comboOwner===a.id))return false
  if(id==='TARM'&&!(statuses.get(b)?.mark>0&&statuses.get(b).owner===a))return false
  return true
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function inShape(id,o,point,t){
  if(circles[id])return combatDistance(point,t)<=circles[id]
  return anyHitCell(t,(x,z)=>{
    const dx=x-o.x,dz=z-o.z,along=dx*Math.sin(o.yaw)+dz*Math.cos(o.yaw)
    if(lines[id])return along>=0&&along<=lines[id]&&Math.abs(dx*Math.cos(o.yaw)-dz*Math.sin(o.yaw))<=1
    const d=Math.hypot(dx,dz)
    return d<=cones[id]&&along>=d*.707
  })
}
// Release ends the equipment and aim checks. Flight still uses normal combat legality.
function windReady(a,wind){
  return a.hp>0&&a.shortcutY==null&&a.style===wind.style&&
    wind.gear.every(([slot,item])=>a.equipped?.[slot]===item)&&
    Object.keys(a.equipped??{}).length===wind.gear.length&&
    (!wind.stationary||distance(wind.origin,a)<=.1)
}
function cancelWind(s){
  s.wind.cancelled=true
  s.casting=0
}
export function validateWindup(game){
  const a=game.hero,s=statuses.get(a)
  if(s?.casting>0&&(game.shortcut||game.inDuel()||!windReady(a,s.wind)))cancelWind(s)
}
export function offenseValid(shot){
  if(shot.wind?.cancelled||shot.periodic?.cancelled)return false
  if(shot.area){
    const {origin,b}=shot
    if(!shotClear(origin,b))return false
    if(shot.secondary&&(!multiAt(shot.a)||!multiAt(b)||!eliteEligible(shot.a,b)))return false
  }
  if(shot.wind&&!shot.wind.released&&!windReady(shot.a,shot.wind)){
    shot.wind.cancelled=true
    return false
  }
  if(shot.shape&&!inShape(shot.masteryId,shot.origin,shot.point,shot.b))return false
  return true
}
export function launchOffense(game,shot,id,power){
  const {a,b}=shot,s=effects(a)
  if(id==='AS06'&&facing(a,b)>=-.5)power=160
  if(id==='A06'||id==='S06'){
    const d=Math.min(id==='A06'?4:5,Math.max(0,distance(a,b)-1))
    if(d>0)game.step(a,b,0,.6,true,null,Math.min(2,Math.ceil(d)))
    shot.origin={x:a.x,z:a.z,upper:!!a.upper,towerY:a.towerY}
  }
  const delay=delayTicks(windup[id]||0)*.6
  if(delay){
    shot.wind=s.wind={
      stationary:id==='TSDR'||id==='SR06'||id==='R13',
      origin:shot.origin,style:a.style,gear:Object.entries(a.equipped??{})
    }
    s.casting=delay
    shot.remaining+=delay
    a.cd+=delay
    game.emit('cast',a,{targetId:b.id,style:a.style,castId:shot.castId,duration:delay})
  }
  shot.rolled=Math.round(shot.rolled*power/100)
  if(id==='S13'&&!shot.rolled)a.cd+=delayTicks(2)*.6
  if(id==='R13'||id==='S10')shot.area=true
  if(backstep[id]){
    const d=distance(a,b)||1,k=backstep[id]/d
    game.step(a,{x:a.x+(a.x-b.x)*k,z:a.z+(a.z-b.z)*k},0,.6,true,null,2)
  }
  const count=id==='R04'?2:id==='M01'||id==='A13'?3:id==='AS06'&&facing(a,b)<-.5?4:1
  if(count>1){
    shot.burst={targetId:b.id,raw:0,simultaneous:false}
    const interval=id==='M01'?2:id==='A13'?.6:.18
    const flight=shot.remaining
    const total=shot.rolled
    for(let i=0;i<count;i++){
      const part=i?{...shot}:shot
      part.remaining=flight+delayTicks((id==='M01'?i+1:i)*interval)*.6
      part.rolled=Math.round(total*(i+1)/count)-Math.round(total*i/count)
      if(i)game.pendingStrikes.push(part)
    }
  }
  const split=id==='R10'||id==='AR06'
  if(!split&&!cones[id]&&!circles[id]&&!lines[id])return
  shot.area=true
  shot.shape=!split
  shot.origin.yaw=a.yaw
  shot.point={x:b.x,z:b.z}
  if(!multiAt(a)||!multiAt(b))return
  for(const t of game.actors){
    if(t===a||t===b||t.dormant||!t.hp||!multiAt(t)||!game.canFight(t)||!combatOpen(a,t)||
      !eliteEligible(a,t)||game.prison&&!game.prison.allowed(a,t))continue
    if(split?combatDistance(t,b)>4:!inShape(id,shot.origin,shot.point,t))continue
    // Secondary hits never initiate combat against a neutral player.
    if(!t.species&&!a.aggro[t.id]&&!t.aggro[a.id])continue
    game.pendingStrikes.push({...shot,b:t,targetId:t.id,secondary:true,rolled:Math.round(shot.rolled*(split?.5:1))})
    if(split)break
  }
}
export function offenseImpact(game,a,b,style,id,rolled){
  const s=effects(b)
  if(s.seam>0&&s.allies.has(a))s.seam=0
  if(id==='A07'){
    s.allies=new Set(game.actors.filter(t=>game.sameParty(a.id,t.id)&&t!==a))
    s.seam=3
  }
  if(id==='D07'&&b.species&&!b.boss){s.taunt=4;s.taunter=a;b.foe=a.id}
  if(id==='TASD')s.cracked=3
  if(id==='AD06')effects(a).reflection=2
  if(style==='melee'&&s.reflection>0){
    s.reflection=0
    if(!a.immortal&&a.hp>1)a.hp-=Math.min(a.hp-1,Math.round(rolled*.25))
  }
  if(id==='AS03'||id==='SR04'||id==='TASR'){
    const actor=id==='AS03'?a:b
    const d=distance(a,b)||1,step=Math.min(id==='SR04'?2:3,actor===a?3:Math.max(0,d-1))
    if(!actor.boss&&!actor.root&&actor.shortcutY==null&&step>0)
      game.step(actor,{x:actor.x+(a.x-b.x)*step/d,z:actor.z+(a.z-b.z)*step/d},0,.6,true,null,Math.min(2,Math.ceil(step)))
  }
  const ticks=id==='AM06'?6:id==='SM01'?3:id==='AS01'&&facing(a,b)<-.5?4:0
  if(ticks){
    if(s[id])s[id].cancelled=true
    const periodic=s[id]={}
    const total=Math.round(rolled*(id==='AM06'?.3:.2))
    const origin={x:a.x,z:a.z,upper:!!a.upper,towerY:a.towerY}
    for(let i=1;i<=ticks;i++){
      const part=Math.round(total*i/ticks)-Math.round(total*(i-1)/ticks)
      if(part)game.pendingStrikes.push({a,b,style:id==='AS01'?'melee':'magic',stance:a.stance,
        remaining:delayTicks(i)*.6,dueTick:Number.isInteger(game.worldTick)?game.worldTick+delayTicks(i):undefined,
        area:true,periodic,origin,rolled:part,duel:false,critical:false,masteryId:'periodic'})
    }
  }
  if(id==='S01'||id==='SD06'){s.breach=4;s.fracture=id==='S01'?.08:.2}
  if(id==='R01'){s.mark=4;s.owner=a}
  if(id==='R03'&&!b.immunity)b.masterySlow=2
  if(id==='AM03'||id==='AP01')b.wardCharge=Math.max(0,(b.wardCharge??100)-(id==='AM03'?4:5))
  if(id==='AM04'){s.brand=6;s.brander=a}
  if(style==='melee'&&s.brand>0&&s.brander===a){rolled*=1.15;s.brand=0}
  if(id==='TARM'&&s.mark>0&&s.owner===a){s.mark=0;rolled*=1.15}
  if(id==='M09'&&b.root>0&&b.comboOwner===a.id){b.root=0;rolled*=1.15}
  if(roots[id]&&applyRoot(b,roots[id]))b.comboOwner=a.id
  if(['M07','DM04','THRM'].includes(id)&&!b.immunity)b.masterySlow=2
  if(id==='AP06')s.silence=1
  if(s.casting>0&&['A04','S06','D04','AS04','AP06','TSDM'].includes(id)){
    cancelWind(s)
  }
  return rolled
}
