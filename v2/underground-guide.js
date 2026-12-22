import {captains} from './dungeon-tiers.js'
import cards from './dungeon-cards.js'
import {mineZones} from './mine-cards.js'
import {signatureId,sourceTable} from './underground-gear.js'

// Keep the field guide's item pages tied to the same encounter IDs as the host.
export function undergroundGuide(){
  const sources={}
  function record(card,mine){
    const row=sourceTable({name:card.name,encounterId:card.encounterId??card.card})
    if(!row||card.kind==='Alarm'||card.kind==='Patrol')return
    const [name,percent,slots,extra,level,enemy,area,reset]=row
    const add=(id,chance)=>{
      const coords=card.pts.map(([x,z])=>[+x.toFixed(1),+z.toFixed(1)])
      ;(sources[id]??=[]).push({name:enemy,level,area,reset,coords,chance,mine,slots,extra,floor:card.floor})
    }
    add(signatureId(name),percent)
    if(enemy==='Vault guards')add('faultMaul',1.25)
    if(enemy==='Cinder magistrate'){
      add('ledgerSignet',100)
      add(signatureId('Cinderbound robes'),25)
      add(signatureId('Vaultkeeper’s crown'),15)
    }else if(slots===2)add(signatureId(enemy+' mantle'),100-percent)
  }
  for(const card of cards){
    const leader=captains[card.encounterId]
    if(!leader){record(card,false);continue}
    const pos=leader.slot-1
    record({...card,pts:card.pts.filter((_,i)=>i!==pos)},false)
    record({...card,kind:'Boss',name:leader.name,encounterId:card.encounterId+'-boss',pts:[card.pts[pos]]},false)
  }
  for(const mine of mineZones)for(const card of mine.groups)record(card,true)
  return sources
}
