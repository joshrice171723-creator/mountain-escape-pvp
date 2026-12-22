import {isMineX,MINE_GATES,mineComponent,mineLine} from './mines.js'
import {dungeonAt,DUNGEONS,dungeonFloor,dungeonLine} from './dungeons.js'
export const instanceAt=x=>x<470?'wild':isMineX(x)||x>=470&&x<=530?'mine':dungeonAt(x)||x>=670&&x<=730?'rift':'wild'
export const GATES=[...MINE_GATES,...DUNGEONS.flatMap(d=>d.gates)]

// Validate the snapped destination before a transition can create or detach a party run.
export function validGateLanding(g,p){
  if(!p||!GATES.includes(g)||Math.hypot(p.x-g.toX,p.z-g.toZ)>1.5)return false
  const d=dungeonAt(g.toX)
  if(d)return d.index===g.dungeon&&d===dungeonAt(p.x)&&
    dungeonFloor(p.x,p.z)===(g.nextFloor??(g.kind==='lift'||g.kind==='entry'?1:g.floor))&&
    dungeonLine(g.toX,g.toZ,p.x,p.z)
  if(isMineX(g.toX))return mineComponent(p.x,p.z)===mineComponent(g.toX,g.toZ)&&mineLine(g.toX,g.toZ,p.x,p.z)
  return instanceAt(p.x)==='wild'
}
