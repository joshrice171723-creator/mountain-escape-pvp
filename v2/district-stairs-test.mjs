import assert from 'node:assert/strict'
import {stairs as briar} from './district-01.js'
import {stairs as copper} from './district-04.js'
import {stairs as stoneford} from './district-05.js'
import {towerRoute,stairFloor} from './district-stairs.js'

const close = (a,b) => assert.ok(Number.isFinite(a) && Math.abs(a-b)<1e-7, String(a)+' expected '+b)
function traverse(s,path) {
  let y=path[0].y
  for(let i=1;i<path.length;i++) {
    const a=path[i-1], b=path[i]
    const steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.09)
    for(let j=0;j<=steps;j++) {
      const lerp=(start,end)=>start+(end-start)*j/steps
      y=stairFloor(s,lerp(a.x,b.x),lerp(a.z,b.z),y)
      close(y,lerp(a.y,b.y))
    }
  }
  close(y,path.at(-1).y)
}

for(const s of [briar,copper,stoneford]) {
  const route=towerRoute(s), rise=(s.deckY-s.padY)/s.flights
  close(s.xMax-s.xMin,3.2)
  close(s.zSouth-s.zNorth,6.36)
  close(route[0].y,s.padY)
  close(route.at(-1).y,s.deckY)
  assert.equal(route.length,4*s.flights-1)
  // Every other flight returns to this lane. Include the landing slab below it.
  assert.ok(2*rise-.25 >= 3)
  for(let i=0;i<s.flights;i++) {
    const [a,b,c]=route.slice(4*i,4*i+3)
    close(a.x,i%2 ? s.xMax-.75 : s.xMin+.75)
    close(a.z,i%2 ? s.zNorth+1.5 : s.zSouth-1.5)
    close(b.z-a.z,i%2 ? 3.36 : -3.36)
    close(b.y-a.y,rise)
    close(c.z-b.z,i%2 ? .75 : -.75)
    const mid=(s.xMin+s.xMax)/2
    close(stairFloor(s,mid,c.z,c.y),c.y)
    const h=(a.y+b.y)/2, z=(a.z+b.z)/2
    assert.equal(stairFloor(s,mid,z,h),null)
    assert.equal(stairFloor(s,a.x,z,h+1.101),null)
    close(stairFloor(s,a.x,z,h-1.1),h)
    assert.equal(stairFloor(s,a.x,z,NaN),null)
    assert.equal(stairFloor(s,s.xMax+.01,c.z,c.y),null)
    assert.equal(stairFloor(s,s.xMin-.01,c.z,c.y),null)
    assert.equal(stairFloor(s,a.x,s.zSouth+.01,c.y),null)
    assert.equal(stairFloor(s,a.x,s.zNorth-.01,c.y),null)
  }
  traverse(s,route)
  traverse(s,route.reverse())
}
console.log('3 towers passed both ways, including landing turns, guard gaps, vertical separation and floor limits.')
