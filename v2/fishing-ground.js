import {pilotPonds} from './pilot-ground.js'

const levels=new Map(pilotPonds.map(p=>['fish-'+p.name,p.water_Y]))
// Realm time selects two alternating feeding grounds. A complete cycle lasts 780 ticks.
export function feedingGround(site,tick){
  const {waterX:x,waterZ:z,id}=site
  if(site.mine)return {x,z,y:site.works?.26:.09,phase:0}
  const n=Number(id.slice(6)),time=tick+n*137
  const side=time%780<250+(n*97)%281?0:1
  const offset=(side?1:-1)*(n===35||n===36?2.6:1.28)
  const alongX=Math.abs(site.x-x)<Math.abs(site.z-z)
  return {x:x+(alongX?offset:0),z:z+(alongX?0:offset),y:levels.get(id),phase:2*Math.floor(time/780)+side}
}
