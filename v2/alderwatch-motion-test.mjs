import assert from 'node:assert/strict'
import {makeAlderwatch} from './alderwatch-body.js'
import {Group,Vector3} from 'three'
import {signatureWeapons} from './sets.js'

const actor=makeAlderwatch(),mesh=actor.root.children[0]
const {bones}=mesh.skeleton,byName=name=>mesh.skeleton.getBoneByName(name)
const grip=new Group()
grip.name='Alderwatch weapon'
grip.position.set(-6,-18,23)
byName('Right hand').add(grip)
const point=new Vector3(),axis=new Vector3()
let frames=0
function frame(pose){
  actor.update(pose)
  actor.root.updateMatrixWorld(true)
  for(const bone of [...bones,grip]){
    assert.ok(bone.matrixWorld.elements.every(Number.isFinite),bone.name)
    assert.ok(Math.abs(1-bone.quaternion.lengthSq())<1e-6)
  }
  frames++
}
function at(name){
  return point.setFromMatrixPosition(byName(name).matrixWorld).multiplyScalar(280)
}
const range=values=>Math.max(...values)-Math.min(...values)
const head=[],height=[],feet=[]
for(let i=0;i<480;i++){
  frame({time:i/60,dt:1/60})
  head.push(at('Head').x)
  height.push(at('Head').y)
  feet.push(at('Right foot').z)
}
assert.ok(range(head)>12&&range(height)>4,'idle weight shift and breathing')
assert.ok(range(feet)<.1,'idle support foot slid')
for(const running of [false,true]){
  const ankle=[]
  for(let i=0;i<=240;i++){
    frame({moving:true,running,reviewGait:2*Math.PI*(i/240-.27),reviewPace:1,dt:i?1/240:1})
    ankle.push(at('Left foot').clone())
  }
  assert.ok(ankle[0].distanceTo(ankle.at(-1))<.01,'stride does not loop')
  assert.ok(range(ankle.map(p=>p.y))>(running?70:30),'insufficient foot clearance')
  assert.ok(ankle[0].z>75&&ankle[120].z<0,'wrong lead foot')
  assert.ok(ankle.every((p,i)=>!i||p.distanceTo(ankle[i-1])<10),'foot discontinuity')
}
// A straightened knee can snap even when the foot path is continuous.
for(const running of [false,true])for(const factor of [1,running?1.3:1.1]){
  let previous
  for(let i=0;i<=240;i++){
    frame({running,moving:true,reviewGait:2*Math.PI*(i/240-.27),reviewStrideFactor:factor,reviewPace:1,dt:i?1/240:2})
    const knee=at('Left shin').clone()
    const thigh=at('Left thigh').clone().sub(knee)
    const shin=knee.sub(at('Left foot'))
    const flex=thigh.angleTo(shin)*180/Math.PI
    assert.ok(flex>10,'knee locked near contact')
    if(i)assert.ok(Math.abs(previous-flex)<3.6,'abrupt knee extension')
    previous=flex
  }
}
// Exercise a corner, including the +PI/-PI seam, at common display rates.
for(const fps of [30,60,120]){
  const pose={moving:true,running:true,reviewPace:1,reviewGait:.8,dt:1/fps}
  frame({...pose,travelYaw:undefined,dt:2})
  frame({...pose,travelYaw:Math.PI-.001})
  const chest=byName('Chest').quaternion.clone(),foot=at('Left foot').clone()
  frame({...pose,travelYaw:-Math.PI+.001})
  assert.ok(chest.angleTo(byName('Chest').quaternion)<.002,'heading seam kicked the chest')
  const corner={...pose,travelYaw:-Math.PI/2}
  frame(corner)
  const turn=chest.angleTo(byName('Chest').quaternion)
  assert.ok(turn>.07&&turn<.13,'shoulders should follow the turn')
  assert.ok(foot.distanceTo(at('Left foot'))<.001,'corner moved the support foot')
  for(let i=0;i<fps*.3;i++)frame(corner)
  assert.ok(chest.angleTo(byName('Chest').quaternion)<.003,'turn did not settle')
}
for(const weapon of ['',...signatureWeapons]){
  const pose={dt:1/60,time:1,equipped:{weapon},reviewPace:0}
  frame(pose)
  const start=at('Right hand').clone()
  const heavy=/^(warhammer|greataxe)/.test(weapon)
  if(heavy)assert.ok(axis.set(1,0,0).transformDirection(grip.matrixWorld).z>.7,'striking face points forward')
  for(let i=0;i<=120;i++){
    frame({...pose,attack:1-i/120})
    if(heavy){
      const lower=new Vector3(6,-18,23).applyMatrix4(byName('Left hand').matrixWorld).multiplyScalar(280)
      const shaft=new Vector3().setFromMatrixPosition(grip.matrixWorld).multiplyScalar(280)
      shaft.addScaledVector(axis.set(0,1,0).transformDirection(grip.matrixWorld),-53)
      assert.ok(shaft.distanceTo(lower)<12,'off hand lost the shaft')
    }
    if(i===72){
      assert.ok(at('Right hand').z>start.z+65,weapon+' reach')
      if(heavy)assert.ok(axis.set(1,0,0).transformDirection(grip.matrixWorld).y<-.9,'striking face points down')
      if(weapon==='staff12')assert.ok(axis.set(0,1,0).transformDirection(grip.matrixWorld).z>.93,'staff thrust')
    }
  }
  assert.ok(at('Right hand').distanceTo(start)<1e-5,'attack did not recover')
}
// Check the draw against the bow hand, including release and recovery.
const bow={equipped:{weapon:'bow11'},reviewPace:0}
const separation=t=>{
  frame({...bow,attack:1-t})
  return at('Right hand').z-at('Left hand').z
}
const early=separation(.25),full=separation(.59)
assert.ok(full>115&&full>early+35&&separation(.8)<full-35,'bow draw and release')
for(const weapon of signatureWeapons){
  const pose={equipped:{weapon},reviewPace:0,time:.8}
  frame(pose)
  const neutral=at('Head').clone(),ready=at('Right hand').clone()
  frame({...pose,switchProgress:0})
  assert.ok(at('Right hand').distanceTo(ready)>8,weapon+' switch')
  frame({...pose,hurt:.77})
  assert.ok(at('Head').z<neutral.z-25,weapon+' recoil')
  for(let i=0;i<=60;i++)frame({...pose,attack:1-i/60,specialAttack:true})
  assert.ok(at('Right hand').distanceTo(ready)<.001,weapon+' special recovery')
  for(let i=0;i<=45;i++)frame({...pose,deathProgress:i/45})
  assert.ok(at('Head').y<neutral.y-175&&at('Right shin').y>25,weapon+' collapse')
  frame(pose)
  assert.ok(at('Head').distanceTo(neutral)<.001,weapon+' revival')
}
const shield={equipped:{weapon:'sword8',shield:'shield8'},reviewPace:0}
frame(shield)
const guard=at('Left hand').clone()
frame({...shield,hurt:.77})
assert.ok(at('Left hand').y>guard.y+18,'shield did not rise')
console.log('Motion checks passed', {frames,headTravel:range(head),headRise:range(height),footDrift:range(feet)})
actor.dispose()
