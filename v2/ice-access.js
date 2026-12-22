import {inPrison,inDome} from './prison-site.js'
import {ICE_GATES,ICE_GATE_HALF,ICE_WALL_Z,ICE_CORRIDOR} from './ice-gates.js'

export const insideIce=(x,z)=>Math.abs(x)<=425&&z<=ICE_WALL_Z
const exitZ=ICE_CORRIDOR.at(-1)[1]
const atGate=x=>Math.abs(x-ICE_GATES[0])<=ICE_GATE_HALF
const inGallery=(x,z)=>z>=exitZ&&z<=ICE_WALL_Z&&atGate(x)

// Realm binds this after authentication. Never trust a flag on the saved hero.
export function bindIceAccess(g,allowed,keys=new Set()){
  Object.defineProperty(g,'fireKey',{get:()=>allowed===true&&keys.has(g.hero.id)})
  if(insideIce(g.hero.x,g.hero.z)&&g.hero.z< -1320&&!g.fireKey&&!g.hero.immortal)g.teleportTo()
  Object.defineProperty(g,'iceMember',{value:allowed===true})
  if(!g.iceMember&&(insideIce(g.hero.x,g.hero.z)||inPrison(g.hero.x,g.hero.z)))g.teleportTo()
}

export function iceAccess(g,x,z,mode=false){
  if(!g.iceMember&&inPrison(x,z)){
    if(!g.iceNotice||Date.now()-g.iceNotice>2500){g.iceNotice=Date.now();g.log('Members only. Vesper is sealed inside the forcefield.')}
    return false
  }
  if(g.prison?.sealed()&&inDome(x,z)){
    if(!g.iceNotice||Date.now()-g.iceNotice>2500){g.iceNotice=Date.now();g.log('Crystal dome sealed. Defeat the four active Chain Mages.')}
    return false
  }
  if(!insideIce(x,z)){
    if(mode===true&&insideIce(g.hero.x,g.hero.z)&&z>ICE_WALL_Z&&!atGate(g.hero.x))return false
    return true
  }
  const h=g.hero
  if(mode==='ownerMap'&&g.iceMember&&(h.immortal===true||g.vaultReview))return true
  // Exiting a private dungeon crosses its own map boundary. Only the bound
  // original portal may return a member to the corresponding surface landing.
  if(mode==='return'&&g.iceMember&&g.run?.members.has(h.id)){
    const {index,gateId,gates}=g.run.d,exit=gates[1]
    if((index===5||index===8&&g.fireKey)&&h.returnGate===gateId&&
      Math.hypot(h.x-exit.x,h.z-exit.z)<=1.55&&Math.hypot(x-exit.toX,z-exit.toZ)<=1.5)return true
  }
  const crossing=(h.z< -1320)!==(z< -1320)
  const throughGate=mode===true&&Math.abs(h.x+(x-h.x)*(-1320-h.z)/(z-h.z))<=5
  if((crossing&&!throughGate)||(z< -1320&&!g.fireKey&&!h.immortal)){
    if(!g.iceNotice||Date.now()-g.iceNotice>2500){g.iceNotice=Date.now();g.log(g.fireKey||h.immortal?'Use the Fire Gate at X 0.':'The Fire Gate needs your own bound key from Icefall.')}
    return false
  }
  const walking=mode===true
  let message='The ice region requires membership.'
  if(g.iceMember){
    if(insideIce(h.x,h.z)){
      const from=inGallery(h.x,h.z),to=inGallery(x,z)
      // The far end opens onto the ice field. The gallery walls have no side exits.
      if(!from&&!to)return true
      if(walking&&(from===to||(from?z:h.z)<exitZ))return true
      message='Follow the sentry corridor to its far end or turn back.'
    }else if(walking&&h.z>ICE_WALL_Z&&inGallery(x,z)&&
      atGate(h.x+(x-h.x)*(ICE_WALL_Z-h.z)/(z-h.z))){
      if(g.icefallTime?.()>0)return true
      message='Defeat Vesper to open the central gate for 60 seconds.'
    }else message='Enter through the central ice gate.'
  }
  if(!g.iceNotice||Date.now()-g.iceNotice>2500){
    g.iceNotice=Date.now()
    g.log(message)
  }
  return false
}
