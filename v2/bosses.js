import {creatureArmor} from './creature-armor.js'
import {rescaleHealth} from './progression.js'
import {aimVesper,launchVesper,warnVesper} from './vesper-patterns.js'
import {monsterProfile} from './monster-ranges.js'
import {combatDistance} from './combat-grid.js'
import {protectedWinner} from './winner.js'
import {SUMMIT} from './summit-site.js'
import {clampPoint} from './navigation.js'
import {concealedFrom} from './mastery-visibility.js'
export const bosses=[
  {key:'titan',species:'golem',name:'Faultline Titan',x:-17,z:-750,level:124,hp:390,gold:550},
  {key:'dragon',species:'wyrm',name:'Vesper, the Last Dragon',x:-13,z:-865,level:160,hp:920,gold:1250},
  {key:'nyra',species:'wolf',name:'Nyra Moonclaw',x:-180,z:-866,level:155,hp:510,gold:850},
  {key:'selene',species:'wolf',name:'Selene Moonclaw',x:172,z:-1004,level:178,hp:625,gold:1050},
  {key:'kaia',species:'wolf',name:'Kaia Moonclaw',x:246,z:-758,level:134,hp:420,gold:620},
  {key:'titan',species:'golem',name:'Skyhold Warden',x:SUMMIT.x,z:SUMMIT.z,level:19,hp:52,gold:65}
]
export const dragons=[
  {key:'hydra',name:'Amethyst Hydra',level:168,hp:575,gold:950,heads:3,damage:22},
  {key:'baby',name:'Ember Hatchling',level:66,hp:130,gold:140,heads:1,damage:8},
  {key:'twin',name:'Twin Azure Drake',level:146,hp:470,gold:740,heads:2,damage:18}
]
export const bossRadius={selene:1.6,kaia:1.6,nyra:1.6,titan:3.6,dragon:7.5,baby:.6,twin:2,hydra:3}

export function prepareBoss(a,b){
  Object.assign(a,{name:b.name,...(b.heads?{dragonType:b.key}:{boss:b.key}),hp:b.hp,maxHp:b.hp,gold:b.gold,level:b.level,beastSkill:b.level,
    warning:null,sequence:0,cd:1.2,defence:Math.floor(b.level/4)})
  a.resistances=creatureArmor(b.name,a.species,a.defence)
}

// Keep the Titan model and saved identifier. Balance the summit separately.
const isWarden=a=>a.boss==='titan'&&a.name==='Skyhold Warden'
export function refreshBoss(a){
  if(!a.boss&&!a.dragonType)return
  const b=(a.dragonType?dragons:bosses).find(b=>b.name===a.name)
  if(!b||a.level===b.level&&a.maxHp===b.hp)return
  const hp=rescaleHealth(a.hp,a.maxHp,b.hp)
  const {cd,sequence}=a
  prepareBoss(a,b)
  Object.assign(a,{hp,cd,sequence})
}

export const powerByBoss={titan:14,dragon:29,nyra:20,selene:24,kaia:17}
const specials={'Tail sweep':'tailSweep','Moonclaw leap':'moonclawLeap','Crescent fan':'crescentFan',
  'Sun cleave':'sunCleave','Solar cross':'solarCross'}

function aim(a,target){
  if(a.boss==='dragon')return aimVesper(a,target)
  const rage=a.hp<=a.maxHp/2
  const alternate=a.sequence++%2, circles=[]
  const dx=Math.sin(a.yaw),dz=Math.cos(a.yaw)
  function mark(x,z,r){circles.push({x:Math.floor(x)+.5,z:Math.floor(z)+.5,r})}
  let name
  const distance=Math.hypot(target.x-a.x,target.z-a.z)
  if(isWarden(a)){
    name=alternate?'Earthshatter':'Fault line'
    if(alternate)mark(a.x,a.z,5)
    else mark(target.x,target.z,1.75)
  }else if(a.boss==='selene'){
    if(alternate){
      name='Winter crown'
      const count=Math.max(8,Math.ceil(2*Math.PI*distance/3.2))
      for(let i=0;i<count;i++){
        const angle=a.yaw+i*2*Math.PI/count
        mark(a.x+distance*Math.sin(angle),a.z+distance*Math.cos(angle),rage?2.2:1.8)
      }
    }else{
      name='Lunar frost'
      mark(target.x,target.z,rage?3.6:3)
      for(const side of [-5,5])mark(target.x+side*dz,target.z-side*dx,rage?2.8:2.3)
    }
  }else if(a.boss==='kaia'){
    if(alternate){
      name='Solar cross'
      mark(target.x,target.z,2)
      for(const d of [-6,-3,3,6]){
        mark(target.x+d,target.z,rage?2.2:1.8)
        mark(target.x,target.z+d,rage?2.2:1.8)
      }
    }else{
      name='Sun cleave'
      for(let d=0;d<=distance+3;d+=2.5)mark(a.x+d*dx,a.z+d*dz,rage?2.5:2)
    }
  }else if(a.boss==='nyra'){
    if(!alternate){
      name='Moonclaw leap'
      const landing=clampPoint(target.x,target.z)
      mark(landing.x,landing.z,rage?3.5:3)
    }else{
      name='Crescent fan'
      const count=rage?3:2
      for(let i=-count;i<=count;i++){
        const angle=a.yaw+i*.38
        mark(a.x+distance*Math.sin(angle),a.z+distance*Math.cos(angle),2.1)
      }
    }
  }else if(a.dragonType&&alternate&&distance<bossRadius[a.boss||a.dragonType]+2){
    name='Tail sweep'
    mark(a.x,a.z,bossRadius[a.boss||a.dragonType]+3)
  }else if(a.dragonType){
    name='Dragonfire'
    const {heads}=dragons.find(d=>d.key===a.dragonType)
    for(let i=0;i<heads;i++){
      const side=(i-(heads-1)/2)*3
      mark(target.x+dz*side,target.z-dx*side,rage?2.6:2.1)
    }
  }else if(alternate&&distance<7){
    name='Earthshatter'
    mark(a.x,a.z,rage?8:7)
  }else{
    name='Fault line'
    for(let i=-2;i<=2;i++)mark(target.x+i*3*dx,target.z+i*3*dz,2.25)
    if(rage)for(const i of [-1,1])mark(target.x+i*3*dz,target.z-i*3*dx,2.25)
  }
  const duration=name==='Earthshatter'||name==='Tail sweep'?3:2.4
  return {name,circles,duration,remaining:duration}
}

function bossTarget(game,a){
  const limit=a.boss==='dragon'?monsterProfile(a).attack:a.foe?21:monsterProfile(a).detect
  let target=null,highest=-1
  const players=game.resourceRealm?.players?.values()??[game]
  for(const g of players){
    const b=g.hero
    if(g.run||!b.hp||protectedWinner(b)||concealedFrom(a,b)||!!a.upper!==!!b.upper||
       combatDistance(a,b)>limit||game.prison&&!game.prison.allowed(a,b)||
       a.boss==='nyra'&&Math.hypot(b.x-a.home.x,b.z-a.home.z)>12)continue
    const threat=b.aggro?.[a.id]||0
    if(threat>highest||threat===highest&&String(b.id)<String(target.id)){highest=threat;target=b}
  }
  return target
}

// Resolve the fixed footprint once, even where several circles overlap.
export function fightBoss(game,a,dt){
  const target=bossTarget(game,a)
  const vesper=a.boss==='dragon'
  if(!target&&!(vesper&&a.warning)){
    a.foe=a.warning=null
    if(a.boss==='nyra')Object.assign(a,a.home)
    return
  }
  const w=a.warning
  if(w){
    w.remaining=Math.max(0,w.remaining-dt)
    if(w.name==='Moonclaw leap'&&w.remaining<=.4){
      // Lock the landing point at windup. Finish there even if the target dodges.
      const t=Math.min(1,1-w.remaining/.4)
      w.origin??={x:a.x,z:a.z}
      const landing=w.circles[0]
      a.x=w.origin.x+(landing.x-w.origin.x)*t
      a.z=w.origin.z+(landing.z-w.origin.z)*t
    }
    if(vesper)launchVesper(game,a,w)
    else if(w.name==='Dragonfire'&&!w.fired&&w.remaining<=.65){
      w.fired=true
      a.attack=1
      const points=a.dragonType?w.circles:[w.circles.at(-1)]
      for(const p of points)game.emit('attack',a,{targetId:a.foe,style:'magic',spell:'Dragonfire',impactX:p.x,impactZ:p.z,flight:.65})
    }
    if(w.remaining>1e-8)return
    game.emit("areaImpact",a,{technique:w.name,circles:w.circles,...(vesper?{vesper:true}:{})})
    a.warning=null
    a.cd=a.hp<=a.maxHp/2?1.2:1.8
    const type=a.boss==='nyra'||a.boss==='kaia'?'slash':
      w.name==='Tail sweep'||vesper&&w.name==='Skyfall slam'||a.boss==='titan'?'crush':'magic'
    const style=type==='magic'?'magic':'melee'
    const element=w.name==='Dragonfire'?'Fire':a.boss==='selene'?'Frost':undefined
    if(!w.fired){
      a.attack=1
      const attack=a.boss==='selene'?{style:'magic',spell:'frost'}:{style:'melee',special:specials[w.name]}
      game.emit('attack',a,{targetId:a.foe,areaResolved:true,...attack,...(vesper?{vesper:true,technique:w.name}:{})})
    }
    const power=isWarden(a)?4:a.dragonType?dragons.find(d=>d.key===a.dragonType).damage:powerByBoss[a.boss]
    for(const b of game.actors){
      if(protectedWinner(b)||!b.hp||!!a.upper!==!!b.upper||game.prison&&!game.prison.allowed(a,b)||(!b.player&&b!==game.hero)||!w.circles.some(c=>combatDistance(c,b)<=c.r))continue
      // Keep the boss's armour curve. Apply active defences once, before capping damage at current HP.
      const armor=Math.max(-63,b.resistances?.[type]??0)
      const rolled=Math.ceil(power*(a.hp<=a.maxHp/2?1.25:1)/(1+armor*.005))
      game.resolveStrike({a,b,style,element,projectile:!!w.fired,rolled,secondary:true})
    }
    return
  }
  a.foe=target.id
  a.yaw=Math.atan2(target.x-a.x,target.z-a.z)
  // Detection may extend beyond casting distance. A locked warning still
  // resolves at its original position when the target runs away.
  const aimTiles=monsterProfile(a).attack
  if(a.cd<=1e-8&&combatDistance(a,target)<=aimTiles){
    a.warning=aim(a,target)
    if(vesper)warnVesper(game,a.warning,a)
  }
}
