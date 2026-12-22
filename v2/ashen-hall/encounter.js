import {encounterSpawns} from '../dungeon-encounters.js'
import {vaultRooms} from './layout.js'
import {footprint,impact} from '../dungeon-techniques.js'
import {gridSweep} from '../navigation.js'
import {shotClear} from '../combat-grid.js'

export const magistrate=encounterSpawns(7).find(s=>s.vaultGuardian)
const chamber=vaultRooms.find(room=>room.key==='mages')
const near=(a,b,r)=>Math.hypot(a.x-b.x,a.z-b.z)<=r
// The two wheels share a lockout. A stationary two-tick channel can cancel
// one lance without changing the Magistrate's four-tick vent clock.
export function vaultVents(guard,run){
  let cooldown=2,side=0,ready=0,channel,lance,shield=-1,prism,fork
  const wheels=['M1','M2'].map(key=>run.d.gates.find(p=>p.site===key))
  const forks=run.d.gates.filter(p=>p.site==='Ma'||p.site==='Mb')
  function clearEscape(h){
    return [[4,0],[-4,0],[0,4],[0,-4]].some(([dx,dz])=>gridSweep(h,h.x,h.z,h.x+dx,h.z+dz))
  }
  function cool(nearby,low){
    if(run.tick<ready)return
    const eligible=nearby.slice().sort((a,b)=>String(a.hero.id).localeCompare(String(b.hero.id)))
    for(const g of eligible){
      const h=g.hero
      const wheel=wheels.find((p,i)=>p&&(!low||i===side)&&near(p,h,1.5))
      if(!wheel)continue
      if(channel?.id===h.id&&channel.x===h.x&&channel.z===h.z&&channel.wheel===wheel){
        ready=run.tick+18
        shield=run.tick+6
        channel=null
        g.log('Cooling wheel engaged. The next lance is suppressed for six ticks.')
      }else channel={id:h.id,x:h.x,z:h.z,wheel}
      return
    }
    channel=null
  }
  return (players,dt)=>{
    const nearby=players.filter(({hero:h})=>h.hp>0&&Math.hypot(h.x-chamber.x,h.z-chamber.z)<20)
    if(guard.hp<=0||!nearby.length){
      guard.warning=null
      channel=lance=prism=fork=null
      cooldown=2
      side=ready=0
      shield=-1
      return
    }
    const low=guard.hp*3<=guard.maxHp
    if(guard.hp*3<=guard.maxHp*2)cool(nearby,low)
    if(prism){
      cooldown--
      const grounded=nearby.find(g=>forks.some(p=>near(g.hero,p,1.5)))
      if(grounded&&fork?.id===grounded.hero.id&&near(fork,grounded.hero,0)){
        run.used.add('Grounded')
        for(const g of nearby)g.log('Grounded · the forks absorb the burst.')
        guard.warning=prism=fork=null
        return
      }
      fork=grounded?{id:grounded.hero.id,x:grounded.hero.x,z:grounded.hero.z}:null
      prism.remaining=Math.max(0,prism.remaining-dt)
      if(prism.remaining>1e-8)return
      for(const g of nearby)if(near(g.hero,prism.circles[0],3)&&shotClear(guard,g.hero))impact(g,guard,12)
      guard.warning=prism=fork=null
      return
    }
    if(lance){
      cooldown--
      if(run.tick<=shield||guard.root>0||guard.silence>0){
        lance=guard.warning=null
        shield=-1
        return
      }
      lance.remaining=Math.max(0,lance.remaining-dt)
      if(lance.remaining>1e-8)return
      for(const g of nearby)if(lance.circles.some(c=>near(g.hero,c,c.r))&&shotClear(guard,g.hero))impact(g,guard,10)
      lance=guard.warning=null
      return
    }
    if(!guard.warning){
      if(--cooldown>0)return
      const circles=new Map()
      for(const {hero:{x,z}} of nearby)circles.set(x+','+z,{x,z,r:3.5})
      guard.warning={duration:2.4,remaining:2.4,circles:[...circles.values()]}
      for(const g of nearby)g.log('Floor vents flare in four ticks. Leave the red circles.'+
        (low?' Hold the '+(side?'east':'west')+' wheel for two ticks.':''))
      return
    }
    const w=guard.warning
    w.remaining=Math.max(0,w.remaining-dt)
    if(w.remaining>1e-8)return
    guard.warning=null
    cooldown=9
    for(const g of players){
      const h=g.hero
      if(h.hp<=0||h.immortal||!w.circles.some(c=>near(h,c,c.r)))continue
      // Vents are magic. Training Hitpoints cannot increase incoming damage.
      impact(g,guard,15,'magic')
    }
    if(guard.hp*3>guard.maxHp*2)return
    const target=nearby.find(g=>g.hero.hp>0&&shotClear(guard,g.hero))
    if(low)side=1-side
    if(target&&guard.hp*2<=guard.maxHp&&!run.used.has('Collector ritual')&&clearEscape(target.hero)){
      run.used.add('Collector ritual')
      const {x,z}=target.hero
      prism=guard.warning={kind:'prism',duration:3.6,remaining:3.6,circles:[{x,z,r:3}]}
      for(const g of nearby)g.log('Prism burst in six ticks. Leave the circle or hold a grounding fork for two ticks.')
      return
    }
    if(target&&run.tick>shield){
      lance=guard.warning={kind:'lance',duration:1.8,remaining:1.8,circles:footprint(guard,target.hero,'bolt',12)}
    }else shield=-1
  }
}
