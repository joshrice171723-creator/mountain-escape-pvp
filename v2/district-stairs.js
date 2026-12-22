import {towers,insideTower as inside} from './district-towers-04.js'

// Shared simulation geometry. Each return landing connects the full width of the shaft.
const landing = 1.5, lane = 1.5, epsilon = 1e-8
const northbound = (s,i) => (s.startDirection === 'north') === (i%2 === 0)
const west = (s,i) => (s.startLane === 'west') === (i%2 === 0)
const laneX = (s,i) => west(s,i) ? s.xMin + lane/2 : s.xMax - lane/2
const level = (s,i) => i===s.flights ? s.deckY : s.padY + (s.deckY - s.padY) * (i/s.flights)

export function towerRoute(s) {
  const path = []
  for(let i=0; i<s.flights; i++) {
    const x = laneX(s,i), y = level(s,i), top = level(s,i+1)
    const north = s.zNorth + landing, south = s.zSouth - landing
    const [from,to,turn] = northbound(s,i)
      ? [south,north,north-landing/2] : [north,south,south+landing/2]
    path.push({x,z:from,y}, {x,z:to,y:top}, {x,z:turn,y:top})
    if(i+1<s.flights) path.push({x:laneX(s,i+1),z:turn,y:top})
  }
  return path
}

// Stacked flights occupy the same XZ. Never snap to a different storey.
// The 0.2 center guard separates the lanes only between the two landings.
export function stairFloor(s,x,z,prevY) {
  if(!(x>=s.xMin && x<=s.xMax && z>=s.zNorth && z<=s.zSouth) || !Number.isFinite(prevY)) return null
  const north = s.zNorth + landing, south = s.zSouth - landing
  if(z<=north+epsilon || z>=south-epsilon) {
    const atNorth = z<=north+epsilon
    for(let i=0; i<=s.flights; i++) {
      if(northbound(s,i) === atNorth) continue
      const y = level(s,i)
      if(Math.abs(prevY-y)<=1.1+epsilon) return y
    }
    return null
  }
  const t = (z-north)/(south-north)
  for(let i=0; i<s.flights; i++) {
    if(Math.abs(x-laneX(s,i)) > lane/2+epsilon) continue
    const y = level(s,i+(northbound(s,i) ? 1-t : t))
    if(Math.abs(prevY-y)<=1.1+epsilon) return y
  }
  return null
}

const shaft = (s,x,z) => x>=s.xMin && x<=s.xMax && z>=s.zNorth && z<=s.zSouth
const head = (s,z) => northbound(s,s.flights-1)
  ? z<=s.zNorth+landing+epsilon : z>=s.zSouth-landing-epsilon

function surface(t,x,z,nearY) {
  const {s}=t
  if(!inside(t,x,z)) return null
  if(!shaft(s,x,z)) return Math.abs(nearY-s.deckY)<=1.1 ? s.deckY : null
  return stairFloor(s,x,z,nearY)
}

// Restore only a position already on the measured incline, landing or deck.
// The 1.1 u search in stairFloor is for movement, not a save tolerance.
export function towerLevelAt(x,z,y) {
  if(!Number.isFinite(y)) return null
  for(const t of towers) {
    if(!inside(t,x,z)) continue
    const floor=surface(t,x,z,y)
    if(floor===null || floor<=t.s.padY+epsilon || Math.abs(floor-y)>.001) return null
    return {y:floor,level:Math.abs(floor-t.s.deckY)<epsilon?'deck':'stairs'}
  }
  return null
}

export function towerTransit(a,x,z) {
  if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(a.x)||!Number.isFinite(a.z)) return false
  const elevated=a.towerY!=null
  const t=towers.find(t=>inside(t,a.x,a.z)||inside(t,x,z))
  if(!t) return elevated ? false : null
  const {s}=t
  if(elevated && !towerLevelAt(a.x,a.z,a.towerY)) return false
  // A 0.65 u tick must not skip the 0.2 u center guard or a landing corner.
  const distance=Math.hypot(x-a.x,z-a.z)
  if(distance>Math.hypot(t.width,t.depth)) return false
  const count=Math.max(1,Math.ceil(distance/.1))
  let px=a.x,pz=a.z,y=a.towerY??s.padY
  for(let i=1;i<=count;i++) {
    const u=a.x+(x-a.x)*i/count,v=a.z+(z-a.z)*i/count
    const inShaft=shaft(s,u,v), wasIn=shaft(s,px,pz)
    if(y<=s.padY+epsilon) {
      if(inShaft && v<s.zSouth-landing-epsilon) {
        // Only the west lane rises from the ground landing.
        if(!wasIn || pz<s.zSouth-landing-epsilon || u>s.xMin+lane) return false
        y=stairFloor(s,u,v,s.padY)
        if(y===null) return false
      }
    } else {
      // The deck guards isolate the shaft except at the final return landing.
      if(inShaft!==wasIn && !head(s,inShaft?v:pz)) return false
      const next=surface(t,u,v,y)
      if(next===null || Math.abs(next-y)>.1+epsilon) return false
      y=next
    }
    px=u
    pz=v
  }
  if(y<=s.padY+epsilon) return null
  return towerLevelAt(x,z,y)??false
}


