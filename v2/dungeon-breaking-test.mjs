import assert from 'node:assert/strict'
import * as T from 'three'
import {DUNGEONS,dungeonFloor} from './dungeons.js'
import {gridSweep,pathTo,nearestGrid} from './navigation.js'
import {shotClear} from './combat-grid.js'
import {createDungeonFloor} from './dungeon-art.js'

for(const [index,floor] of [[5,4],[6,3]]){
  const d=DUNGEONS[index],pieces=d.cover.filter(t=>t.floor===floor)
  assert.equal(pieces.length,4)
  const surface=new T.MeshStandardMaterial()
  const scene=createDungeonFloor(d,floor,{index,dark:0x111111,glow:0x00ffee,stone:0x544444,metal:0xab7377,trim:0xcccccc},surface)
  const camera=new T.PerspectiveCamera()
  const count=()=>scene.root.children.filter(o=>o.isInstancedMesh).reduce((n,m)=>n+m.count,0)
  for(const t of pieces){
    const {x,z}=t
    const from={x:x-2.5,z:z+.5},to={x:x+2.5,z:z+.5}
    const open={...from,gridOverlay:{instance:'one',revision:1,removed:[t],dungeon:true}}
    const closed={...from,gridOverlay:{instance:'two',revision:1,removed:[],dungeon:true}}
    assert.equal(dungeonFloor(x,z),floor)
    for(const a of [closed,open,closed]){
      const allowed=a===open
      assert.equal(gridSweep(a,a.x,a.z,to.x,to.z),allowed)
      assert.equal(shotClear(a,to),allowed)
      assert.equal(nearestGrid(a,x+.5,z+.5).x===x+.5&&nearestGrid(a,x+.5,z+.5).z===z+.5,allowed)
      const path=pathTo(a.x,a.z,to.x,to.z,false,false,Infinity,a)
      assert.equal(path.length===5&&path.every(p=>p.z===a.z),allowed)
    }
    camera.position.set(x,45,z+10)
    scene.update(camera,from,0,[])
    const before=count()
    scene.update(camera,from,1,[t])
    assert(count()<before)
    scene.update(camera,from,2,[])
    assert.equal(count(),before)
  }
  scene.dispose();surface.dispose()
}
console.log('All eight breakable pieces passed per-run walking, routing, shots, render and reset checks.')
