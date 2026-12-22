import data from './pilot-data.json' with {type:'json'}

const survey=data.districts[5].survey
const homes=new Map(survey.spawns.map(s=>[s.id,s]))
const routes=new Map()
const progress=new WeakMap()

// The construction schedule groups patrols by camp. Each relocated member
// keeps its own surveyed turnaround, even when it starts far from the camp.
for(const camp of survey.construction.patrols){
  for(const id of camp.members){
    const home=homes.get(id)
    if(home?.camp!==camp.id||home.patrol_XZ?.length!==3||routes.has(id))
      throw Error('Invalid scheduled patrol '+id)
    const [start,end,back]=home.patrol_XZ.map(([x,z])=>Object.freeze({x,z}))
    if(start.x!==home.x||start.z!==home.z||back.x!==home.x||back.z!==home.z||
      !(Math.hypot(end.x-start.x,end.z-start.z)<=13))
      throw Error('Invalid patrol bounds '+id)
    routes.set(id,{start,end})
  }
}

export const pilotPatrolSpeed=()=>1.8
export const pilotPursuitLimit=a=>a.pilotCamp==='C30'?8:13

// Call only while idle. Combat and retreat suspend the clock. A displaced
// walker must reach its current endpoint again before it can finish a pause.
export function pilotPatrolGoal(a,dt){
  const route=routes.get(a.pilotId)
  if(!route||a.home?.x!==route.start.x||a.home.z!==route.start.z)return null
  let leg=progress.get(a)
  if(!leg||leg.route!==route){
    leg={route,goal:route.end,elapsed:0}
    progress.set(a,leg)
  }
  if(Math.abs(a.x-leg.goal.x)>1e-6||Math.abs(a.z-leg.goal.z)>1e-6){
    leg.elapsed=0
    return leg.goal
  }
  if(leg.elapsed>=2-1e-9){
    leg.goal=leg.goal===route.end?route.start:route.end
    leg.elapsed=0
  }else leg.elapsed+=dt
  return leg.goal
}
