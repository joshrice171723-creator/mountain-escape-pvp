import {createPrison,gateRemaining} from './prison.js'
import {actor} from './game.js'
import {inPrison} from './prison-site.js'
import {devSlot} from './play-mode.js'

// Use the realm encounter with one player. Ward actors live on the surface
// and never enter the persisted rival roster or a private dungeon instance.
export function attachSoloVesper(g){
  function attach(){
    const surface=g.soloSurface??g
    const vesper=surface.rivals.find(a=>a.boss==='dragon')
    const room={vesper,players:new Map([[g.hero.id,g]]),sim:g}
    g.prison=createPrison(room,actor)
    surface.rivals.push(...g.prison.mages)
    if(!g.run)g.actors.push(...g.prison.mages)
    g.icefallTime=()=>gateRemaining(vesper,g.worldTick)
    if(!devSlot&&inPrison(g.hero.x,g.hero.z))g.teleportTo()
    else g.prison.relocate(g.hero)
  }
  attach()
  g.attachSoloVesper=attach
  Object.defineProperties(g,{
    prisonPhase:{get:()=>g.prison.phase},
    prisonLiving:{get:()=>g.prison.living()},
    prisonChannel:{get:()=>g.prison.channel},
    icefallSeconds:{get:()=>Math.ceil(g.icefallTime()/1000)}
  })
}
