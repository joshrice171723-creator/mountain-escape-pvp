import {timberLevel} from './timber-groves.js'
import {inRift} from './rift-clearance.js'
import {inPrison} from './prison-site.js'
import {plant} from './tree-study.js'
import {willow} from './willow.js'
import {BufferGeometry,Color,DoubleSide,DynamicDrawUsage,Float32BufferAttribute,
  InstancedMesh,Matrix4,MeshStandardMaterial,Ray,Vector3,Sphere} from 'three'

export function buildPlanting(d,kit) {
  for (const tree of d.survey.planting) plant(tree,d.district,kit)
}


// Each silhouette is built once. Rotation and dimensions belong to the surveyed
// tree. Both resolutions use the same seed, transform and material.
const models=new Map()
function template(biome,variant,distant=false){
  const key=biome+variant+distant
  if(models.has(key))return models.get(key)
  const x=variant*31,z=variant*13,positions=[],colors=[],tint=new Color()
  const kit={ground:()=>0,triangle(a,b,c,color){
    tint.set(color)
    for(const p of [a,b,c]){
      // Double the clear stem below the fork, then lift the crown as one piece.
      // Both detail levels use the same transform. Leave the root skirt grounded.
      const y=p[1]/8
      positions.push((p[0]-x)/2,y+Math.min(.38,Math.max(0,(y-.025)*1.08)),(p[2]-z)/2)
      colors.push(tint.r,tint.g,tint.b)
    }
  }}
  const tree={x,z,biome,radius:2,height_target:8}
  if(biome==='willow')willow(tree,'',kit,!distant)
  else plant(tree,'',kit,distant)
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setAttribute('color',new Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  g.computeBoundingBox()
  g.computeBoundingSphere()
  models.set(key,g)
  return g
}

// Briar B has one low pine over the approach. Keep the roots and lower
// trunk exact. Train only its upper branches east, away from the sign.
function briarPine(source,pose,x){
  const key='briar-'+source.uuid
  if(models.has(key))return models.get(key)
  const g=source.clone(),p=g.attributes.position,v=new Vector3(),inverse=pose.clone().invert()
  for(let i=0;i<p.count;i++){
    const t=Math.min(1,Math.max(0,(p.getY(i)-.25)/.45))
    if(!t)continue
    const f=t*t*(3-2*t)
    v.fromBufferAttribute(p,i).applyMatrix4(pose)
    v.x+=(2.6-.37*(v.x-x))*f
    v.y+=1.45*f
    v.applyMatrix4(inverse)
    p.setXYZ(i,v.x,v.y,v.z)
  }
  g.computeVertexNormals()
  g.computeBoundingBox()
  g.computeBoundingSphere()
  models.set(key,g)
  return g
}

export function addPlanting(group,d,ground){
  const batches=new Map(), meshes=[]
  const material=new MeshStandardMaterial({vertexColors:true,roughness:.93,side:DoubleSide})
  for(const tree of d.survey.planting){
    if(inPrison(tree.x,tree.z)||inRift(tree.x,tree.z,17))continue
    const {x,z,radius:r,height_target:h,biome}=tree
    const level=timberLevel(tree.name,z)
    const tint=level===75?new Color(1.7,1.25,2.6):level===50?new Color(2.05,1.18,.62):new Color(1,1,1)
    const seed=Math.abs(Math.imul(Math.round(100*x),7919)^Math.imul(Math.round(100*z),104729))
    const y=ground(x,z)??tree.ground_Y??0
    const pose=new Matrix4().makeRotationY(seed*.00031).scale(new Vector3(r,h,r)).setPosition(x,y,z)
    const briar=tree.name==='N301'&&x===-53.5&&z===-77.5
    let g=template(biome,seed%4)
    if(briar)g=briarPine(g,pose,x)
    if(!batches.has(g)){
      const far=template(biome,seed%4,true)
      batches.set(g,{trees:[],far:briar?briarPine(far,pose,x):far})
    }
    batches.get(g).trees.push({id:tree.name,x,z,r,tint,pose,range:32+seed%9,sphere:g.boundingSphere.clone().applyMatrix4(pose)})
  }
  function batchMesh(g,trees){
    const mesh=new InstancedMesh(g,material,trees.length)
    mesh.name='District foliage '+d.district+' '+meshes.length
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    mesh.receiveShadow=true
    trees.forEach((t,i)=>{mesh.setMatrixAt(i,t.pose);mesh.setColorAt(i,t.tint)})
    mesh.computeBoundingBox()
    mesh.computeBoundingSphere()
    group.add(mesh)
    meshes.push(mesh)
    mesh.previous=[]
    return mesh
  }
  for(const [g,batch] of batches){
    batch.nearMesh=batchMesh(g,batch.trees)
    batch.nearMesh.castShadow=true
    batch.farMesh=batchMesh(batch.far,batch.trees)
    batch.farMesh.count=0
    batch.farMesh.visible=false
  }
  const ray=new Ray(),inverse=new Matrix4(),a=new Vector3(),b=new Vector3(),c=new Vector3(),hit=new Vector3()
  function blocked(t,g,pos,x,y,z){
    inverse.copy(t.pose).invert()
    ray.origin.copy(pos).applyMatrix4(inverse)
    ray.direction.set(x,y,z).applyMatrix4(inverse).sub(ray.origin)
    const limit=ray.direction.lengthSq()
    ray.direction.normalize()
    if(!ray.intersectsSphere(g.boundingSphere))return false
    const p=g.attributes.position
    for(let i=0;i<p.count;i+=3){
      a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2)
      if(ray.intersectTriangle(a,b,c,false,hit)&&hit.distanceToSquared(ray.origin)<=limit)return true
    }
    return false
  }
  function cutaway(x,z,camera,actorY,frustum){
    const compact=camera?.userData?.softwareWorld,visible=compact?58:156
    const pos=camera?.position,dx=pos?pos.x-x:0,dz=pos?pos.z-z:0,span=dx*dx+dz*dz
    for(const [g,{trees,nearMesh,farMesh}] of batches){
      nearMesh.count=farMesh.count=0
      let nearDirty=false,farDirty=false
      for(const t of trees){
        if(camera?.userData?.felled?.has(t.id))continue
        const distance2=(t.x-x)**2+(t.z-z)**2
        // The nearby canopy can cast into the frame from just outside it.
        if(frustum&&(distance2>(visible+t.r)**2||
          (!(camera?.userData?.sunPass&&distance2<22*22)&&!frustum.intersectsSphere(t.sphere))))continue
        if(camera?.userData?.vesperSight?.(t))continue
        const u=span?Math.max(0,Math.min(1,((t.x-x)*dx+(t.z-z)*dz)/span)):0
        if(pos&&Number.isFinite(actorY)&&(t.x-x-u*dx)**2+(t.z-z-u*dz)**2<=(t.r+.5)**2&&
          (blocked(t,g,pos,x,actorY,z)||blocked(t,g,pos,x,actorY+.72,z)||blocked(t,g,pos,x,actorY-.66,z)))continue
        // Stagger the switch across a stand. A four-unit dead band prevents
        // repeated changes when the camera hovers near the threshold.
        const range=t.range*(compact ? .49 : 1)+(t.distant?-2:2)
        t.distant=!!pos&&t.sphere.center.distanceToSquared(pos)>range*range
        const mesh=t.distant?farMesh:nearMesh
        const n=mesh.count++
        if(mesh.previous[n]!==t){
          mesh.setMatrixAt(n,t.pose)
          mesh.setColorAt(n,t.tint)
          mesh.previous[n]=t
          if(t.distant)farDirty=true
          else nearDirty=true
        }
      }
      nearMesh.visible=nearMesh.count>0
      farMesh.visible=farMesh.count>0
      if(nearDirty)nearMesh.instanceColor.needsUpdate=nearMesh.instanceMatrix.needsUpdate=true
      if(farDirty)farMesh.instanceColor.needsUpdate=farMesh.instanceMatrix.needsUpdate=true
    }
  }
  function dispose(){
    for(const mesh of meshes){mesh.removeFromParent();mesh.dispose()}
    meshes.length=0
    batches.clear()
    material.dispose()
  }
  return {meshes,cutaway,dispose}
}
