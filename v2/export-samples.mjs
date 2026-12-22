// Export the original in-engine meshes as portable, posed GLBs for art review.
// Animation and equipment changes remain in actors.js, outside this static pack.
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {makeActor} from './actors.js'
import {lootChest} from './loot-chest.js'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
globalThis.FileReader=class {
  async readAsArrayBuffer(data){this.result=await data.arrayBuffer();this.onloadend?.()}
}
const dir=process.argv[2]||'../samples'
await mkdir(dir,{recursive:true})
const exporter=new GLTFExporter()
async function save(name,geo){
  geo.computeBoundingBox()
  const center=geo.boundingBox.getCenter(new T.Vector3())
  geo.translate(-center.x,-geo.boundingBox.min.y,-center.z)
  geo.deleteAttribute('normal')
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,roughness:.79})
  const model=new T.Mesh(geo,mat)
  model.name=name
  const data=await exporter.parseAsync(model,{binary:true})
  const round=await new GLTFLoader().parseAsync(data,'')
  const box=new T.Box3().setFromObject(round.scene)
  assert(!box.isEmpty()&&Number.isFinite(box.min.x+box.max.y))
  await writeFile(dir+'/'+name+'.glb',new Uint8Array(data))
  console.log(name,data.byteLength)
}
for(const preview of ['mage','knight']){
  const a=makeActor({kind:'hero',trial:true,preview})
  a.update({time:0,dt:.05})
  a.root.updateMatrixWorld(true)
  async function part(name,section){
    const pos=[],col=[],idx=[],v=new T.Vector3()
    a.root.traverseVisible(g=>{
      const d=g.userData.section
      if(!d||section&&g.name!==section&&!(section==='Armour'&&g.name==='Tunic'))return
      const offset=pos.length/3
      for(let i=0;i<d.p.length;i+=3){
        v.fromArray(d.p,i)
        if(!section||section==='Armour')v.applyMatrix4(g.matrixWorld)
        pos.push(v.x,v.y,v.z)
      }
      for(const i of d.indices)idx.push(offset+i)
      for(const c of d.c)col.push(Math.min(255,Math.round(c*255)))
    })
    assert(idx.length>0,name)
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('color',new T.Uint8BufferAttribute(col,3,true))
    geo.setIndex(idx)
    await save(name,geo)
  }
  await part(preview)
  if(preview==='mage')await part('orb-staff','Staff')
  else{
    await part('sword','Weapon')
    await part('sun-shield','Offhand')
    await part('cuirass','Armour')
  }
}
await save('loot-chest',lootChest({x:0,z:0}).geometry.clone())
import {addPasses} from './pass-art.js'
const pass=addPasses(new T.Group()).find(o=>o.name==='Crown Pass')
await save('crown-pass',pass.geometry)
