import assert from 'node:assert/strict'
import {Game} from './game.js'
import {STEP} from './gameplay-clock.js'
import {nearestGrid} from './navigation.js'
import {galleryStep,walkHeight,stairs} from './gallery.js'

// Each short chord has legal endpoints. The middle may cross a solid.
function cross(y,x,z,blocked){
  for(const direction of [-1,1]){
    const hero={galleryY:y,x:x-direction*.07,z}
    assert.equal(walkHeight(hero.x,z,y),y)
    assert.equal(walkHeight(x+direction*.07,z,y),y)
    assert.equal(walkHeight(x,z,y)==null,blocked)
    galleryStep({hero,dx:direction,dz:0,inDuel:()=>false,running:true,energy:100},.14/6.5)
    assert(Math.abs(hero.x-(x+direction*(blocked?-.07:.07)))<1e-9,JSON.stringify({y,x,z,direction}))
  }
}
cross(37,0,355.50005,true)
cross(37,0,355.49,false)
for(const sign of [-1,1]){
  cross(114,sign*4.2,178.701,true)
  cross(114,sign*4.2,178.69,false)
}
 // At the front flat tower, a diagonal can cut through air before reaching the wall.
for(const sign of [-1,1]){
  const a={x:sign*121,z:72},b={x:sign*121.2,z:73.5}
  assert.equal(walkHeight(sign*121.1,72.75,37),null)
  for(const [start,end] of [[a,b],[b,a]]){
    const hero={...start,galleryY:37},g={hero,goal:end,inDuel:()=>false}
    galleryStep(g,.05)
    assert(g.galleryPath.points.length>1)
    for(let i=0;i<300&&g.goal;i++)galleryStep(g,.05)
    assert(Math.hypot(hero.x-end.x,hero.z-end.z)<.001)
  }
}

// Both ground entrances must be reachable from an adjacent tile, then return to a valid tile.
for(const index of [0,4]){
  const g=new Game({server:true,shared:true}),h=g.hero,entry=stairs[index]
  const landing=nearestGrid(h,entry.x,entry.z)
  Object.assign(h,{x:landing.x,z:landing.z-1})
  for(const action of [index,index+1]){
    g.galleryStairs(action)
    assert(g.goal?.galleryStair)
    for(let tick=0;tick<20&&(g.goal||g.flightOfStairs);tick++){
      g.worldTick=(g.worldTick??0)+1
      g.tick(STEP,false)
    }
    assert(!g.goal&&!g.flightOfStairs)
    assert.equal(h.galleryY??0,stairs[action].to.y)
  }
  assert.deepEqual({x:h.x,z:h.z},landing)
}
console.log('Castle roof clearance, diagonal voids and both courtyard stair returns passed')
