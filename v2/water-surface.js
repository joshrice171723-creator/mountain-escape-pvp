import * as T from 'three'

// Water stays in the world chunk system. World coordinates keep wave phases
// continuous at chunk boundaries, with no reflection camera or render target.
export function waterSurface(){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const time={value:0}
  material.name='Moving water'
  material.onBeforeCompile=shader=>{
    shader.uniforms.waveClock=time
    shader.vertexShader='varying vec3 wavePoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      wavePoint=(modelMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>
    `)
    shader.fragmentShader='varying vec3 wavePoint; uniform float waveClock;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=wavePoint.xz;
      float t=waveClock;
      vec2 drift=sin(vec2(dot(p,vec2(1.8,.76))-.65*t,dot(p,vec2(-.8,2.6))+.73*t));
      vec2 q=p+.19*drift;
      vec3 waves=sin(vec3(dot(q,vec2(3.,8.)) - 2.1*t,
                          dot(q,vec2(-5.,12.)) + 1.65*t,
                          dot(q,vec2(6.,19.)) - 2.7*t));
      float fine=1.-smoothstep(.05,.23,length(fwidth(p)));
      vec2 slope=.07*drift*(.18+.82*fine)+fine*(vec2(.08,.15)*waves.x+vec2(-.1,.11)*waves.y+vec2(.04,.07)*waves.z);
      vec3 rippleNormal=normalize(vec3(slope.x,1.,slope.y));
      vec3 eyeDir=normalize(cameraPosition-wavePoint);
      vec3 skyDir=reflect(-eyeDir,rippleNormal);
      float fresnel=pow(1.-clamp(dot(eyeDir,rippleNormal),0.,1.),3.);
      float crest=smoothstep(.22,.37,slope.y)*fine;
      // Shallow vertices carry the bank height. Break the waterline into foam flecks.
      float shelf=1.-smoothstep(.034,.0388,wavePoint.y);
      float foam=shelf*smoothstep(.31,.82,drift.x*.42+waves.y*.38+waves.z*.22)*fine;
      diffuseColor.rgb+=foam*vec3(.47,.6,.51);
      diffuseColor.rgb*=.85+.13*drift.x*fine+.42*slope.y;
    `).replace('#include <opaque_fragment>',`
      // Reflect the horizon after diffuse lighting, before tone mapping and fog.
      float overcast=0.;
      #if defined(USE_FOG) && defined(FOG_EXP2)
        overcast=smoothstep(.0062,.011,fogDensity);
      #endif
      float altitude=smoothstep(0.,.85,skyDir.y);
      vec3 skyLight=mix(vec3(.81,.85,.88),vec3(.12,.35,.66),altitude);
      skyLight=mix(skyLight,vec3(.20,.27,.36),overcast);
      outgoingLight=mix(outgoingLight,skyLight,.09+.56*fresnel+.25*crest);
      #if NUM_DIR_LIGHTS > 0
        vec3 keyDir=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
        float glint=pow(clamp(dot(skyDir,keyDir),0.,1.),96.);
        outgoingLight+=directionalLights[0].color*glint*(.11+.19*fine)*(1.-overcast);
      #endif
      #include <opaque_fragment>
    `)
  }
  return {material,time}
}
