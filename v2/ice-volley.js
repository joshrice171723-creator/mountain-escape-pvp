import {protectedWinner} from './winner.js'
import {ICE_CORRIDOR,ICE_SENTRIES} from './ice-gates.js'
export function iceAxis(z){
  if(z>ICE_CORRIDOR[0][1])return null
  for(let i=1;i<ICE_CORRIDOR.length;i++){
    const [x,a]=ICE_CORRIDOR[i-1],[u,b]=ICE_CORRIDOR[i]
    if(z>=b)return x+(u-x)*(z-a)/(b-a)
  }
  return null
}
export function rampartBlocked(x,z){
  if(z> -896||z< -976||x< -22||x> -4)return false
  const d=Math.abs(x-iceAxis(z))
  return d>6&&d<7.6
}
const guard={id:'ice-battery',name:'Frostwall sentry',species:'golem'}
const windup=1.65
// Static sentries are architecture. One salvo per entrant, one hit per salvo.
// Lock both current and projected footing. A change of direction beats either.
export function volley(g,dt){
  const h=g.hero
  if(!g.iceMember||h.dead||h.hp<=0||h.glider||h.upper||h.towerY!=null||h.shortcutY!=null||
    h.z> -896||h.z< -976||Math.abs(h.x-iceAxis(h.z))>6){
    g.iceShot=null
    g.iceReload=0
    return
  }
  if(g.iceShot){
    const shot=g.iceShot
    shot.left-=dt
    if(shot.left>1e-7)return
    g.iceShot=null
    g.iceReload=.45
    if(!shot.marks.some(([x,z])=>Math.hypot(x-h.x,z-h.z)<=shot.radius))return
    const amount=h.immortal||protectedWinner(h)?0:Math.min(h.hp,Math.ceil(h.maxHp/5))
    h.hp-=amount
    if(amount){h.hurt=1;g.combatTimer=Math.max(g.combatTimer,5)}
    g.emit('damage',h,{amount,sourceId:guard.id})
    if(!h.hp)g.die(h,guard)
    return
  }
  if((g.iceReload=(g.iceReload||0)-dt)>0)return
  const from=ICE_SENTRIES.reduce((a,b)=>Math.abs(a[2]-h.z)<Math.abs(b[2]-h.z)?a:b)
  const marks=[[h.x,h.z]]
  const dir=h.moving?Math.sign(Math.cos(h.yaw))||-1:-1
  for(const d of [6,10.6]){
    const z=h.z+d*dir,x=iceAxis(z)
    if(x!=null)marks.push([x+Math.max(-3,Math.min(3,h.x-iceAxis(h.z))),z])
  }
  g.iceShot={from,marks,left:windup,duration:windup,radius:2.15}
}
