// Each mark is a square of grid cells. The shared resolver uses combatDistance.
// Lock all positions once, including the last breath tile and every falling star.
const cues={
  'Dragonfire':'Sidestep the flame lane.',
  'Tail sweep':'Run beyond the sweep.',
  'Falling stars':'Move between the stars.',
  'Skyfall slam':'Leave the center. Find a gap between the strikes.'
}
export function aimVesper(a,target){
  const rage=a.hp<=a.maxHp/2
  const step=a.sequence++%4
  const d=Math.hypot(target.x-a.x,target.z-a.z)
  const near=Math.max(Math.abs(target.x-a.x),Math.abs(target.z-a.z))<=6
  const circles=[]
  function mark(x,z,r){
    circles.push({x:Math.floor(x)+.5,z:Math.floor(z)+.5,r})
  }
  const dx=Math.sin(a.yaw),dz=Math.cos(a.yaw)
  let name,duration
  if(step===0||rage&&step===2){
    name='Dragonfire'
    duration=2.4
    const length=Math.max(18,Math.ceil(d))
    for(let i=2;i<length;i+=3)mark(a.x+i*dx,a.z+i*dz,i<8?2:rage?4:3)
    mark(a.x+length*dx,a.z+length*dz,rage?4:3)
  }else if(step===1&&near){
    name='Tail sweep'
    duration=3
    mark(a.x,a.z,6)
  }else if(step===3){
    name='Skyfall slam'
    duration=3.6
    mark(a.x,a.z,5)
    // Leave diagonal lanes between the spokes. The first spoke follows the
    // original target bearing. At range its outer strike reaches the lock tile.
    const count=rage?8:4
    for(let i=0;i<count;i++){
      const angle=a.yaw+2*Math.PI*i/count
      const radius=i===0?Math.max(8,d):8
      mark(a.x+radius*Math.sin(angle),a.z+radius*Math.cos(angle),2)
    }
  }else{
    name='Falling stars'
    duration=3
    mark(target.x,target.z,2)
    const count=rage?5:3
    for(let i=0;i<count;i++){
      const angle=a.yaw+2*Math.PI*i/count
      mark(target.x+7*Math.sin(angle),target.z+7*Math.cos(angle),2)
    }
  }
  return {name,circles,duration,remaining:duration}
}

export function warnVesper(game,w,a){
  for(const g of game.resourceRealm?.players?.values()??[game]){
    if(!game.prison||game.prison.allowed(g.hero,a))
      g.log(w.name+' · '+cues[w.name])
  }
}

export function launchVesper(game,a,w){
  const stars=w.name==='Falling stars'
  if(w.fired||!stars&&w.name!=='Dragonfire'||w.remaining>(stars?1.2:.6)+1e-8)return
  w.fired=true
  a.attack=1
  for(const p of stars?w.circles:[w.circles.at(-1)]){
    game.emit('attack',a,{vesper:true,targetId:a.foe,style:'magic',spell:w.name,
      impactX:p.x,impactZ:p.z,flight:Math.max(0,w.remaining)})
  }
}
