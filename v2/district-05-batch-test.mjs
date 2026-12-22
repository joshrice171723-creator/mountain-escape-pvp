import {checkBatch} from './district-batch-checks.mjs'
import {pilotTravel,pilotCover,pilotWet,pilotBlocked} from './pilot-ground.js'

// Compact records omit Widow Glen. Never infer zone IDs from array positions.
const zones=[
  ['11','Dusk Fen',312,29,1,1,2],
  ['12','Broken Tor',134,26,1,0,2],
  ['13','Iron Reach',251,31,2,0,2],
  ['14','Cinder Gulch',182,30,2,1,0],
  ['15','Grave March',222,25,2,1,0],
  ['16','High Scar',200,25,1,0,2]
]

function landmarks({check,close,passage}){
  for(const offset of [-1.98,0,1.98]){
    passage('Dais return',-326,-600+offset,-312,-600+offset,7.5)
    for(let x=-326;x<=-312;x++)check(close(pilotTravel(x,-600+offset),6,.025),'Dais grade',x,offset)
  }
  check(pilotCover(-266,24,-600,-256,24,-600),'Broken arch crown')
  passage('Broken arch clearance',-266,-600,-256,-600,12.75)
  for(const x of [186,190,194]){
    passage('South bridge',x,-592,x,-615,7.5)
    for(let z=-592;z>=-613;z--)
      check(close(pilotTravel(x,z),6,.025),'Bridge deck',x,z,pilotTravel(x,z))
  }
  // Do not compare the bed height with the deck, or require a floor under open water.
  for(const [x,z] of [[152,-640],[228,-640],[190,-677],[179,-602],[201,-602]]){
    check(pilotWet(x,z)&&pilotBlocked(x,z),'Open moat',x,z)
  }
  for(const x of [164,216])check(pilotCover(x-2,7,-640,x+2,7,-640),'Curtain cover',x)
  for(let dx=-10;dx<=10;dx++)for(let dz=-10;dz<=10;dz++)
    if(dx*dx+dz*dz<=100)check(!pilotBlocked(190+dx,-629+dz),'Capture disk',190+dx,-629+dz)
  passage('Keep return',190,-629,190,-655,7.6)
  passage('Drake apron',259,-806,259,-809)
}

checkBatch('M05',zones,[-560,-672,-784,-896],landmarks)
