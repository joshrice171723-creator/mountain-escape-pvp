import assert from 'node:assert/strict'
import {Raycaster,Vector3} from 'three'
import {ITEMS} from './game.js'
import {fieldHelm} from './field-helm.js'
import {liveAlder} from './live-alder.js'

// Trace inward from both sides to measure the brow, visor and nape.
// The medium cut must expose both eyes, with the nose guard in place.
const ray=new Raycaster(undefined,undefined,0,110)
function depth(mesh,x,y,direction=1){
  ray.set(new Vector3(x,y,110*direction),new Vector3(0,0,-direction))
  const hit=ray.intersectObject(mesh)[0]
  return hit&&110-hit.distance
}
const ids=Object.keys(ITEMS).filter(id=>/^(medHelm|helm|fullHelm)[1-7]$/.test(id))
assert.equal(ids.length,21)
ids.push('medHelm8','medHelm9','medHelm10','medHelm11','medHelm12','kitSolaceVeteranhelm')
for(const id of ids){
  const mesh=fieldHelm(ITEMS[id])
  const copy=fieldHelm(ITEMS[id])
  assert.notEqual(mesh,copy)
  assert.equal(mesh.geometry,copy.geometry)
  for(const x of [-15,15]){
    const eye=depth(mesh,x,36)
    if(id.startsWith('medHelm')){
      assert.equal(eye,undefined,id)
      assert.equal(depth(mesh,0,8),undefined,id)
      assert.ok(depth(mesh,2,36)>45,id)
    }else{
      assert.ok(eye>34,id)
      assert.ok(depth(mesh,x,id==='kitSolaceVeteranhelm'?54:50)>eye,id)
      assert.ok(depth(mesh,x,28)>eye,id)
    }
  }
  assert.ok(depth(mesh,2,0,-1)>45,id)
}
const preserved=['kitSolaceEntryhelm','kitTitanVeteranhelm','underWardenvisor']
for(const helm of [...ids,...preserved,'helm1~0~1~'+'a'.repeat(32)]){
  const equipped={helm,armor:'plate1'}
  const actor=liveAlder({equipped})
  const part=actor.root.getObjectByName('Alderwatch helm')
  assert.equal(part.parent.name,'Head')
  if(preserved.includes(helm))assert.ok(part.isGroup,helm)
  else assert.equal(part.geometry,fieldHelm(ITEMS[helm.split('~')[0]]).geometry,helm)
  actor.update({equipped,hp:100,dt:.016,time:.01})
  assert.ok(part.visible)
  actor.update({equipped,hp:100,dt:.016,time:.02,reviewEquipment:{}})
  assert.ok(!part.visible)
  actor.dispose()
}
console.log('27 field helmets, eye and neck clearance, rig fit, instance and removal passed')
