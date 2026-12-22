import * as T from 'three'
import {vaultHeight} from './height.js'
export function gradeVault(root){
  const floors=[],m=new T.Matrix4(),p=new T.Vector3()
  root.updateWorldMatrix(true,true)
  root.traverse(o=>{
    if(o.isInstancedMesh){
      for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,m)
        p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld)
        m.elements[13]+=vaultHeight(p.x,p.z)
        o.setMatrixAt(i,m)
      }
      o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere()
    }else if(o.userData.vaultFloor){
      floors.push(o)
      const a=o.geometry.attributes.position,inv=o.matrixWorld.clone().invert()
      for(let i=0;i<a.count;i++){
        p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)
        p.y+=vaultHeight(p.x,p.z);p.applyMatrix4(inv)
        a.setXYZ(i,p.x,p.y,p.z)
      }
      a.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere()
    }else if(o.isSprite||o.isMesh){
      p.setFromMatrixPosition(o.matrixWorld)
      o.position.y+=vaultHeight(p.x,p.z)
    }
  })
  root.updateWorldMatrix(true,true)
  return floors
}
