import {inDome,PRISON_CENTER} from './prison-site.js'
import {iceAccess} from './ice-access.js'
import {resetAgilityAttempt} from './district-agility.js'
import {courtAt} from './duel-venue.js'
import {pilotUpper} from './pilot-ground.js'
import {isMineX,mineComponent} from './mines.js'
import {dungeonAt,dungeonFloor} from './dungeons.js'
import {nearestGrid,walkable,clampPoint,WILD_HALF,WILD_DEPTH} from './navigation.js'
import {settleTile} from './tile-motion.js'
import {elevation} from './passes.js'
const supported=(x,z,upper=false)=>Number.isFinite(x+z)&&walkable(x,z,upper)&&Number.isFinite(elevation(x,z,upper))
export function teleportOnMap(g,x,z,preferDeck,realm=null){
    if((!g.hero.immortal&&!g.vaultReview&&!realm?.privateMapAccess?.(g))||!realm&&!g.testImmortal)return false
    const tell=text=>{g.mapTravelMessage=text;g.log(text)}
    if(!Number.isFinite(x)||!Number.isFinite(z)||typeof preferDeck!=='boolean')return false
    const dungeon=dungeonAt(x)
    const mine=isMineX(x)
    if(!mine&&!dungeon&&(Math.abs(x)>WILD_HALF||z< -WILD_DEPTH||z>426||z>0&&(z>=72?Math.abs(x)>230:x< -73||x>108)))
      return tell('Choose a point inside the world.')
    const {hero:h}=g,social=realm?.social
    if(g.shortcut||h.glider||h.hp<=0||h.dead>0||social?.duels.busy(h.id)||social?.trades.has(h.id))
      return tell('Finish travel, a duel or a trade before using map teleport.')
    if(mine){
      const network=mineComponent(x,z)
      if(g.run||network===null||mineComponent(h.x,h.z)===null||!walkable(x,z,false))
        return tell('Choose open ground in any mine.')
      const p=nearestGrid(h,x,z)
      if(!p||mineComponent(p.x,p.z)!==network||Math.hypot(p.x-x,p.z-z)>1.5)
        return tell('Choose another tile in this mine.')
      return land(p,'Mine teleport')
    }
    if(dungeon){
      const floor=dungeonFloor(h.x,h.z)
      if(!g.run||g.run.d.index!==dungeon.index||dungeonAt(h.x)!==dungeon||!floor||
         dungeonFloor(x,z)!==floor||!walkable(x,z,false,h.gridOverlay?.removed)||h.gridOverlay?.blocked?.(x,z,false))
        return tell('Choose open ground on your current dungeon floor.')
      const p=nearestGrid(h,x,z)
      if(!p||dungeonFloor(p.x,p.z)!==floor||Math.hypot(p.x-x,p.z-z)>1.5)
        return tell('Choose another tile on this floor.')
      return land(p,'Dungeon teleport · Floor '+floor)
    }
    function clearTravel(){
      resetAgilityAttempt(g)
      settleTile(h)
      g.circuit=null
      delete h.shortcutY
      delete h.logPose
      delete h.obstaclePhase
    }
    function land(p,label){
      g.move(0,0)
      g.goal=g.request=g.targetId=g.flightOfStairs=null
      clearTravel()
      Object.assign(h,p,{upper:false,moving:false,running:false,route:null,foe:null,root:0})
      g.save()
      tell(label+' · X '+p.x+' · Z '+p.z)
      return true
    }
    const upper=preferDeck&&pilotUpper(x,z,x,z,true)
    const p=g.prison?.sealed()&&inDome(x,z)?{x:PRISON_CENTER.x,z:PRISON_CENTER.z+16}:clampPoint(x,z,upper)
    if(!p||!supported(p.x,p.z,upper)||courtAt(p)||Math.hypot(p.x-x,p.z-z)>36)
      return tell('No accessible floor nearby. Choose another point.')
    g.move(0,0)
    if(!iceAccess(g,p.x,p.z,'ownerMap'))return tell("Enter the ice region through a wall gate.")
    for(const actor of (realm?.sim??g).actors)if(actor.foe===h.id)actor.foe=null
    for(const peer of (realm?[realm.sim,...realm.players.values()]:[g])){
      peer.pendingStrikes=peer.pendingStrikes.filter(s=>s.a!==h&&s.b!==h)
    }
    if(g.run&&realm)realm.dungeons.detach(g)
    g.combatTimer=0
    h.foe=null
    h.root=0
    g.request=g.goal=g.targetId=null
    g.flightOfStairs=null
    delete g.hero.galleryY
    delete g.hero.towerY
    clearTravel()
    Object.assign(g.hero,{x:p.x,z:p.z,upper,moving:false,running:false,route:null,returnGate:undefined})
    g.save()
    const adjusted=Math.hypot(p.x-x,p.z-z)>.01
    tell((adjusted?'Nearest open ground':'Map teleport')+' · X '+p.x.toFixed(1)+' · Z '+p.z.toFixed(1)+(upper?' · Deck':''))
    return true
}
