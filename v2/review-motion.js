import {Game} from './game.js'
import {STEP} from './gameplay-clock.js'
import {tilePose} from './prediction.js'

// A six-tile stretch of the open court. Repeat only at a tick boundary.
// This isolated Game runs production collision and movement without a save.
export function makeReviewMotion(){
  const game=new Game({server:true,shared:true}),h=game.hero
  const start=-49.5,length=6
  let last=0,mode,lap=0
  return (motion,seconds)=>{
    const running=motion==='Run',moving=running||motion==='Walk'
    if(mode!==motion){
      mode=motion
      Object.assign(h,{x:start,z:2.5,upper:false,moving:false,tileTrail:[],route:null})
      game.debtMs=lap=last=0
      game.dx=moving?1:0
      game.dz=0
      game.running=running
      game.energy=100
      game.update(STEP)
    }
    if(h.x===start+length&&game.debtMs+seconds*1000>=STEP*1000-1e-7){
      h.x=start
      lap+=length
      game.energy=100
    }
    game.update(seconds)
    const p=tilePose(h,game.worldTick,game.debtMs)??h
    const distance=lap+p.x-start
    const step=Math.max(0,distance-last)
    last=distance
    return {step,distance,running:!!p.running,moving:step>0}
  }
}
