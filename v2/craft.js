import {gatherHerb} from './profession-sources.js'
import {makeProfession,tickProfessions,cancelProfession} from './professions.js'
import {enchantCommand} from './enchanting.js'
import {makeJewelry,jewelryState} from './jewelry.js'
import {PACK_SIZE} from './pack-size.js'
import {craftData} from './game.js'
import {tickFishing,fishCommand,fishingState} from './angling.js'
import {tickCatchMob} from './fishing-encounter.js'
import {cuttingTarget,woodlandState,woodlandCommand,woodlandBusy,tickWoodland} from './woodland.js'
import {miningForges,miningState,miningCommand,tickMining} from './mining.js'

function interrupt(g,except){
  if(except!=='profession')cancelProfession(g)
  if(g.fishJob&&except!=='fish')fishCommand(g,'stop')
  if(woodlandBusy(g)&&except!=='woodcraft')woodlandCommand(g,'stop')
  if(g.miningJob&&except!=='mine')miningCommand(g,'stop')
}
export function craftCommand(g,[op,action,id='',rod,bait,revision]){
  if(typeof id!=='string'||typeof action!=='string'||g.shortcutBusy?.()||g.inDuel()||g.hero.hp<=0)return false
  interrupt(g,op)
  if(op==='woodcraft'&&action==='axe'){
    if(g.hero.equipped.weapon?.startsWith('hatchet'))return true
    let i=g.bag.findIndex(id=>/^hatchet[0-9]+$/.test(id)&&g.meetsRequirement(id))
    if(i<0){
      if(g.starterAxe){g.log('Starter hatchet claimed. Check your bank, smith one or visit the shop.');return false}
      if(g.usedSlots(g.bag)>=PACK_SIZE){g.log('Free a slot for your hatchet.');return false}
      g.starterAxe=true
      i=g.bag.push('hatchet1')-1
    }
    const ok=g.use(i)
    g.save()
    return ok
  }
  if(op==='profession'&&action==='gather'){
    cancelProfession(g)
    const gathered=gatherHerb(g,id)
    if(gathered)g.save()
    return gathered
  }
  const ok=op==='profession'?action==='make'&&makeProfession(g,id):op==='enchant'?enchantCommand(g,action,id,rod,bait,revision):op==='jewel'?action==='make'&&makeJewelry(g,id):op==='fish'?fishCommand(g,action,id,rod,bait):op==='mine'?miningCommand(g,action,id):woodlandCommand(g,action,id,rod)
  g.craftGesture=null
  if(ok&&['make','salvage','apply','replace','socket','fit','extract','light','fletch','smelt','smith'].includes(action)){
    const smith=op==='profession'||op==='enchant'||op==='jewel'||action==='smelt'||action==='smith'
    const target=smith?miningForges.find(f=>Math.hypot(f.x-g.hero.x,f.z-g.hero.z)<=3.2):null
    g.craftGesture={action:smith?'smith':action,x:target?.x,z:target?.z,until:Date.now()+(op==='profession'?2000:1100)}
  }
  if(ok)g.save()
  return ok
}
export function tickCraft(g,t){
  tickProfessions(g,t)
  if(g.catchMob)tickCatchMob(g,t)
  if(!g.fishJob&&!g.miningJob&&!woodlandBusy(g))return
  if(g.shortcutBusy?.()){interrupt(g);return}
  if(g.fishJob)tickFishing(g,t)
  if(g.miningJob){tickMining(g,t);if(!g.miningJob)g.save()}
  if(woodlandBusy(g)){tickWoodland(g,t);if(!woodlandBusy(g))g.save()}
}
export function skillPose(g){
  if(g.hero.moving||g.hero.hp<=0||g.combatTimer||g.shortcut)return null
  const tree=cuttingTarget(g),rock=g.miningJob?.node,j=g.fishJob
  if(tree)return {action:'cut',x:tree.x,z:tree.z}
  if(rock)return {action:'mine',x:rock.x,z:rock.z}
  if(j?.spot)return {action:'fish',x:j.ground.x,y:j.ground.y,z:j.ground.z,cast:j.cast,period:j.period}
  if(j?.action==='cook')return {action:'cook',x:j.x,z:j.z}
  return g.craftGesture?.until>Date.now()?g.craftGesture:null
}
export function craftState(g,full){
  const fishing=fishingState(g),woodland=woodlandState(g),mining=miningState(g)
  if(!full){
    delete fishing.rods
    delete fishing.baits
    delete woodland.recipes
    delete mining.recipes
    delete mining.picks
    delete mining.forges
  }
  return {...craftData(g),jewelry:jewelryState(g,full),skillPose:skillPose(g),fishing,woodland,mining}
}
