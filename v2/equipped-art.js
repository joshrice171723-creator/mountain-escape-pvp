import {Group} from 'three'
import {baseItemId} from './gear-instances.js'
import {makeLegendKit} from './legend-atelier.js'
import {makeCelestialKit} from './celestial-atelier.js'
import {dragonsteel} from './dragonsteel-kit.js'

// Cache the five source sets. Each actor clones just the worn attachments.
const sets=new Map()
const signatures=['sword8','greataxe9','warhammer10','bow11','staff12']
function kit(tier){
  if(!sets.has(tier)){
    const source=tier===8?dragonsteel():tier===11?makeCelestialKit():makeLegendKit(tier)
    // Legend attachments share one lacquer material. Keep the illustrated
    // cloak and custom Ruby and sapphire shaders separate.
    if(tier!==8&&tier!==11){
      const plate=source.armor.children[0].material
      plate.roughness=tier===9?.32:tier===10?.54:.38
      plate.metalness=tier===10?.19:.28
      source.cape.children[0].material.roughness=.94
    }
    sets.set(tier,source)
  }
  return sets.get(tier)
}
export function equippedArt(worn,alder=false){
  let result
  for(const [slot,wornId] of Object.entries(worn||{})){
    const id=slot==='armor'||slot==='helm'?baseItemId(wornId):wornId
    if(slot==='helm'&&/^medHelm/.test(id))continue
    // Only signature plates use the sculpted set. Both mail cuts have their own links.
    if(slot==='armor'&&!/^plate\d+$/.test(id))continue
    if(!['helm','armor','legs','gloves','boots','cape','weapon'].includes(slot))continue
    const tier=Number(/(\d+)$/.exec(id)?.[1])
    if(!(tier>=8&&tier<=12)||slot==='weapon'&&signatures[tier-8]!==id)continue
    const source=tier===8&&alder?dragonsteel(true):kit(tier)
    result??={live:true,part:()=>new Group()}
    result[slot]=source[slot]
    if(source.ruby){
      result.rubyParts??={}
      result.rubyParts[slot]=true
      if(slot==='gloves')result.bracer=source.bracer
      if(slot==='boots')result.knee=source.knee
      if(slot==='armor')result.belt=source.belt
      if(slot==='legs')result.hips=source.hips
      if(slot==='weapon')result.weaponSize=source.weaponSize
    }
    if(slot==='armor')result.shoulders=source.shoulders
    if(slot==='boots')result.ankle=source.ankle
  }
  return result
}
