import assert from 'node:assert/strict'
import * as T from 'three'
import {makeRubyKit} from './dragonsteel-ruby.js'
import {dressAlderwatch} from './alderwatch-fit.js'

const load=T.TextureLoader.prototype.load
let kit
try{
  T.TextureLoader.prototype.load=()=>new T.Texture()
  kit=Object.assign(makeRubyKit(),{weaponId:'sword8',gloveId:'gloves8'})
}finally{T.TextureLoader.prototype.load=load}
const actor=dressAlderwatch(kit,8),body=actor.root.children.find(n=>n.isSkinnedMesh)
const hand=body.skeleton.getBoneByName('Right hand')
const holder=hand.getObjectByName('Alderwatch weapon')
const bracer=body.skeleton.getBoneByName('Right forearm').getObjectByName('Alderwatch gloves')
const sword=holder.getObjectByProperty('isMesh',true),pos=sword.geometry.attributes.position
const {open,closed,plates}=actor.hands
const center=new T.Vector3(0,-32,0),zAxis=new T.Vector3(0,0,1)
const inverse=new T.Matrix4(),local=new T.Matrix4()
let frames=0,drift=0,minThumbVertexRadius=Infinity
const contacts=[]

// Locate the rendered wrap rings, including the weapon child's offset.
// Testing the holder alone would miss a detached mesh or an off-centre hilt.
const rings=new Map()
for(let i=0;i<pos.count;i++){
  const vertex=new T.Vector3().fromBufferAttribute(pos,i)
  if(Math.abs(vertex.y)>28)continue
  if(!rings.has(vertex.y))rings.set(vertex.y,new T.Box3())
  rings.get(vertex.y).expandByPoint(vertex)
}
const wraps=[...rings.values()].map(box=>box.getCenter(new T.Vector3()))
assert.ok(wraps.length>=6,'missing visible handle wraps')
const radius=Math.max(...[...rings.values()].map(box=>box.max.x))

// Each finger, thumb and palm is an independent connected strip. Extract
// ranges from triangle connectivity so the number of rings can change.
const ends=new Map()
for(let j=0;j<actor.handIndices.length;j+=3){
  const tri=actor.handIndices.subarray(j,j+3)
  if(tri[0]<closed[0]||tri[0]>=closed[1])continue
  const i=Math.min(...tri)
  ends.set(i,Math.max(ends.get(i)??i,...tri))
}
const strips=[]
for(let i=closed[0];i<closed[1];){
  let end=i
  for(let j=i;j<=end;j++)end=Math.max(end,ends.get(j)??j)
  strips.push([i,end+1])
  i=end+1
}
assert.equal(strips.length,6,'expected palm, four fingers and thumb')
const thumb=strips.at(-1),fingers=strips.slice(1,5)
const thumbFaces=[]
for(let i=0;i<actor.handIndices.length;i+=3){
  const [a,b,c]=actor.handIndices.subarray(i,i+3)
  if(a>=thumb[0]&&a<thumb[1])thumbFaces.push([a,b,c])
}
// Compare actual triangle surfaces, including the end caps of raised wraps.
const handleFaces=[],ray=new T.Ray(),hit=new T.Vector3()
assert.ok(!sword.geometry.index,'expected the merged Dragonsteel sculpt')
for(let i=0;i<pos.count;i+=3){
  const face=[i,i+1,i+2].map(j=>new T.Vector3().fromBufferAttribute(pos,j))
  const box=new T.Box3().setFromPoints(face)
  if(box.max.y>=-30&&box.min.y<=30)handleFaces.push({face,box})
}
function crosses(a,b){
  for(let i=0;i<3;i++){
    ray.origin.copy(a[i])
    const length=ray.direction.subVectors(a[(i+1)%3],a[i]).length()
    ray.direction.normalize()
    if(ray.intersectTriangle(...b,false,hit)&&hit.distanceTo(ray.origin)<length-1e-6)return true
  }
  return false
}
const skin=i=>body.getVertexPosition(i,new T.Vector3()).applyMatrix4(body.matrixWorld).applyMatrix4(inverse).sub(center)
function visibility(gloved,armed){
  const used=new Set(body.geometry.index.array)
  assert.equal(holder.visible,armed)
  assert.equal(bracer.visible,gloved)
  assert.equal(used.has(open[0]),!armed,'relaxed hand visibility')
  for(const [lo,hi] of strips)for(let i=lo;i<hi;i++)assert.equal(used.has(i),armed,'curled hand visibility')
  for(const [lo,,grasp] of plates)if(body.geometry.attributes.position.getX(lo)<0)
    assert.equal(used.has(lo),gloved&&grasp===armed,'wrong knuckle plates')
}
function frame(gloved,armed,pose={}){
  const equipped={armor:'plate8',legs:'legs8',...(gloved?{gloves:'gloves8'}:{}),...(armed?{weapon:'sword8'}:{})}
  actor.update({...pose,equipped})
  actor.root.updateMatrixWorld(true)
  frames++
  if(!armed)return
  inverse.copy(hand.matrixWorld).invert()
  local.multiplyMatrices(inverse,sword.matrixWorld)
  assert.ok(new T.Vector3(0,1,0).transformDirection(local).dot(zAxis)>.999999,'handle flipped')
  let minZ=Infinity,maxZ=-Infinity
  for(const ring of wraps){
    const p=ring.clone().applyMatrix4(local).sub(center)
    drift=Math.max(drift,Math.hypot(p.x,p.y))
    minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z)
  }
  assert.ok(drift<.001,'visible hilt slipped away from the palm')
  const outer=radius*holder.scale.x
  for(const [lo,hi] of fingers){
    const box=new T.Box3()
    let near=Infinity
    for(let i=lo;i<hi;i++){
      const p=skin(i)
      box.expandByPoint(p)
      near=Math.min(near,Math.hypot(p.x,p.y))
    }
    const z=box.getCenter(new T.Vector3()).z
    assert.ok(minZ<z&&z<maxZ&&box.min.x<-outer&&box.max.x>outer&&box.min.y<-outer&&box.max.y>0,'finger missed handle')
    assert.ok(near>=outer-.1&&near<outer+3,'finger lost contact with the wrap')
  }
  const back=local.clone().invert(),points=[]
  for(let i=thumb[0];i<thumb[1];i++){
    const p=skin(i).add(center).applyMatrix4(back)
    points[i]=p
    minThumbVertexRadius=Math.min(minThumbVertexRadius,Math.hypot(p.x,p.z))
  }
  assert.ok(minThumbVertexRadius>8,'thumb penetrated handle')
  const bounds=new T.Box3()
  for(const indices of thumbFaces){
    const tri=indices.map(i=>points[i])
    bounds.setFromPoints(tri)
    for(const {face,box} of handleFaces)if(bounds.intersectsBox(box)){
      if(crosses(tri,face)||crosses(face,tri)){
        contacts.push({frames,gloved,triangle:indices.map(i=>i-thumb[0]),at:hit.toArray().map(v=>v.toFixed(3))})
        return
      }
    }
  }
}
for(const gloved of [false,true]){
  for(const mode of ['idle','walk','run','attack','runAttack']){
    const moving=mode==='walk'||mode.startsWith('run')
    for(let i=0;i<=48;i++){
      const f=i/48
      frame(gloved,true,{time:f*2,dt:i?1/60:1,reviewPace:+moving,reviewGait:2*Math.PI*f,
        moving,running:mode.startsWith('run'),attack:/attack/i.test(mode)?1-f:0})
      if(!i)visibility(gloved,true)
    }
  }
}
for(const [gloved,armed] of [[true,false],[false,false],[false,true],[true,true],[true,false],[true,true]]){
  frame(gloved,armed)
  visibility(gloved,armed)
}
actor.dispose()
assert.equal(contacts.length,0,'Thumb intersects the visible hilt. First contact '+JSON.stringify(contacts[0]))
console.log('Dragonsteel grip passed',{frames,drift,minThumbVertexRadius})
