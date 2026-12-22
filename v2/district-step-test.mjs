import assert from 'node:assert/strict'
import {stairs as briar} from './district-01.js'
import {stairs as copper} from './district-04.js'
import {stairs as stoneford} from './district-05.js'
import {towerRoute,towerLevelAt,towerTransit} from './district-stairs.js'

function walk(actor,dest,s) {
  const {x,z}=actor, dx=dest.x-x, dz=dest.z-z
  const distance=Math.hypot(dx,dz),steps=Math.ceil(distance/.65)
  for(let i=1;i<=steps;i++) {
    const fraction=Math.min(1,i*.65/distance)
    const u=x+dx*fraction,v=z+dz*fraction
    const result=towerTransit(Object.freeze(actor),u,v)
    assert.notEqual(result,false,'Rejected step from '+JSON.stringify(actor)+' to '+[u,v])
    actor={x:u,z:v}
    if(result) {
      actor.towerY=result.y
      assert.deepEqual(towerLevelAt(u,v,result.y),result)
      assert.equal(towerLevelAt(u,v,result.y+.18),null)
    }
  }
  assert.ok(Math.abs((actor.towerY??s.padY)-dest.y)<1e-6,'Wrong floor at '+JSON.stringify(dest))
  return actor
}

for(const [s,width,depth] of [[briar,12.8,10.8],[copper,8.2,8.2],[stoneford,7.2,7.2]]) {
  const route=towerRoute(s), start=route[0], last=route.at(-1)
  const entry={x:start.x,z:start.z+.35,y:s.padY}
  const east=s.xMin+width,south=s.zNorth+depth
  const deck=[{x:s.xMax+.35,z:last.z,y:s.deckY},
    {x:east-.1,z:last.z,y:s.deckY},{x:east-.1,z:south-.1,y:s.deckY}]
  let actor={x:entry.x,z:entry.z}
  const first=towerTransit(actor,actor.x,actor.z-.65)
  assert.equal(first.level,'stairs')
  assert.equal(towerTransit({x:actor.x,z:actor.z-.65,towerY:first.y},entry.x,entry.z),null)
  for(const point of [...route,...deck]) actor=walk(actor,point,s)
  assert.equal(towerTransit(actor,east+.1,actor.z),false)
  assert.equal(towerTransit(actor,actor.x,south+.1),false)
  assert.equal(towerLevelAt(east+.1,actor.z,s.deckY),null)
  for(const point of [...route,...deck].reverse().slice(1)) actor=walk(actor,point,s)
  actor=walk(actor,entry,s)
  assert.equal(actor.towerY,undefined)
  const midZ=(s.zNorth+s.zSouth)/2
  const rise=(s.deckY-s.padY)/s.flights
  const edge={x:s.xMax-.1,z:midZ,towerY:s.padY+1.5*rise}
  assert.equal(towerTransit(edge,s.xMax+.3,midZ),false)
  assert.equal(towerTransit({x:s.xMax+.2,z:midZ,towerY:s.deckY},s.xMax-.1,midZ),false)
  assert.equal(towerTransit({x:s.xMax+.2,z:midZ},s.xMax-.1,midZ),false)
  assert.equal(towerTransit({x:s.xMin+1.4,z:midZ,towerY:s.padY+rise/2},s.xMin+1.9,midZ),false)
  assert.equal(towerTransit({x:s.xMax+.5,z:midZ},s.xMax+.6,midZ),null)
  assert.equal(towerLevelAt(s.xMin+1.6,midZ,s.deckY),null)
  assert.equal(towerTransit({...edge,towerY:edge.towerY+.2},edge.x,midZ),false)
}
assert.equal(towerTransit({x:0,z:2},0,2.65),null)
assert.equal(towerLevelAt(0,2,20.7),null)
console.log('3 towers passed ground, climb, deck, descent, guard, parapet and saved-height checks.')

