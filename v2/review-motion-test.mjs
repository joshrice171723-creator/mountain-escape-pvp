import assert from 'node:assert/strict'
import {makeReviewMotion} from './review-motion.js'
import {stridePhase} from './motion-phase.js'
import {strideLength,playerScale} from './v2-gait.js'
for(const fps of [30,60,120]){
  const motion=makeReviewMotion()
  for(const [name,tiles] of [['Walk',10],['Run',20],['Idle',0],['Walk',10]]){
    let distance=0
    for(let i=0;i<fps*6;i++){
      const sample=motion(name,1/fps)
      assert.ok(Math.abs(sample.step-tiles/(fps*6))<1e-7,name+' frame '+i)
      distance+=sample.step
    }
    assert.ok(Math.abs(distance-tiles)<1e-7)
    for(const human of [true,false]){
      const run=name==='Run'
      const cycles=stridePhase(distance,human,run)/(2*Math.PI)
      assert.ok(Math.abs(cycles*strideLength(human,+run)*playerScale(human)-tiles)<1e-7)
    }
  }
}
console.log('Arena distance and frame continuity passed at 30, 60 and 120 FPS.')
