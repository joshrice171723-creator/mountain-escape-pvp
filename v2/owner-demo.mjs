import {pilotLanes} from './pilot-ground.js'

// Private, server-authored demonstrations. Only the isolated preview follows these routes.
const walk=(x,z,caption,upper=false)=>({x,z,caption,upper})
const lane=name=>pilotLanes.find(l=>l.name===name).points_XZY
const follow=(points,caption)=>points.map(([x,z])=>walk(x,z,caption))
const bridge=(x,z)=>[
  walk(254.5,-301.609,'Watch the hand ropes and the dip at midspan.',true),
  walk(x,z,'Follow the deck to the opposite landing.')
]
const routes={
  '06-grotto':[walk(140,-257,'Approach the opening between the webs.'),walk(140,-265,'Look through the limestone hall.'),walk(140,-279,'Pass through exit 2, then turn right.'),walk(163,-279,'Follow the bend to the flank road.')],
  '06-crownspan':[...bridge(266,-350),walk(280,-347,'Turn onto the Flint Ridge stairs.')],
  '06-flint':[...bridge(243,-253.218),walk(269,-259,'Take the steps toward Widow Glen.')],
  '06-underpass':[walk(258.95337,-320.3484,'Trace the north end of the lower path.'),
    walk(249.93625,-282.40513,'Pass below the deck to the south exit.'),
    walk(267,-274,'Climb the first flight out of the gorge.')],
  '06-silkline':[{shortcut:'AG06A',caption:'Watch the level 21 crossing over the water.'},
    ...follow(lane('AG06A ordinary').slice(0,-1).reverse(),'Compare the longer return along the bank.')],
  '06-ruin':[walk(102,-257,'Round the eastern pair of columns.'),walk(92,-257,'Check the skyline beyond the pillars.'),walk(92,-248,'Follow the retreat on the western slope.')],
  '06-webfield':[walk(180,-276,'Enter between the silk barriers.'),walk(180,-284,'Check sightlines down the center.'),walk(180,-291,'Leave through the far opening.')]
}
export function newDemo(stop){
  const legs=routes[stop.id]
  if(!legs)return
  return {legs,index:0,still:0,view:{status:'ready',caption:'Watch the route or explore freely.',step:1,total:legs.length,
    yaw:Math.atan2(stop.x-stop.lookX,stop.z-stop.lookZ)}}
}
export function pauseDemo({preview:p,demo:d}){
  p.move(0,0)
  p.goal=p.hero.route=null
  p.hero.running=p.hero.moving=false
  if(d?.view.status==='playing')d.view.status='paused'
}
export function playDemo({preview:p,demo:d}){
  if(!d)return
  p.move(0,0)
  p.goal=p.hero.route=null
  d.still=0
  d.view.status='playing'
  d.view.caption=d.legs[d.index].caption
}
export function tickDemo(trip,dt){
  const {preview:p,demo:d}=trip
  if(d?.view.status!=='playing')return false
  const h=p.hero,leg=d.legs[d.index],view=d.view
  h.moving=false
  function blocked(){
    pauseDemo(trip)
    view.status='blocked'
    view.caption='Path blocked. Start over or explore manually.'
    return true
  }
  let arrived
  if(leg.shortcut){
    if(!p.shortcut&&!p.useShortcut(leg.shortcut))return blocked()
    p.tickShortcut(dt)
    arrived=!p.shortcut
  }else{
    if(!p.goal)p.walk(leg.x,leg.z,leg.upper)
    if(!p.goal||Math.hypot(p.goal.x-leg.x,p.goal.z-leg.z)>.01)return blocked()
    p.running=true
    p.energy=100
    p.step(h,p.goal,0,dt)
    arrived=Math.hypot(h.x-leg.x,h.z-leg.z)<.0001&&!!h.upper===leg.upper
    d.still=h.moving?0:d.still+dt
    if(d.still>1)return blocked()
  }
  h.running=h.moving&&!leg.shortcut
  // Ease the chase camera through turns using the shortest angular distance.
  const delta=h.yaw+Math.PI-view.yaw
  view.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*6)
  if(arrived){
    p.goal=h.route=null
    if(d.index+1===d.legs.length){
      h.running=h.moving=false
      view.status='done'
      view.caption='Route complete. Score it or watch again.'
    }else{
      view.step=++d.index+1
      view.caption=d.legs[d.index].caption
    }
  }
  return true
}
