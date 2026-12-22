import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Keep one rigid mesh per attachment, in its joint-local coordinates.
export function combineKit(groups,{sapphires=false}={}){
  const finish=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.43,metalness:.16})
  // Keep the sapphire reflection on the same draw call as the surrounding metal.
  if(sapphires){
    finish.customProgramCacheKey=()=> 'celestial-sapphire-1'
    finish.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        float sapphire = smoothstep(.28,.6,vColor.b-vColor.r)*smoothstep(.04,.32,vColor.g-vColor.r);
        roughnessFactor=mix(roughnessFactor,.155,sapphire);
      `).replace('#include <opaque_fragment>',`
        if(sapphire > .01){
          vec3 viewRay = isOrthographic ? vec3(0.,0.,1.) : normalize(vViewPosition);
          vec3 reflection = reflect(-viewRay,normal);
          float flash = pow(max(0., dot(reflection,normalize(vec3(-.55,.72,.55)))),32.);
          float edge = pow(1.-clamp(dot(viewRay,normal),0.,1.),3.);
          outgoingLight += sapphire*(vec3(.9,1.,1.)*flash*1.6+vec3(.04,.42,.86)*(.18+edge));
        }
        #include <opaque_fragment>
      `)
    }
  }
  function combine(group){
    const chunks=[]
    group.updateMatrixWorld(true)
    const inverse=group.matrixWorld.clone().invert()
    group.traverse(m=>{
      if(!m.isMesh)return
      const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
      g.deleteAttribute('uv')
      if(!g.attributes.color){
        const colors=new Float32Array(g.attributes.position.count*3)
        for(let i=0;i<colors.length;i+=3)m.material.color.toArray(colors,i)
        g.setAttribute('color',new T.BufferAttribute(colors,3))
      }
      const transform=new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld)
      g.applyMatrix4(transform)
      if(transform.determinant()<0){
        for(const a of Object.values(g.attributes)){
          for(let i=0;i<a.count;i+=3){
            const x=a.getX(i),y=a.getY(i),z=a.getZ(i)
            a.setXYZ(i,a.getX(i+1),a.getY(i+1),a.getZ(i+1))
            a.setXYZ(i+1,x,y,z)
          }
        }
      }
      chunks.push(g)
    })
    group.clear()
    group.add(new T.Mesh(mergeGeometries(chunks),finish))
    chunks.forEach(c=>c.dispose())
  }
  for(const group of groups)combine(group)
}
