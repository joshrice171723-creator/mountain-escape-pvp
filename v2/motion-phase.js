import {playerScale,strideLength} from './v2-gait.js'
export function stridePhase(distance,human,running,factor=1){
  return distance*2*Math.PI/(playerScale(human)*strideLength(human,+running,factor))
}
