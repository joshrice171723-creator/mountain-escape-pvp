import patrolOffsets from './dungeon-patrols.js'
import {combatDistance,meleeContact,shotClear} from './combat-grid.js'
import {gridSweep} from './navigation.js'
import {tickTechnique,tickHazards} from './dungeon-techniques.js'

const distance=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))
const usable=a=>a.hp>0&&!a.returnHome&&!a.foe&&!a.vaultGuardian&&a.kind!=='Boss'&&a.kind!=='Mini-boss'&&a.form!=='coinMimic'
const interrupted=a=>a.root>0||a.stun>0||a.silence>0||a.interrupted

// Cover changes are scoped to the private instance. No global floor geometry
// or replay data may leak between simultaneous parties.
export function syncBrokenCover(run,peers){
  if(run.d.index!==5&&run.d.index!==6)return
  const boss=run.monsters.find(a=>a.kind==='Boss')
  const phase=boss?.phase
  const next=phase?.cover?.filter((_,i)=>phase.broken.has(i))??[]
  const previous=run.brokenCover??[]
  if(next.length!==previous.length||next.some((p,i)=>p!==previous[i])){
    run.brokenCover=next
    run.coverRevision=(run.coverRevision??0)+1
    run.bossOverlay=next.length?{instance:run.key,revision:run.coverRevision,removed:next,dungeon:true}:null
    for(const a of run.monsters)install(a)
  }
  for(const g of peers)if(g.run===run)install(g.hero)
  function install(a){
    if(!run.bossOverlay&&!a.gridOverlay?.dungeon||a.gridOverlay===run.bossOverlay)return
    if(run.bossOverlay)Object.defineProperty(a,'gridOverlay',{value:run.bossOverlay,writable:true,configurable:true})
    else delete a.gridOverlay
    a.route=null
  }
}
export function healingThreat(g,actor,effective){
  if(!g.run||!actor?.id||!(effective>0))return
  const active=g.run.monsters.filter(a=>a.hp>0&&a.foe&&!a.returnHome&&shotClear(a,actor))
  for(const a of active){
    const scores=a.threat??={}
    scores[actor.id]=(scores[actor.id]??0)+effective/(2*active.length)
  }
}
// A swap or sidestep during flight cannot change the incoming weapon or direction.
export function encounterMitigation(a,b,style=a.style,origin=a){
  if(b.name==='M2 Silent Judge')b.lastOffense=style
  if(b.name==='M2 Brass Widow'&&b.web&&a.id!==b.web.id){
    b.web.root=0
    b.web=null
  }
  if(b.name==='M1 Coalmaw'&&!b.exposed)return .5
  if(!b.guarding)return 1
  if(b.name==='M2 Silent Judge'){
    if(style!==b.guarding.style)return 1
    b.guarding=null
    return 0
  }
  const angle=Math.atan2(origin.x-b.x,origin.z-b.z)
  return Math.cos(angle-b.guarding.yaw)>=.5?.25:1
}
// Jackals coordinate only while hunting the same visible target. Ordinary
// contact, cooldowns and hit rolls still govern every bite.
const jackalPower=new WeakMap()
function stopHunt(a){
  if(!jackalPower.has(a))return
  a.gearPower=jackalPower.get(a)
  jackalPower.delete(a)
}
function hunt(group,players){
  const pack=group.filter(a=>a.kind==='Pack'&&a.form==='ashJackal'&&!a.temporary)
  for(const a of pack)stopHunt(a)
  for(const g of players){
    const h=g.hero
    if(!h.hp)continue
    const close=pack.filter(a=>a.hp>0&&a.foe===h.id&&!a.returnHome&&!a.quiet&&
      !interrupted(a)&&shotClear(a,h,a.card.detect))
    if(close.length<2)continue
    if(!close.some(a=>a.huntWarned))g.log('Jackals surround you. Split them or use a snuffer.')
    for(const a of close){
      a.huntWarned=true
      jackalPower.set(a,a.gearPower)
      a.gearPower+=Math.ceil(a.level*1.5)
    }
  }
}
export function resetEncounter(a,wipe=false){
  if(a.hp<=0)return
  stopHunt(a)
  delete a.huntWarned
  delete a.rangedPressure
  if(wipe&&a.temporary&&!a.alarmGuard){a.hp=0;return}
  if(wipe)Object.assign(a,a.home,{hp:a.maxHp,patrolTime:null})
  Object.assign(a,{foe:null,route:null,dest:null,warning:null,aggro:{},replyTick:0,flinchReadyTick:0,
    cd:0,engaged:0,ability:null,guarding:null,phase:null,blind:0,returnHome:!wipe,signalled:false,
    assisted:false,caller:null,runner:null,ran:false,healed:false,exposed:0,encounterHold:false,anchor:null,
    web:null,lastOffense:null,recovery:0,nextSpecial:0,restTicks:0,threat:{},lastSpecial:-Infinity})
}
export function patrolRoute(a){
  const m=a.card.motion
  if(!m)return
  const [[x,z],[u,v]]=m.route,dx=u-x,dz=v-z
  const offsets=patrolOffsets[a.encounterId+'-'+a.slot],len=offsets?.length??Math.max(Math.abs(dx),Math.abs(dz))
  const path=[a.home]
  for(let n=1;n<=len;n++){
    const [i,j]=offsets?.[n-1]??[Math.round(dx*n/len),Math.round(dz*n/len)]
    path.push({x:a.home.x+i,z:a.home.z+j})
  }
  return {path,period:2*(len+m.wait),wait:m.wait,offset:m.offset??0,delay:m.delay?m.wait:0}
}
const routes=new WeakMap()
function patrol(a,g,dt){
  if(!a.card.motion||a.root>0)return
  if(!routes.has(a))routes.set(a,patrolRoute(a))
  const {path,period,wait,offset,delay}=routes.get(a)
  const len=path.length-1
  // Offset the first departure, never jump across a camp to catch up.
  a.patrolTime??=offset%period?offset%period-period:0
  if(a.patrolTime<0){a.patrolTime++;return}
  const t=a.patrolTime%period
  const s=Math.max(0,t-delay+1)
  const n=Math.max(0,Math.min(len,s,2*len+wait-s)),p=path[n]
  if(distance(a,p)>0){
    if(distance(a,p)>1){g.step(a,p,1,dt,false,null,1);return}
    if(!gridSweep(a,a.x,a.z,p.x,p.z))return
    g.step(a,p,1,dt,true,null,1)
    if(distance(a,p)>0)return
  }
  a.patrolTime++
}
function wake(a,h,group,assisted=false){
  const link=b=>{
    b.foe=h.id
    b.anchor={x:b.x,z:b.z}
    b.assisted=assisted
    b.blind=0
  }
  link(a)
  for(const b of group)if(b!==a&&b.link===a.link&&usable(b)&&(a.card.hard||shotClear(a,b,8)))link(b)
}
function nearestHelp(a,group,radius,visible=true){
  let best,range=Infinity
  for(const b of group){
    if(!usable(b)||a.link===b.link||b.card.motion&&b.kind==='Patrol')continue
    const d=combatDistance(a,b)
    if(d<=radius&&d<range&&(!visible||shotClear(a,b,radius))){range=d;best=b}
  }
  return best
}
function call(a,g,group,vault,dt,players){
  if(a.assisted||a.returnHome||a.vaultGuardian||a.slot===2&&a.kind==='Patrol'&&!a.card.runner)return
  const beetle=a.encounterId==='M12O-1-G2'
  // A visible archer holding a melee pull behind cover can suppress a retreat.
  // Preserve linked aggro, normal patrol calls and the home leash.
  const pressure=a.rangedPressure
  if((beetle||a.card.runner)&&a.style==='melee'&&pressure?.id===g.hero.id&&
    g.worldTick>=pressure.tick&&g.worldTick-pressure.tick<=12&&
    !meleeContact(a,g.hero)&&shotClear(a,g.hero)){
    a.runner=null
    return
  }
  if(beetle&&!a.ran&&a.hp<=a.maxHp*.5){
    a.ran=true
    const ally=nearestHelp(a,group,16,false)
    if(ally){
      a.runner={ally,wait:2,steps:12,signal:2}
      g.log('The beetle rattles. Bind it before it reaches the pen.')
    }
  }
  if(a.card.runner&&!a.ran&&a.hp<a.maxHp*.2){
    a.ran=true
    const ally=nearestHelp(a,group,30,false)
    if(ally)a.runner={ally,wait:2,steps:30,signal:2}
  }
  const r=a.runner
  if(r){
    if(interrupted(a)||!usable(r.ally)||r.steps<0){a.runner=null;return}
    a.encounterHold=true
    if(r.wait-->0)return
    if(!shotClear(a,r.ally,beetle?2:6)){
      if(r.steps-->0)g.step(a,{x:r.ally.x,z:r.ally.z},1,dt,false,null,1)
      return
    }
    if(--r.signal<=0){
      wake(r.ally,g.hero,group,true)
      a.runner=null
      a.signalled=true
    }
    return
  }
  if(beetle)return
  if(a.kind==='Patrol'&&a.slot===2&&group.some(b=>b.link===a.link&&b.slot===1))return
  // Only a pack leader can howl. Its answering pack cannot call another.
  const howl=vault&&a.kind==='Pack'&&a.form==='ashJackal'&&a.slot===1
  if(a.signalled||!(howl||a.kind==='Patrol'||a.card.motion&&!vault)||a.ability)return
  const radius=howl?a.card.leash:vault?8:6
  const quiet=howl&&(a.quiet||!shotClear(a,g.hero))
  if(!a.caller){
    if(quiet||interrupted(a))return
    const help=howl?group.filter(b=>b.kind==='Pack'&&b.form==='ashJackal'&&!b.quiet&&
      shotClear(b,g.hero,b.card.leash+b.card.attack)):group
    const ally=nearestHelp(a,help,radius)
    if(!ally)return
    a.caller={ally,ticks:3}
    if(howl){
      for(const peer of players)peer.log('Ash jackal howls. Bind it, break sight or use a snuffer within three ticks.')
    }else g.log(a.name==='Iron wardens'?'An Iron Warden whistles. Bind the caller within three ticks.':a.name+' whistles. Bind it within three ticks.')
  }else if(quiet||interrupted(a)||!usable(a.caller.ally)||!shotClear(a,a.caller.ally,radius)||
    howl&&(a.caller.ally.quiet||!shotClear(a.caller.ally,g.hero,a.caller.ally.card.leash+a.caller.ally.card.attack))){
    a.caller=null
    a.signalled=true
  }else if(--a.caller.ticks<=0){
    wake(a.caller.ally,g.hero,group,true)
    a.caller=null
    a.signalled=true
  }
  a.encounterHold=true
}
function leashDistance(a){
  if(a.kind==='Boss'){
    const [w,d]=a.arena??[42,42]
    return Math.abs(a.x-a.home.x)<=w/2&&Math.abs(a.z-a.home.z)<=d/2?0:Infinity
  }
  if(a.kind!=='Patrol')return distance(a,a.home)
  const [[x,z],[u,v]]=a.card.motion.route
  return Math.max(0,Math.min(x,u)-a.x,a.x-Math.max(x,u),Math.min(z,v)-a.z,a.z-Math.max(z,v))
}
// Lookouts watch the width of a guarded crossing. Their stationary partners
// retain the shorter pull radius so players can isolate a returning lookout.
export function detectionRange(a){
  if(a.quiet)return 3
  const lookout=a.card.motion&&(a.kind==='Pack'||a.kind==='Patrol')&&a.form!=='coinMimic'
  if(!lookout)return a.card.detect
  // The west bell's northern edge lies 13 tiles from the Choir shade patrol.
  return Math.max(a.encounterId==='M12T-3-G2'?14:12,a.card.detect)
}
// A runner can cross a visible opening and finish behind cover in one tick.
// Only inspect actual movement from this tick, never a stale trail after a warp.
export function detectsPlayer(a,h,tick){
  const reach=detectionRange(a)
  if(shotClear(a,h,reach))return true
  if(tick==null||h.tileTick!==tick||h.tileTrail?.length!==2)return false
  const [via,end]=h.tileTrail
  return end.x===h.x&&end.z===h.z&&distance(via,h)===1&&shotClear(a,via,reach)
}
function target(a,players){
  let best=players.find(g=>g.hero.hp>0&&g.hero.id===a.foe)
  if(best&&a.kind!=='Boss'&&!a.runner&&combatDistance(a,best.hero)>a.card.leash+a.card.attack)best=null
  let threat=a.threat?.[best?.hero.id]??best?.hero.aggro?.[a.id]??0,nearest=Infinity
  for(const g of players){
    if(g.hero.hp<=0)continue
    const h=g.hero,d=combatDistance(a,h)
    if(d>detectionRange(a)+1||!detectsPlayer(a,h,g.worldTick))continue
    const score=a.threat?.[h.id]??h.aggro?.[a.id]??0
    if(!best||score>threat*1.2||!a.foe&&score===threat&&d<nearest){
      best=g
      nearest=d
      threat=score
    }
  }
  return best
}
export function tickEncounters(run,floors,dt){
  const vault=run.d.index===7
  for(const a of run.monsters)if(a.hp<=0)a.warning=a.ability=null
  for(const [floor,players] of floors){
    const group=run.monsters.filter(a=>a.floor===floor&&a.hp>0)
    tickHazards(run,floor,players,group)
    // Apply both snuffers before evaluating callers and recipients in roster order.
    for(const a of group)if(a.form==='ashJackal'){
      const snuffer=a.home.x<7991?'Ja':'Jb'
      const age=run.tick-(run.activations.get(snuffer)??-Infinity)
      a.quiet=age>=0&&age<10
    }
    for(const a of group){
      const view=players.find(g=>g.hero.hp>0)
      if(!view||view.run!==run)break
      a.encounterHold=false
      if(a.returnHome){
        if(distance(a,a.home)>0)view.step(a,a.home,1,dt,false,null,1)
        else if(++a.restTicks>=4){a.returnHome=false;a.hp=a.maxHp;a.patrolTime=null}
        continue
      }
      const g=target(a,players)
      if(!g){
        if(a.engaged||a.foe)resetEncounter(a)
        else patrol(a,view,dt)
        continue
      }
      if(!a.engaged&&!a.assisted)wake(a,g.hero,group)
      a.foe=g.hero.id
      a.engaged=(a.engaged||0)+1
      a.blind=shotClear(a,g.hero)?0:(a.blind||0)+1
      if(!a.runner&&(leashDistance(a)>a.card.leash||a.blind>=(vault?6:10))){
        resetEncounter(a)
        continue
      }
      if(a.vaultGuardian)continue
      call(a,g,group,vault,dt,players)
      if(!a.encounterHold)tickTechnique(run,a,g,players,group,dt,()=>{
        if(a.signalled||a.assisted)return
        const ally=nearestHelp(a,group,6)
        if(ally)wake(ally,g.hero,group,true)
        a.signalled=true
      })
    }
    if(vault)hunt(group,players)
  }
}
