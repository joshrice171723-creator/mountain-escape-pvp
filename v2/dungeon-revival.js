import {dungeonFloor,dungeonSight} from './dungeons.js'

import {canRestore,restoreBody} from './underground-graves.js'
export function attachRevival(g,players){
  g.canReviveConsentingAlly=(a,b,range=16)=>{
    const victim=players.get(b?.id)
    return a===g.hero&&a.hp>0&&a!==b&&!!g.run&&victim?.run===g.run&&victim.hero===b&&
      g.run.members.has(a.id)&&g.run.members.has(b.id)&&g.sameParty(a.id,b.id)&&
      canRestore(victim)&&b.hp===0&&b.dead>0&&b.reviveConsent===true&&g.actors.includes(b)&&
      a.towerY===b.towerY&&!!a.upper===!!b.upper&&Math.hypot(a.x-b.x,a.z-b.z)<=Math.min(16,range)&&
      dungeonFloor(a.x,a.z)===dungeonFloor(b.x,b.z)&&dungeonSight(a.x,a.z,b.x,b.z)
  }
  g.reviveAlly=(a,b,fraction,range=16)=>{
    if(!(Number.isFinite(fraction)&&fraction>0)||!g.canReviveConsentingAlly(a,b,range))return false
    const victim=players.get(b.id)
    if(!restoreBody(victim))return false
    Object.assign(b,{hp:Math.max(1,Math.floor(b.maxHp*Math.min(.25,fraction))),dead:0,reviveConsent:false,
      root:0,poison:0,poisonTick:0,poisonSource:null,bleed:0,slow:0,weaken:0,fragile:0,hurt:0,foe:null,route:null,moving:false})
    delete b.deathPenalty
    victim.goal=victim.targetId=null
    victim.log('Your party revived you. Your inventory and equipment are restored.')
    victim.emit('heal',b,{amount:b.hp})
    victim.save()
    return true
  }
}
