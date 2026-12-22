import * as T from 'three'

// One seamless tile for grain, mortar weathering and moving water. No external
// assets. The low-cost Classic path keeps the original material and shader.
export function landscapeFinish(base){
  const n=128,bytes=new Uint8Array(n*n*4)
  let seed=847
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const layer=()=>Float32Array.from({length:n*n},()=>random()-.5)
  const field=layer()
  function noise(x,y,m){
    x=x*m/n;y=y*m/n
    const i=x|0,j=y|0,u=x-i,v=y-j
    const a=(i,j)=>field[i%m+n*(j%m)]
    return (a(i,j)*(1-u)+a(i+1,j)*u)*(1-v)+(a(i,j+1)*(1-u)+a(i+1,j+1)*u)*v
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(x+n*y)*4
    bytes[i]=128+110*noise(x,y,8)+68*noise(x,y,24)+52*noise(x,y,64)+20*random()
    bytes[i+1]=128+122*noise(x,y,4)+70*noise(x,y,13)+44*noise(x,y,33)
    bytes[i+2]=128+120*noise(x,y,12)+64*noise(x,y,49)+67*noise(x,y,99)
    bytes[i+3]=255
  }
  const tile=new T.DataTexture(bytes,n,n)
  tile.wrapS=tile.wrapT=T.RepeatWrapping
  tile.magFilter=T.LinearFilter;tile.minFilter=T.LinearMipmapLinearFilter
  tile.generateMipmaps=true;tile.needsUpdate=true
  const surface=base.clone(),time={value:0}
  // The camera moves these planes on every frame. A material clone otherwise
  // keeps their old orientation and slices distant walls after an orbit.
  surface.clippingPlanes=base.clippingPlanes
  surface.onBeforeCompile=shader=>{
    shader.uniforms.landDetail={value:tile}
    shader.uniforms.waterTime=time
    shader.vertexShader='varying vec3 naturalPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      naturalPos=transformed;
      #include <project_vertex>
    `)
    shader.fragmentShader='varying vec3 naturalPos; uniform sampler2D landDetail; uniform float waterTime;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 baseUV=naturalPos.xz+vec2(.62,.84)*naturalPos.y;
      // A slow field crossfades two independent orientations. Shared world
      // coordinates keep the pattern continuous across mesh boundaries.
      vec3 wash=texture2D(landDetail,baseUV*.0371).rgb-.5;
      vec2 warped=baseUV+.29*wash.rb;
      vec3 firstGrain=texture2D(landDetail,warped*.317).rgb-.5;
      vec3 secondGrain=texture2D(landDetail,mat2(.8,.6,-.6,.8)*warped*.473+.37).rgb-.5;
      vec3 grain=mix(firstGrain,secondGrain,smoothstep(-.17,.17,wash.g));
      float relief=dot(grain,vec3(.023,.006,.012));
      vec3 pigment=diffuseColor.rgb;
      float textureMix=1.+grain.r*.48+grain.b*.36+wash.g*.34;
      diffuseColor.rgb*=textureMix;
      if(pigment.g>pigment.r*1.09 && pigment.g>pigment.b*1.25){
        diffuseColor.rgb*=vec3(.96,1.07,.91)+vec3(.19,.08,-.08)*wash.g;
      }
      if(naturalPos.y>.008&&naturalPos.y<.052&&pigment.b>pigment.r*2.&&pigment.b>.26){
        vec2 flow=naturalPos.xz*vec2(.23,.6);
        float light=texture2D(landDetail,flow+vec2(waterTime*.026,waterTime*.043)).g;
        float ripples=texture2D(landDetail,flow*1.4-vec2(waterTime*.035,waterTime*.018)).r;
        diffuseColor.rgb=mix(pigment*vec3(.55,.66,.76),vec3(.71,.95,1.),.08+.66*smoothstep(1.22,1.53,light+ripples));
      }
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      // Surface gradient in view space. Mipmaps suppress distant detail.
      vec3 landDx=dFdx(-vViewPosition),landDy=dFdy(-vViewPosition);
      vec3 landU=cross(landDy,normal),landV=cross(normal,landDx);
      float landDet=dot(landDx,landU);
      vec3 gradient=landU*dFdx(relief)+landV*dFdy(relief);
      normal=normalize(normal-sign(landDet)*gradient/max(abs(landDet),1.e-8));
    `)
  }
  return {surface,time}
}
