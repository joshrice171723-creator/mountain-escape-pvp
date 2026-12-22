import {craftCommand,skillPose,tickCraft} from './craft.js'
import {woodlandState} from './woodland.js'
import {fishingState} from './angling.js'
import {miningState} from './mining.js'
import {jewelryState} from './jewelry.js'
function refreshSolo(g){
  g.jewelry=jewelryState(g,false)
  g.fishing=fishingState(g)
  g.woodland=woodlandState(g)
  g.mining=miningState(g)
  g.skillPose=skillPose(g)
}

const attached=new WeakSet()
const solo=g=>!g.online&&!g.server&&!g.shared
export function attachSoloProfessions(g){
  if(!solo(g)||attached.has(g))return
  attached.add(g)
  for(const op of ['profession','jewel','enchant','fish','mine','woodcraft']){
    g[op]=(...args)=>{
      if(!solo(g))return false
      const ok=craftCommand(g,[op,...args])
      refreshSolo(g)
      return ok
    }
  }
  refreshSolo(g)
}
export function tickSoloProfessions(g,dt){
  if(!attached.has(g)||!solo(g))return
  if(Number.isFinite(dt)&&dt>0)tickCraft(g,dt)
  refreshSolo(g)
}
