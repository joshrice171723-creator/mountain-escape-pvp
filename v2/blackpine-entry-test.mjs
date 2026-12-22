import * as T from 'three'
import {entryProps} from './entry-props.js'
import assert from 'node:assert/strict'
import {DUNGEONS,prepareDungeons,dungeonPath,dungeonWalkable} from './dungeons.js'
import {contactSkirt} from './blackpine-trim.js'
import {keepWall,keepFinish} from './blackpine-stone.js'
import {floorPlan} from './dungeon-art.js'

prepareDungeons()
const d=DUNGEONS[4],p=d.room
assert.equal(d.name,'Blackpine Keep')
const {edges}=floorPlan(d,1)
const near=edges.filter(e=>e.vertical?Math.abs(e.k-p.x)<8&&e.b===p.z-27:
  Math.abs(e.k-p.z-p.eastZ)<8&&e.a===p.x+25)
assert.equal(near.length,4,'Two sides of each entrance')
for(const edge of near){
  const pieces=[],finish=keepFinish(1)
  const width=(edge.b-edge.a)/Math.ceil((edge.b-edge.a)/8)
  keepWall((...args)=>pieces.push(args),finish,width,7,1,true,true)
  assert(pieces.some(([kind])=>kind==='ashlar'))
  assert(!pieces.some(([kind,color])=>kind==='gem'||color===finish.glow||color===0x161921))
  assert(pieces.every(([,color,x,y,z,w,h,d])=>Math.abs(x)+w/2<=width/2+.0001&&z-d/2>=-.05))
}
for(const [x,z] of p.cover){
  const points=[],colors=[],a=Math.sign(x)*.31,c=Math.cos(a),s=Math.sin(a)
  contactSkirt(points,colors,x,0,z,1.72,.58,.55,a)
  assert.equal(points.length,72)
  for(let i=0;i<24;i++){
    const u=points[i*3]-x,v=points[i*3+2]-z
    const extra=colors[i*4+3]?0:.55
    assert(Math.abs(Math.abs(u*c-v*s)-1.72-extra)<1e-6)
    assert(Math.abs(Math.abs(v*c+u*s)-.58-extra)<1e-6)
  }
}
// The separate material batch must retain every weapon, crate and bay.
const props=new T.Group(),stone=new T.Group()
entryProps(props,T,{...p,...keepFinish(1)},stone)
assert.equal(props.children.length,8)
assert.equal(stone.children.filter(x=>x.name==='Sill').length,8)
const barriers=stone.children.filter(x=>x.name==='Breached parapet')
assert.equal(barriers.length,p.cover.length)
for(const barrier of barriers){
  const [x,z]=[barrier.position.x,barrier.position.z]
  assert(p.cover.some(([u,v])=>u===x&&v===z))
  const bounds=new T.Box3().setFromObject(barrier)
  // Rubble is partly buried. The structural base itself must sit at grade.
  const base=new T.Box3().setFromObject(barrier.children[0])
  assert(Math.abs(base.min.y)<.001&&bounds.max.y<1.6)
  assert(bounds.min.y>-.09)
  for(const corner of [bounds.min,bounds.max])assert(Math.hypot(x-corner.x,z-corner.z)<2.4)
}
const start={x:p.x,z:p.z+13}
let samples=0
for(const [u,v] of [[p.x,p.z-41],[p.x+28,p.z+p.eastZ]]){
  const route=dungeonPath(start.x,start.z,u,v)
  assert.deepEqual(route.at(-1),{x:u,z:v})
  let a=start
  for(const b of route){
    const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*4)
    for(let i=0;i<=n;i++){
      assert(dungeonWalkable(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))
      samples++
    }
    a=b
  }
}
console.log({jambs:near.length,cover:p.cover.length,samples})
