import assert from 'node:assert/strict'
import * as T from 'three'
import {DUNGEONS,dungeonWalkable} from './dungeons.js'
import {createDungeonFloor,floorPlan} from './dungeon-art.js'
import {portalBounds} from './portal-art.js'

let floors=0,rooms=0,edges=0,peak=0
const surface=new T.MeshStandardMaterial(),camera=new T.PerspectiveCamera()
for(const d of DUNGEONS.filter(d=>d.room)){
  for(const gate of d.gates){
    const b=portalBounds(gate)
    if(gate.kind==='entry'||gate.kind==='exit')assert(b.rift&&b.top===19.7)
    else assert(b.station&&b.top<=2.2&&b.halfWidth<=1.5,gate.name)
  }
  for(const floor of new Set(d.tiles.map(t=>t.floor))){
    const plan=floorPlan(d,floor)
    const tiles=d.tiles.filter(t=>!t.hall&&t.floor===floor)
    for(const t of tiles){
      const area=plan.cells.filter(({x,z,r,s})=>Math.abs((x+r)/2-t.x)<t.w/2&&Math.abs((z+s)/2-t.z)<t.d/2)
        .reduce((a,{x,z,r,s})=>a+(r-x)*(s-z),0)
      assert.equal(area,t.w*t.d,d.name+' missing floor')
    }
    for(const {vertical,side,k,a,b} of plan.edges){
      for(let u=a+.05;u<b;u+=.5){
        const test=v=>vertical?dungeonWalkable(k+side*v,u):dungeonWalkable(u,k+side*v)
        assert(test(-.01)&&!test(.01),d.name+' wall crosses a passage '+[vertical,side,k,a,b,u])
      }
      edges++
    }
    const art=createDungeonFloor(d,floor,{index:d.index,dark:0x111111,glow:0x00ffee,stone:0x544444,metal:0xab7377,trim:0xcccccc},surface)
    const meshes=art.root.children.filter(m=>m.isInstancedMesh)
    assert(meshes.length&&meshes.length<=10)
    for(const q of d.points.filter(q=>q.floor===floor&&!['Portal','Hazard','Cover / station'].includes(q.kind))){
      assert(plan.cells.some(({x,z,r,s})=>x<=q.x&&q.x<=r&&z<=q.z&&q.z<=s),q.label)
      for(const sign of [-1,1]){
        camera.position.set(q.x+sign*16,15,q.z+sign*18)
        art.update(camera,q,0)
        const count=meshes.reduce((a,m)=>a+m.count,0)
        assert(count>0)
        const revisions=meshes.map(m=>m.instanceMatrix.version)
        art.update(camera,q,1)
        assert.deepEqual(meshes.map(m=>m.instanceMatrix.version),revisions)
        for(const m of meshes){
          assert.equal(m.visible,m.count>0)
          if(m.visible)for(const attr of [m.instanceMatrix,m.instanceColor])
            assert.deepEqual(attr.updateRanges,[{start:0,count:m.count*attr.itemSize}])
        }
        peak=Math.max(peak,count)
      }
      rooms++
    }
    for(const mesh of meshes)assert(mesh.instanceMatrix.array.every(Number.isFinite))
    art.update(camera,{x:-1e6,z:-1e6},2)
    assert(meshes.every(m=>!m.visible&&m.count===0))
    const parent=new T.Group()
    parent.add(art.root)
    const resources=new Set(meshes)
    art.root.traverse(o=>{
      if(o.geometry)resources.add(o.geometry)
      if(o.material)resources.add(o.material)
    })
    const disposed=new Set(),onDispose=e=>disposed.add(e.target)
    for(const resource of resources)resource.addEventListener('dispose',onDispose)
    art.dispose()
    assert.equal(parent.children.length,0)
    for(const resource of resources){
      assert.equal(disposed.has(resource),resource!==surface)
      resource.removeEventListener('dispose',onDispose)
    }
    floors++
  }
}
assert.equal(floors,18)
console.log({floors,rooms,edges,peak})
