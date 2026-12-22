import {actor} from './game.js'
import {configureCreature} from './district-activate.js'
import {bandCap} from './depth-levels.js'
import {clearLine,region,walkable} from './navigation.js'

export const predators=['Brook spider','Marsh spider','Reef spider','Abyss spider','Glacial spider']
let serial=0
export function hasCatchMob(g){
  return !!g?.catchMob&&g.catchMob.hp>0
}

export function clearCatchMob(g){
  const mob=g?.catchMob
  if(!mob)return
  mob.hp=0
  mob.foe=null
  if(g.targetId===mob.id)g.targetId=null
  if(g.hero.foe===mob.id)g.hero.foe=null
  delete g.hero.aggro[mob.id]
  delete g.catchMob
  if(g.syncCatchActors)g.syncCatchActors()
  else {
    g.rivals=g.rivals.filter(a=>a!==mob)
    g.actors=g.actors.filter(a=>a!==mob)
  }
}

export function hookMonster(g,spot,tier){
  const h=g.hero
  if(!spot||!Number.isInteger(tier)||tier<1||tier>5||g.catchMob||!h.hp||h.dead||
    g.inDuel()||g.shortcut||h.z>=0||h.towerY!=null||Math.hypot(h.x-spot.x,h.z-spot.z)>3.51)return false
  const {mobX:x,mobZ:z}=spot
  if(!Number.isFinite(x+z+spot.x+spot.z+spot.level)||z>=0||!walkable(x,z)||
    Math.hypot(h.x-x,h.z-z)>14||!clearLine(x,z,h.x,h.z))return false
  const cap=bandCap(z),level=Math.max(1,cap-5+tier)
  const mob=actor('catch-'+(++serial),'',x,z,1,tier)
  configureCreature(mob,'spider',level,region(x,z),predators[tier-1])
  Object.assign(mob,{biome:'water',home:{x,z},rank:Math.ceil(level/10),foe:h.id,catchOwner:h.id,
    catchTier:tier,catchLife:90,boosts:{},root:0,poison:0,weaken:0,fragile:0,immunity:0})
  g.catchMob=mob
  if(g.syncCatchActors)g.syncCatchActors()
  else {
    g.rivals.push(mob)
    g.actors.push(mob)
  }
  g.log('Tier '+tier+' · A level '+level+' '+mob.name+' lunges out of the water!')
  return true
}

export function tickCatchMob(g,dt){
  const mob=g.catchMob
  if(!mob)return
  const h=g.hero
  if(!mob.hp||!h.hp||h.z>=0||g.inDuel()||g.shortcut||(mob.catchLife-=dt)<=0||
    Math.hypot(h.x-mob.home.x,h.z-mob.home.z)>18||Math.hypot(mob.x-mob.home.x,mob.z-mob.home.z)>19){
    if(mob.hp&&h.hp)g.log(mob.name+' slips back into the water.')
    clearCatchMob(g)
    return
  }
  // Solo advances every actor in its world loop. Realm catches run separately.
  if(!g.tickSoloProfessions)g.tickActor(mob,dt)
  if(mob.hp)g.fight(mob,h,dt)
  else clearCatchMob(g)
}
