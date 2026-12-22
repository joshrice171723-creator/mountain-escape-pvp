import assert from 'node:assert/strict'
import * as T from 'three'
import {blackLedger} from './vault.js'
import {gradeVault} from './grade.js'
import {vaultOcclusion} from './occlusion.js'
import {vaultRooms} from './layout.js'
import {vaultHeight} from './height.js'
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({data:[],addColorStop(){}})})})}
const root=new T.Group(),update=blackLedger(root)
gradeVault(root)
const hide=vaultOcclusion(root),cam=new T.PerspectiveCamera(65,1.6,.1,400)
const groups=root.children.filter(g=>/^(Arcade|Threshold) /.test(g.name))
for(const height of [2,45]){
 let before=0,after=0
 for(const h of vaultRooms)for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const y=vaultHeight(h.x,h.z)
  cam.position.set(h.x,y+height,h.z)
  cam.lookAt(h.x+x*24,y+2,h.z+z*24)
  cam.updateMatrixWorld()
  update(cam,h,0)
  const visible=groups.filter(g=>g.visible)
  before+=visible.length
  hide(cam)
  after+=groups.filter(g=>g.visible).length
  update(cam,h,0)
  assert.deepEqual(groups.filter(g=>g.visible),visible)
 }
 console.log({height,before,after})
 if(height===2)assert(after<before)
}


