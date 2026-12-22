import {towers,towerAt} from './district-towers-04.js'
import {towerLevelAt,towerRoute,towerTransit} from './district-stairs.js'

// Both ends lie on the flat part of the measured landing. Clients can
// request a tower index, but cannot supply a direction, position or height.
export const stairTransfers=Object.freeze(towers.map(({s},index)=>{
  const {x,z,y}=towerRoute(s).at(-1)
  const center=n=>Math.floor(n)+.5
  return Object.freeze({index,s,
    foot:Object.freeze({x:center(s.xMin+.75),z:center(s.zSouth-.75)}),
    top:Object.freeze({x:center(x),z:center(z),towerY:y})})
}))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

export function stairDirection(actor,index){
  const t=Number.isInteger(index)&&stairTransfers[index]
  if(!t||!actor||actor.upper||actor.shortcutY!=null||!(distance(actor,t.foot)<=24))return null
  const tower=towerAt(actor.x,actor.z)
  if(tower&&tower.s!==t.s)return null
  if(actor.towerY==null)return 'up'
  const level=towerLevelAt(actor.x,actor.z,actor.towerY)
  if(!level||tower?.s!==t.s)return null
  if(level.level==='deck')return 'down'
  return level.y<=(t.s.padY+t.s.deckY)/2?'down':'up'
}

export function stairRequest(actor,index){
  const direction=stairDirection(actor,index)
  if(!direction)return null
  const t=stairTransfers[index]
  const onFlight=actor.towerY!=null&&towerLevelAt(actor.x,actor.z,actor.towerY).level==='stairs'
  const entrance=onFlight?{x:actor.x,z:actor.z,towerY:actor.towerY}:direction==='up'?t.foot:t.top
  return {...entrance,stairIndex:index,direction,onFlight}
}

// Re-evaluate the floor after walking. A player on a different flight can
// share the same XZ, so proximity alone is insufficient for a transfer.
export function stairArrival(actor,goal){
  const t=stairTransfers[goal.stairIndex]
  if(!t||stairDirection(actor,goal.stairIndex)!==goal.direction)return false
  const ascending=goal.direction==='up'
  if(goal.onFlight){
    if(actor.towerY!==goal.towerY||distance(actor,goal)>.001)return false
  }else{
    const entry=ascending?t.foot:t.top
    if(ascending?actor.towerY!=null:actor.towerY!==entry.towerY)return false
    if(distance(actor,entry)>.1)return null
    const floor=towerTransit(actor,entry.x,entry.z)
    if(floor===false||(floor?.y??null)!==(entry.towerY??null))return false
  }
  return ascending?t.top:t.foot
}
