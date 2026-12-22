import {BufferGeometry,Color,DoubleSide,Float32BufferAttribute,Frustum,Matrix4,Mesh,MeshStandardMaterial,Ray,Sphere,Vector3} from 'three'
import {pilotGround,pilotTrees,pilotTravel} from './pilot-ground.js'
import {plant} from './tree-study.js'
import {willow} from './willow.js'

const active=new Set()
export function detailActive(tree){
  return active.has(typeof tree==='string'?tree:tree.name)
}

function model(tree,material){
  const positions=[],colors=[],tint=new Color()
  const kit={ground:pilotGround,triangle(a,b,c,color){
    positions.push(...a,...b,...c)
    tint.set(color)
    for(let i=0;i<3;i++)colors.push(tint.r,tint.g,tint.b)
  }}
  if(tree.biome==='willow')willow(tree,tree.district,kit,true)
  else plant(tree,tree.district,kit)
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setAttribute('color',new Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  const mesh=new Mesh(g,material)
  mesh.name='Tree detail '+tree.name
  mesh.matrixAutoUpdate=false
  mesh.castShadow=mesh.receiveShadow=true
  return mesh
}

export function addTreeDetail(scene){
  const material=new MeshStandardMaterial({vertexColors:true,roughness:.93,side:DoubleSide})
  const cache=new Map(),bins=new Map(),near=[]
  const frustum=new Frustum(),matrix=new Matrix4(),sphere=new Sphere()
  const ray=new Ray(),a=new Vector3(),b=new Vector3(),c=new Vector3(),hit=new Vector3()
  const key=(x,z)=>x*1024+z
  for(const tree of pilotTrees){
    const id=key(Math.floor(tree.x/24),Math.floor(tree.z/24))
    if(!bins.has(id))bins.set(id,[])
    bins.get(id).push({tree,d:0,last:0,mesh:null})
  }
  function blocks(mesh,x,y,z){
    ray.direction.set(x,y,z).sub(ray.origin)
    const limit=ray.direction.lengthSq()
    ray.direction.normalize()
    const g=mesh.geometry
    if(!ray.intersectsSphere(g.boundingSphere))return false
    const p=g.attributes.position
    for(let i=0;i<p.count;i+=3){
      a.fromBufferAttribute(p,i)
      b.fromBufferAttribute(p,i+1)
      c.fromBufferAttribute(p,i+2)
      if(ray.intersectTriangle(a,b,c,false,hit)&&hit.distanceToSquared(ray.origin)<=limit)return true
    }
    return false
  }
  function remove(entry){
    entry.mesh.removeFromParent()
    entry.mesh.geometry.dispose()
    entry.mesh=null
    cache.delete(entry.tree.name)
  }
  let frame=0
  const compare=(a,b)=>a.d-b.d
  function update(hero,camera,quality){
    frame++
    for(const e of cache.values())e.mesh.visible=false
    near.length=0
    const limit=quality==='low'?2:quality==='medium'?6:quality==='ultra'?18:12
    if(!limit||!camera){active.clear();return}
    const {x,z}=hero,range=limit===2?10:limit===6?14:limit===12?19:22
    const ix=Math.floor(x/24),iz=Math.floor(z/24)
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(let i=ix-1;i<=ix+1;i++)for(let j=iz-1;j<=iz+1;j++){
      const bin=bins.get(key(i,j))
      if(!bin)continue
      for(const e of bin){
        const t=e.tree,h=t.height_target
        e.d=(t.x-x)**2+(t.z-z)**2
        if(active.has(t.name))e.d*=.86
        if(e.d>range*range)continue
        sphere.center.set(t.x,(t.ground_Y??pilotGround(t.x,t.z))+h*.5,t.z)
        sphere.radius=h*.5+t.radius
        if(frustum.intersectsSphere(sphere))near.push(e)
      }
    }
    active.clear()
    if(!near.length)return
    near.sort(compare)
    const count=Math.min(limit,near.length)
    for(let i=0;i<count;i++)near[i].last=frame
    const y=(hero.towerY??hero.shortcutY??pilotTravel(x,z,hero.upper)??pilotGround(x,z))+1
    ray.origin.copy(camera.position)
    const dx=ray.origin.x-x,dz=ray.origin.z-z,span=dx*dx+dz*dz
    // Only one new upload per frame. Leave other candidates on the distant model.
    let built=false
    for(let i=0;i<count;i++){
      const e=near[i],t=e.tree
      if(!e.mesh){
        if(built)continue
        if(cache.size>=18){
          let oldest
          for(const item of cache.values())if(!oldest||item.last<oldest.last)oldest=item
          remove(oldest)
        }
        e.mesh=model(t,material)
        cache.set(t.name,e)
        scene.add(e.mesh)
        built=true
      }
      active.add(t.name)
      const u=span?Math.max(0,Math.min(1,((t.x-x)*dx+(t.z-z)*dz)/span)):0
      e.mesh.visible=(t.x-x-u*dx)**2+(t.z-z-u*dz)**2>(t.radius+.5)**2||
        !(blocks(e.mesh,x,y,z)||blocks(e.mesh,x,y+.72,z)||blocks(e.mesh,x,y-.66,z))
    }
  }
  update.dispose=()=>{
    for(const entry of cache.values())remove(entry)
    active.clear()
    material.dispose()
  }
  return update
}
