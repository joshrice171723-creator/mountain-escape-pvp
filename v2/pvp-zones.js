import {OLD_NORTH} from './north-land.js'
// PvP bands span the complete wilderness. Merchant stock has its own tiers.
export const depthStep=1120/50
// Preserve every surveyed band. Each northern row adds five levels over 100 units.
export const terrainDepth=z=>z>=0?0:z>=OLD_NORTH?Math.ceil(-z*50/1120):
  50+Math.min(20,Math.ceil((OLD_NORTH-z)/20))
export const pvpLevel=z=>5*Math.ceil(terrainDepth(z)/5)
export function zoneLevel(area,z){
  if(area==='arena'||z>=0)return 0
  if(area==='rift'||area==='mine')return 0
  return pvpLevel(z)
}
