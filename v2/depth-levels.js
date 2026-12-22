import {pvpLevel} from './pvp-zones.js'

// Home depth fixes combat stats for the whole life of a spawn. Never reroll
// when a patrol crosses a border or a player pulls a creature uphill.
export const bandCap=z=>z< -1120?100+(pvpLevel(z)-50):Math.max(10,2*pvpLevel(z))
export const ordinaryLevel=(z,seed)=>bandCap(z)-9+Math.abs(Math.trunc(seed))%10
export function eliteLevel(z,seed){
  const cap=bandCap(z)
  return Math.round(cap*(1.4+(Math.abs(Math.trunc(seed))%7)/10))
}
