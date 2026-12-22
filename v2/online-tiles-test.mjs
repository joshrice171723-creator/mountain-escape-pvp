import assert from 'node:assert/strict'
globalThis.document={}
globalThis.location={protocol:'http:',hash:''}
const {onlineTiles}=await import('./online.js')
const clock=onlineTiles()
const actor=i=>({id:'hero',hp:10,x:i,z:0,tileTick:i,tileOrigin:{x:i-1,z:0},tileTrail:[{x:i,z:0}]})
let a=actor(1),last=0
for(let ms=0;ms<=1800;ms+=10){
  if(ms===0||ms===560||ms===1220||ms===1800){
    if(ms)a=ms===1800?{...a,tileTick:3}:actor(a.tileTick+1)
    clock.sample(ms===1800?4:a.tileTick,ms)
  }
  clock.render(ms)
  const x=clock.pose({...a})?.x??a.x
  if(ms)assert.ok(x-last>.012&&x-last<.02,`step ${x-last} at ${ms}`)
  else assert.equal(x,0)
  last=x
}
clock.render(1920)
assert.equal(clock.pose(a),undefined)
clock.sample(5,2400)
const turn={...actor(4),tileTick:5,z:1,tileTrail:[{x:4,z:0},{x:4,z:1}]}
clock.render(2722.5)
assert.equal(clock.pose(turn).x,4)
assert.equal(clock.pose(turn).z,0)
assert.equal(clock.pose({...turn,x:55}),undefined)
console.log('Online tile continuity, stop, corner and teleport passed.')
