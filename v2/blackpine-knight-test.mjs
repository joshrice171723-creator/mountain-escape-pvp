import assert from 'node:assert/strict'
import * as T from 'three'
import {Realm} from './realm.js'
import {DUNGEONS} from './dungeons.js'
import {gridSize,monsterScale} from './creature-size.js'
import {creatureArt} from './dungeon-creatures.js'
import {narrow} from './dungeon-pose-contact.mjs'

const run=new Realm().dungeons.createRun(DUNGEONS[4],null,new Set(['art']),'knight')
const names=['Iron wardens','Marshal Venn']
const actors=run.monsters.filter(a=>names.includes(a.name))
const v=new T.Vector3(),normal=new T.Matrix3()
const local=(o,x,y,z)=>o.localToWorld(new T.Vector3(x,y,z))
const facing=o=>new T.Vector3(0,0,1).transformDirection(o.matrixWorld)

function measure(root){
  let floor=Infinity,height=-Infinity,radius=0,triangles=0
  root.traverseVisible(o=>{
    if(!o.isMesh)return
    const p=o.geometry.attributes.position
    triangles+=p.count/3
    for(let j=0;j<p.count;j++){
      v.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld)
      floor=Math.min(floor,v.y)
      height=Math.max(height,v.y)
      radius=Math.max(radius,v.x*v.x+v.z*v.z)
    }
  })
  assert(Number.isFinite(height)&&Number.isFinite(radius))
  assert(Math.abs(floor)<.00001,'boot contact')
  return {radius:Math.sqrt(radius),height,triangles}
}

for(const name of names){
  const a=actors.find(o=>o.name===name),boss=name===names[1]
  assert.equal(gridSize(a),2)
  const {root,update}=creatureArt(a,4)
  root.scale.setScalar(monsterScale(a))
  root.rotation.y=1.207
  function pose(state){
    update({dt:1/60,...state})
    root.updateMatrixWorld(true)
  }
  pose({})
  const sword=root.getObjectByName('sword'),shield=root.getObjectByName('shield')
  assert.equal(sword.parent.name,'fist')
  assert.equal(shield.parent.name,'fist')
  const {height,triangles}=measure(root)
  assert(height>(boss?2.6:2.2)&&height<(boss?2.8:2.4))
  assert(triangles<6400)
  // The longitudinal ridges are on the thin Z axis. The sharp edges
  // are farther apart along X. Check this against the actual steel.
  const blade=new T.Box3()
  const p=sword.geometry.attributes.position
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i)
    if(v.y>.22)blade.expandByPoint(v)
  }
  assert(blade.max.x>blade.max.z*2)
  const forward=facing(root),ready=local(sword,0,blade.max.y,0)
  const guard=local(sword,0,.128,0),fist=local(sword,0,0,0),pommel=local(sword,0,-.173,0)
  assert(ready.y>guard.y&&guard.y>fist.y&&fist.y>pommel.y)
  assert(ready.clone().sub(fist).dot(forward)>.25)
  let prior=ready,maxFlat=0,minCut=1
  for(let i=0;i<=180;i++){
    pose({attack:1-i/180})
    const flat=new T.Vector3(0,0,1).applyNormalMatrix(normal.getNormalMatrix(sword.matrixWorld))
    const edge=new T.Vector3(-1,0,0).transformDirection(sword.matrixWorld)
    const tip=local(sword,0,blade.max.y,0)
    maxFlat=Math.max(maxFlat,Math.abs(flat.dot(forward)))
    if(i===0)assert(edge.dot(forward)>.9,'ready edge toward enemy')
    if(i>=55&&i<=91)minCut=Math.min(minCut,edge.dot(tip.clone().sub(prior).normalize()))
    if(i===92)assert(tip.dot(forward)>1.4,'cut reaches the target')
    prior=tip
  }
  assert(maxFlat<1e-6,'flats must face sideways')
  assert(minCut>.90,'advancing edge must lead')
  assert(prior.distanceTo(ready)<.001,'return to guard')
  const idleShield=local(shield,0,0,0),yaw=root.rotation.y
  pose({dt:1,warning:{kind:boss?'double':'guard',duration:1.2,remaining:.6}})
  if(boss)assert(local(sword,0,0,0).y>fist.y+.45,'command salute')
  else{
    const raised=local(shield,0,0,0)
    assert(raised.y>idleShield.y+.1&&raised.clone().sub(idleShield).dot(forward)>.13)
    root.rotation.y-=1.64
    pose({dt:1,guarding:{yaw,until:3}})
    assert(facing(shield).dot(forward)>.99,'shield faces the locked lane')
  }
  root.rotation.y=yaw
  let stride=0
  for(let i=0;i<=60;i++){
    pose({dt:i?1/60:1,time:i/30,moving:true,reviewGait:i/60*2*Math.PI})
    stride=Math.max(stride,measure(root).radius)
  }
  assert(stride<gridSize(a)/2,'stride stays in footprint')
  pose({dead:1})
  assert(!root.getObjectByName(name).visible)
  pose({})
  assert(root.getObjectByName(name).visible)
  console.log(name,{height,triangles,maxFlat,minCut,stride})
}
const samples=narrow(4,actors,actors.map(a=>({id:a.id,radius:1.68}))).flatMap(row=>row.checks)
assert(samples.length>0)
assert.deepEqual(samples.filter(s=>s.hits.length),[])
console.log(samples.length,'spawn and adjacent contact checks passed')
