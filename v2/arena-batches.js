import * as THREE from 'three'

// Preserve the active landscape shader, shared clipping planes and contact map.
function surfaceVariant(key,extend){
  const variants=new WeakMap()
  return base=>{
    if(variants.has(base))return variants.get(base)
    const surface=base.clone()
    surface.clippingPlanes=base.clippingPlanes
    surface.onBeforeCompile=(shader,renderer)=>{
      base.onBeforeCompile(shader,renderer)
      extend(shader)
    }
    surface.customProgramCacheKey=()=>base.customProgramCacheKey()+key
    variants.set(base,surface)
    return surface
  }
}

// Each flight has five translated sections. Keep the original raycast meshes
// off-scene so the camera can still hide just one section at a time.
export function instanceFlights(root){
  const stairs=root.children.filter(m=>m.name==='Gallery staircase')
  const sync=[]
  const stairSurface=surfaceVariant(':gallery-steps',shader=>{
    shader.vertexShader=shader.vertexShader.replace('naturalPos=transformed;',
      'naturalPos=(instanceMatrix*vec4(transformed,1.)).xyz;')
  })
  for(let i=0;i<stairs.length;i+=5){
    const flight=stairs.slice(i,i+5),first=flight[0]
    const batch=new THREE.InstancedMesh(first.geometry,first.material,flight.length)
    batch.name='Gallery staircase'
    batch.receiveShadow=true
    batch.userData.arenaSurface=stairSurface
    const matrices=flight.map(mesh=>{
      const offset=mesh.geometry.boundingBox.min.clone().sub(first.geometry.boundingBox.min)
      root.remove(mesh)
      return new THREE.Matrix4().makeTranslation(...offset.toArray())
    })
    root.add(batch)
    let last=-1
    const update=()=>{
      let mask=0
      for(let j=0;j<flight.length;j++)if(flight[j].visible)mask|=1<<j
      if(mask===last)return
      last=mask
      batch.count=0
      for(let j=0;j<flight.length;j++)if(flight[j].visible)batch.setMatrixAt(batch.count++,matrices[j])
      batch.instanceMatrix.needsUpdate=true
    }
    update()
    batch.computeBoundingSphere() // Full flight always encloses any visible subset.
    sync.push(update)
  }
  const cutaway=root.userData.cutaway
  root.userData.cutaway=(...args)=>{
    cutaway(...args)
    for(const update of sync)update()
  }
}

// Use one linear RGB palette across opaque masonry. Leave glass, movable
// cutaways with alternate materials, and instanced stairs on their own paths.
export function batchPigments(root,material){
  const meshes=root.children.filter(m=>m.material===material&&m.name!=='Sunstone vault'&&m.name!=='Gallery staircase')
  const slots=new Map(),rgba=[],buffers=[]
  for(const {geometry} of meshes){
    const rgb=geometry.attributes.color.array,indices=new Uint8Array(rgb.length/3)
    const bits=new Uint32Array(rgb.buffer,rgb.byteOffset,rgb.length)
    for(let i=0;i<rgb.length;i+=3){
      const hash=(bits[i]^Math.imul(bits[i+1],31)^Math.imul(bits[i+2],131))>>>0
      let slot=slots.get(hash)
      if(slot===undefined){
        if(slots.size===256)return
        slot=slots.size
        slots.set(hash,slot)
        rgba.push(rgb[i],rgb[i+1],rgb[i+2],1)
      }else if(rgba[slot*4]!==rgb[i]||rgba[slot*4+1]!==rgb[i+1]||rgba[slot*4+2]!==rgb[i+2])return
      indices[i/3]=slot
    }
    buffers.push(new THREE.BufferAttribute(indices,1))
  }
  const palette=new THREE.DataTexture(new Float32Array(rgba),slots.size,1,THREE.RGBAFormat,THREE.FloatType)
  palette.needsUpdate=true
  const arenaSurface=surfaceVariant(':arena-palette-v1',shader=>{
    shader.uniforms.arenaPalette={value:palette}
    shader.vertexShader='uniform highp sampler2D arenaPalette;\n'+shader.vertexShader.replace(
      '#include <color_vertex>','vColor = texelFetch(arenaPalette, ivec2(int(color.r), 0), 0).rgb;')
  })
  const paint=arenaSurface(material)
  material.addEventListener('dispose',()=>palette.dispose())
  meshes.forEach((mesh,i)=>{
    mesh.geometry.setAttribute('color',buffers[i])
    mesh.material=paint
    mesh.userData.arenaSurface=arenaSurface
  })
  return palette
}
