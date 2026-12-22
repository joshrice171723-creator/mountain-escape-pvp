import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFile} from 'node:fs/promises'
import {creatureArt} from './dungeon-creatures.js'
import {gridSize,monsterScale} from './creature-size.js'
import {attachSculpt} from './beast-rig.js'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
globalThis.location={protocol:'http:',hash:''}
let pending
GLTFLoader.prototype.loadAsync=function(url){
  return pending=readFile(new URL('.'+url,import.meta.url)).then(b=>this.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),''))
}
const rows=JSON.parse(await readFile('../texture85/rows.json'))
for(const i of [3,5,6,7,11,61,66,98,112,189,191,217,221]){
 const a=rows[i],model=attachSculpt(a,creatureArt(a,a.court))
 await pending
 let z=-Infinity,peak,span=0,feet=100,top=0
 for(let k=0;k<15;k++){
  model.update({time:k*.21,dt:.016,attack:k/14,moving:true,reviewGait:k*.53})
  model.root.scale.setScalar(monsterScale(a))
  model.root.updateMatrixWorld(true)
  const q=new T.Vector3(),b=new T.Box3()
  model.root.traverse(o=>{
    if(!o.isMesh)return
    o.skeleton?.update()
    for(let j=0;j<o.geometry.attributes.position.count;j++){
      o.getVertexPosition(j,q).applyMatrix4(o.matrixWorld)
      b.expandByPoint(q)
      if(q.z>z){z=q.z;peak=[k,o.parent.name,o.geometry.attributes.skinIndex?.getX(j),...new T.Vector3().fromBufferAttribute(o.geometry.attributes.position,j).toArray().map(n=>+n.toFixed(3))]}
    }
  })
  span=Math.max(span,b.max.x-b.min.x);feet=Math.min(feet,b.min.y);top=Math.max(top,b.max.y)
 }
 const n=gridSize(a),limit=Math.hypot((n+1)/2,n%2?0:.5)
 console.log(i,a.name,n,...[limit,z,span,feet,top].map(n=>+n.toFixed(3)),peak.join(':'))
}
