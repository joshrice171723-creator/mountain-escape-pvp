import assert from 'node:assert/strict'
import {View} from './view.js'

// Replay frame timings without requiring a browser or changing saved settings.
const view=Object.assign(Object.create(View.prototype),{
  renderer:{shadowMap:{}},sun:{},contacts:{material:{},visible:true},contactPositions:new Float64Array(384),setTrial(){},resize(){}
})
const frames=(count,dt)=>{for(let i=0;i<count;i++)view.adaptQuality(dt)}
for(const quality of ['low','medium','high','ultra']){
  view.setQuality(quality)
  const start=view.budget
  view.setAdaptiveQuality(false)
  frames(36,.1)
  assert.equal(view.budget,start)
  assert.equal(view.renderer.shadowMap.enabled,quality!=='low')
  view.setAdaptiveQuality(true)
  frames(1,.1)
  frames(7,.016)
  assert.equal(view.budget,start,'An isolated slow frame reduced the resolution')
  view.setQuality(quality)
  frames(8,.1)
  assert.ok(view.underLoad&&view.budget<start)
  assert.equal(view.renderer.shadowMap.enabled,false)
  assert.ok(view.contacts.visible&&view.contacts.material.opacity>0)
  assert.ok(view.contactPositions.every(Number.isNaN),'Cached contact positions must reset on shadow changes')
  frames(24,.1)
  assert.equal(view.budget,360000)
  frames(144,.016)
  assert.equal(view.underLoad,false)
  assert.ok(view.budget>360000)
  const recovering=view.budget
  frames(48,.036)
  assert.ok(view.budget<=recovering,'A slowdown increased the pixel count')
  assert.equal(view.quality,quality)
}
console.log('All presets adapt after eight sustained 100 ms frames and recover on fast frames')
