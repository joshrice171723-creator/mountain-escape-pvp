import * as T from 'three'

// Both the merged town sprays and instanced wilderness cards have their stem at v=0.
// Evaluate the gust in shared coordinates, then bend just the tips in local space.
export function windSprays(mesh){
  const time={value:0}
  mesh.onBeforeRender=()=>{time.value=performance.now()*.001}
  mesh.material.onBeforeCompile=shader=>{
    shader.uniforms.groveTime=time
    shader.vertexShader='uniform float groveTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 grovePoint = position;
      #ifdef USE_INSTANCING
        grovePoint = (instanceMatrix * vec4(position,1.0)).xyz;
      #endif
      float phase = dot(grovePoint.xz,vec2(.42,.26)) - groveTime*1.68;
      float gust = sin(phase) + .32*sin(phase*2.17 + grovePoint.y*1.3);
      #ifdef SOLID_CROWN
        float flex = smoothstep(-1.0,1.0,position.y)*.55;
      #else
        float flex = uv.y*uv.y;
      #endif
      float bend = flex * gust * smoothstep(.1,2.0,grovePoint.y);
      #ifdef USE_INSTANCING
        transformed.x += .052*bend;
        transformed.z += .027*bend;
      #else
        transformed.xz += vec2(.066,.024)*bend;
      #endif
    `)
  }
  return mesh
}

export function groveBatch(plane,texture,name){
  const material=new T.MeshBasicMaterial({map:texture,alphaTest:.39,side:T.DoubleSide})
  const mesh=windSprays(new T.InstancedMesh(plane,material,2048))
  mesh.name=name
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0
  // The moving local pool already excludes distant stands.
  mesh.frustumCulled=false
  return mesh
}
