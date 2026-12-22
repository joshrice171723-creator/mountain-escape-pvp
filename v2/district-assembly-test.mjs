import assert from 'node:assert/strict'
import {Scene} from 'three'
import data from './district-data.json' with {type:'json'}
import {pilotGround} from './pilot-ground.js'
import {addDistricts} from './district-assembly.js'

const scene=new Scene()
const batch=addDistricts(scene,pilotGround)
const names=['Briar Vale','Tusk Run','Thornwood','Copper Rise','Stoneford',
  'Bone Hollow','Flint Ridge','Old Cairns','Crag Pass',
  'Dusk Fen','Broken Tor','Iron Reach','Cinder Gulch','Grave March','High Scar',
  ...data.districts.filter(d=>d.build_milestone==='M06').map(d=>d.district)]
assert.equal(data.districts.length,names.length)
assert.equal(batch.groups.length,names.length)
assert.equal(scene.children.length,names.length)
assert.deepEqual(batch.groups.map(g=>g.name),names)
assert.deepEqual(new Set(data.districts.map(d=>d.district)),new Set(names))
const cloudSummit=135.75
assert(Math.abs(pilotGround(193,-886)-cloudSummit)<.01,'Cloudstep summit elevation')
let count=0
for (const group of batch.groups) {
  const d=data.districts.find(row=>row.district===group.name)
  const [w,n,e,s]=d.survey.construction.test_bounds_XZ
  assert(Number.isFinite(pilotGround(...d.survey.center)),group.name+' missing terrain')
  assert(group.children.some(m=>m.name.startsWith('District sites ')),group.name+' missing site geometry')
  assert(group.children.some(m=>m.name.startsWith('District foliage ')),group.name+' missing foliage')
  let triangles=0
  for (const mesh of group.children) {
    const g=mesh.geometry, label=group.name+' '+mesh.name
    const vertices=g.attributes.position.count
    assert(vertices>0&&vertices%3===0,label)
    for (const key of ['position','normal','color']) {
      const attr=g.attributes[key]
      assert(attr.itemSize===3&&attr.count===vertices,label+' '+key)
      assert(attr.array.every(Number.isFinite),label+' nonfinite '+key)
    }
    const {min,max}=mesh.boundingBox??g.boundingBox
    // Allow tree crowns, retaining walls and the far abutment at district seams.
    assert(min.x>=w-12&&max.x<=e+12&&min.z>=n-12&&max.z<=s+12,
      label+' outside survey '+min.toArray()+' / '+max.toArray())
    // Cloudstep spans the High Scar and Cold Barrow survey overlap. Preserve
    // the existing 11.4 units of clearance for crowns and summit structures.
    const cloud=(group.name==='High Scar'||group.name==='Cold Barrow')&&
      max.x>=126&&min.x<=255&&max.z>=-980&&min.z<=-770
    const alpine=group.name==='Pale Watch'||group.name==='Cold Barrow'||group.name==='Icefall'||group.name==='Rime Peaks'
    const ceiling=cloud?cloudSummit+11.4:alpine?102.6*1.25+11.4:120
    assert(min.y>=-10&&max.y<=ceiling&&g.boundingSphere.radius>0,
      label+' elevation '+min.y+'..'+max.y+' (limit '+ceiling+'), radius '+g.boundingSphere.radius)
    triangles+=vertices/3
    count++
  }
  assert(triangles>d.survey.planting.length*10,group.name+' missing construction')
  console.log(group.name,group.children.length,'chunks',triangles,'triangles')
}
assert.equal(count,batch.meshes.length)
batch.cull(5000,5000,100)
assert(batch.meshes.every(m=>!m.visible))
batch.cull(-130,-45,30)
assert(batch.groups.find(g=>g.name==='Briar Vale').children.some(m=>m.visible))
assert(batch.meshes.some(m=>!m.visible))
batch.cull(0,0,Infinity)
assert(batch.meshes.every(m=>m.visible))
// Aim straight through a surveyed trunk, then clear its crown on an elevated deck.
const foliage=batch.groups.find(g=>g.name==='Copper Rise').children.filter(m=>m.name.startsWith('District foliage '))
const tree=data.districts.find(d=>d.district==='Copper Rise').survey.planting[0]
const {x,z}=tree, floor=pilotGround(x,z)
const camera={position:{x:x-1,y:floor+1.4,z}}
const total=foliage.reduce((n,m)=>n+m.instanceMatrix.count,0)/2
const collapsed=()=>foliage.reduce((n,m)=>n+m.count,0)<total
batch.cull(x+1,z,30,camera,floor)
assert(collapsed(),'blocked Copper Rise camera did not cut away a tree')
camera.position.y=floor+22
batch.cull(x+1,z,30,camera,floor+21)
assert(!collapsed(),'elevated camera left an unrelated tree hidden')
camera.position.y=floor+1.4
batch.cull(x+1,z,30,camera)
assert(collapsed(),'ground camera fallback did not cut away a tree')
batch.cull(x+1,z,30)
assert(!collapsed(),'missing camera did not restore tree geometry')
batch.dispose()
assert.equal(scene.children.length,0)
assert.equal(batch.meshes.length,0)
