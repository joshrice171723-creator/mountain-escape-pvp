import * as T from 'three'

// The solid backing in arcade.js spans the wall. Open thresholds have no backing.
// Project the whole target box onto its middle plane. A partial hit keeps the target.
export function covered(eye,box,{axis,along,plane,core}){
  const delta=plane-eye[axis]
  const near=delta>0?box.min[axis]:box.max[axis]
  if(Math.abs(delta)<.1||delta*(near-plane)<=0)return false
  // Test both depth extremes without creating arrays inside the culling loop.
  for(let i=0;i<2;i++){
    const face=i?box.max:box.min
    const t=delta/(face[axis]-eye[axis])
    if(eye[along]+t*(box.min[along]-eye[along])<=core.min[along]+.05||
       eye[along]+t*(box.max[along]-eye[along])>=core.max[along]-.05||
       eye.y+t*(box.min.y-eye.y)<=core.min.y+.05||
       eye.y+t*(box.max.y-eye.y)>=core.max.y-.05)return false
  }
  return true
}

export function vaultOcclusion(root){
  const walls=[],targets=[],matrix=new T.Matrix4(),point=new T.Vector3()
  for(const group of root.children){
    if(!/^(Arcade|Threshold) /.test(group.name))continue
    const box=new T.Box3().setFromObject(group)
    const pieces=[]
    group.traverse(o=>{
      if(o.isSprite){
        point.setFromMatrixPosition(o.matrixWorld)
        box.union(new T.Box3().setFromCenterAndSize(point,new T.Vector3().setScalar(2*o.scale.length())))
      }
      // Only opaque, static batches from the graded arcade. Never hide
      // a backing, light, sprite, moving prop or a shadow caster here.
      if(o.isInstancedMesh&&o.visible&&!o.castShadow&&o.material.isMeshStandardMaterial&&
         !o.material.transparent&&o.geometry.type!=='BoxGeometry'){
        o.computeBoundingBox()
        pieces.push({mesh:o,box:o.boundingBox.clone().applyMatrix4(o.matrixWorld)})
      }
      if(!group.name.startsWith('Arcade ')||!o.isInstancedMesh||o.geometry.type!=='BoxGeometry')return
      o.getMatrixAt(0,matrix)
      matrix.premultiply(o.matrixWorld)
      const core=new T.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(matrix)
      const size=core.getSize(point)
      if(Math.abs(size.y-9.14)>.001||Math.abs(Math.min(size.x,size.z)-2.25)>.001)return
      const axis=size.x<size.z?'x':'z',along=axis==='x'?'z':'x'
      walls.push({group,axis,along,plane:core.getCenter(point)[axis],core})
    })
    targets.push({group,box,pieces})
  }
  // blackLedger resets every target's visibility for distance and cutaway each frame.
  const near=new T.Plane(),direction=new T.Vector3(),corner=new T.Vector3()
  const active=[],hidden=[]
  return camera=>{
    for(let i=0;i<hidden.length;i++)hidden[i].visible=true
    hidden.length=0
    active.length=0
    if(!camera.isPerspectiveCamera)return
    camera.getWorldDirection(direction)
    near.setFromNormalAndCoplanarPoint(direction,camera.position)
    near.constant-=camera.near+.01
    for(const wall of walls){
      const {min,max}=wall.core
      corner.set(direction.x>0?min.x:max.x,direction.y>0?min.y:max.y,direction.z>0?min.z:max.z)
      wall.active=wall.group.visible&&near.distanceToPoint(corner)>0
      if(wall.active)active.push(wall)
    }
    for(const {group,box} of targets){
      if(!group.visible)continue
      for(const wall of active){
        if(wall.group.visible&&covered(camera.position,box,wall)){
          group.visible=false
          break
        }
      }
    }
    // Whole-group visibility is final before consulting individual blockers.
    for(const {group,pieces} of targets){
      if(!group.visible)continue
      // Reuse one proven wall per section. Keep any sibling it does not
      // completely hide, rather than searching the hall again per ornament.
      let blocker=null
      for(const part of pieces){
        if(blocker){
          if(!covered(camera.position,part.box,blocker))continue
        }else{
          for(let i=0;i<active.length;i++){
            const wall=active[i]
            if(wall.group===group||!wall.group.visible||!covered(camera.position,part.box,wall))continue
            blocker=wall
            break
          }
          if(!blocker)continue
        }
        part.mesh.visible=false
        hidden.push(part.mesh)
      }
    }
  }
}

