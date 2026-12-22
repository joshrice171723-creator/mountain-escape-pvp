import assert from 'node:assert/strict'
import * as T from 'three'
import {makeRubyKit} from './dragonsteel-ruby.js'
import {dressAlderwatch} from './alderwatch-fit.js'

// The texture has no bearing on geometry checks in Node.
const load=T.TextureLoader.prototype.load
let kit
try{
  T.TextureLoader.prototype.load=()=>new T.Texture()
  kit=makeRubyKit()
}finally{T.TextureLoader.prototype.load=load}
kit.weaponId='sword8'
kit.gloveId='gloves8'
const actor=dressAlderwatch(kit,8),mesh=actor.root.children.find(m=>m.isSkinnedMesh)
const bone=name=>mesh.skeleton.getBoneByName(name)
const equipped={weapon:'sword8',helm:true,armor:true,legs:true,boots:true,gloves:true,cape:true}
const {geometry}=mesh,original=geometry.index.array.slice(),colors=geometry.attributes.color.array.slice()
const holder=part=>{
  let result
  actor.root.traverse(m=>{if(m.geometry===part.children[0].geometry&&m.isMesh)result=m.parent.parent})
  return result
}
const belt=holder(kit.belt),cape=holder(kit.cape),grip=actor.root.getObjectByName('Alderwatch weapon')
assert.equal(belt.parent,bone('Pelvis'))
assert.equal(cape.parent.parent,bone('Chest'))
assert.equal(grip.parent,bone('Right hand'))
const point=new T.Vector3(),inverse=new T.Matrix4()
const pads=kit.shoulders.map(holder),mantle=cape.children[0].children[0]
const cloth=mantle.geometry.attributes.position,local=new T.Matrix4(),sample=new T.Vector3()
let frames=0
for(const mode of ['idle','walk','run','attack','runAttack','special','reactions']){
  let blade=Infinity,heel=Infinity,pad=Infinity
  for(let i=0;i<=120;i++){
    const f=i/120,moving=mode==='walk'||mode.startsWith('run')
    const reactions=mode==='reactions'?{
      switchProgress:Math.min(1,f*4),hurt:f<.25?0:Math.max(0,2-4*f),deathProgress:Math.max(0,2*f-1)
    }:{}
    actor.update({equipped,time:f*4,dt:i?1/60:1,reviewGait:2*Math.PI*f,moving,running:mode.startsWith('run'),
      attack:['attack','runAttack','special'].includes(mode)?1-f:0,specialAttack:mode==='special',...reactions})
    actor.root.updateMatrixWorld(true)
    inverse.copy(bone('Chest').matrixWorld).invert()
    for(let y=65;y<=330;y+=5){
      point.set(0,y,0).applyMatrix4(grip.matrixWorld).applyMatrix4(inverse)
      blade=Math.min(blade,Math.hypot(point.x/87,point.y/110,point.z/69))
    }
    if(mode==='run'){
      const weights=mantle.morphTargetInfluences
      assert.ok(Math.hypot(...weights)>.95,'cape is rigid while running')
      mantle.getVertexPosition(0,sample)
      assert.ok(sample.distanceTo(new T.Vector3().fromBufferAttribute(cloth,0))<.001,'collar detached')
    }
    local.copy(mantle.matrixWorld).invert()
    for(const side of ['Right','Left']){
      point.set(0,-20,-31).applyMatrix4(bone(side+' foot').matrixWorld).applyMatrix4(local)
      for(let j=0;j<cloth.count;j++){
        mantle.getVertexPosition(j,sample)
        heel=Math.min(heel,point.distanceToSquared(sample))
      }
    }
    for(const shoulder of pads){
      point.setFromMatrixPosition(shoulder.matrixWorld).applyMatrix4(inverse)
      pad=Math.min(pad,Math.abs(point.x))
    }
    assert.deepEqual(belt.position.toArray(),[0,36,12])
    frames++
  }
  // The blade centerline must clear the breastplate envelope with room for the edge.
  assert.ok(blade>1.45,mode+' blade crossed chest')
  heel=Math.sqrt(heel)
  assert.ok(Number.isFinite(heel)&&heel>35,mode+' heel reached mantle')
  assert.ok(pad>95,mode+' shoulder guard moved into collar')
  console.log(mode,{blade,heel,pad})
}
const pelvis=mesh.skeleton.bones.indexOf(bone('Pelvis'))
const onPelvis=i=>geometry.attributes.skinIndex.getX(i)===pelvis
const indices=geometry.index.array
for(let i=0;i<indices.length;i+=3)
  assert.ok(!onPelvis(indices[i])||!onPelvis(indices[i+1])||!onPelvis(indices[i+2]),'exposed seat')
actor.update({equipped:{}})
assert.deepEqual(geometry.index.array,original)
assert.deepEqual(geometry.attributes.color.array,colors)
assert.ok(!belt.visible&&!grip.visible&&!cape.visible)
actor.dispose()
console.log('Ruby fit checks passed',frames)
