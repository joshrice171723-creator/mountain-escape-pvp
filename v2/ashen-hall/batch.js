import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export function batchStatic(group,s,parts){
 group.updateWorldMatrix(true,true)
 const buckets=new Map(),dst=new T.Group();dst.name=group.name
 group.traverse(a=>{if(!a.isMesh)return
 let m=a.material
 if(Array.isArray(m)||m.transparent||m.map||!m.isMeshStandardMaterial){let copy=a.clone(false);copy.matrixAutoUpdate=false;copy.matrix.copy(a.matrixWorld);dst.add(copy);return}
 let k=m.emissive.getHex()?m.uuid:m.metalness>.3?'metal':'stone'
 let g=a.geometry.index?a.geometry.toNonIndexed():a.geometry.clone()
 if(!g.attributes.normal)g.computeVertexNormals()
 for(let key in g.attributes)if(!['position','normal'].includes(key))g.deleteAttribute(key)
 g.applyMatrix4(a.matrixWorld)
 let color=new Float32Array(g.attributes.position.count*3);for(let i=0;i<color.length;i+=3)m.color.toArray(color,i)
 g.setAttribute('color',new T.BufferAttribute(color,3))
 if(!buckets.has(k))buckets.set(k,{list:[],m});buckets.get(k).list.push(g)})
 for(let [k,{list,m}] of buckets){let mat=m.clone();mat.vertexColors=true;mat.color.set(0xffffff);mat.side=T.DoubleSide;mat.shadowSide=T.DoubleSide
 let mesh=new T.Mesh(mergeGeometries(list),mat);mesh.castShadow=true;mesh.receiveShadow=true;dst.add(mesh)}
 s.add(dst);parts.push(dst);dst.userData.bounds=new T.Box3().setFromObject(dst)
}
