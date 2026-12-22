import {poolRadius} from './court-floor.js'
import * as T from 'three'

// Both effects follow the same culling chunk as the portal paving. Keep them
// off the interaction layers and out of the ground and cover queries.
export function addDuskFX(group){
  const center=group.children.find(m=>m.name==='District sites -7,-13')
  if(!center)throw Error('Missing Dusk Court portal paving')
  return addRiftFX(center,-320,6,-600,true)
}

// Share the exact Dusk Court field across every rift. Only the court has a pool.
export function addRiftFX(center,x,y,z,reflection=false,fire=false){
  const time={value:0},effects=[]
  function veil(name,size,vertical,fragment){
    const geometry=new T.PlaneGeometry(size,size)
    const material=new T.ShaderMaterial({
      uniforms:{time},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      side:T.DoubleSide,forceSinglePass:true,toneMapped:false,
      vertexShader:`
        varying vec2 v;
        void main(){
          v=position.xy;
          vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
          ${vertical?'p.xy+=v;':'p=modelViewMatrix*vec4(v.x,0.,v.y,1.);'}
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        varying vec2 v;
        uniform float time;
        float line(float d,float w){
          float x=abs(d)/w;
          return 1./(1.+x*x);
        }
        void main(){
          float t=time;
          ${fragment}
          gl_FragColor=vec4(${fire?'vec3(light.b*1.5,light.g*.45,light.r*.28)':'light'},1.);
          #include <colorspace_fragment>
        }`
    })
    const mesh=new T.Mesh(geometry,material)
    mesh.name=name
    mesh.position.set(x,y+(vertical?10.2:.063),z)
    mesh.raycast=()=>{}
    mesh.onBeforeRender=()=>{time.value=(performance.now()*.001)%4096}
    center.add(mesh)
    effects.push(mesh)
  }
  veil('Fen • rift',48,true,`
    vec2 p=.25*v*vec2(1.,.91);
    float r=length(p),a=atan(p.y,p.x+.00001);
    float twist=a*3.+r*4.-t*2.;
    float glow=exp(-.53*r*r);
    float ring=2.03+.092*sin(a*5.-t*1.8)+.056*sin(a*9.+t*2.2);
    float filaments=line(r-ring,.041)+.36*line(r-ring,.18);
    filaments+=line(r-2.48,.027)*smoothstep(-.4,.5,sin(3.*a+t));
    filaments+=line(r-1.5-.23*sin(twist),.041)*(.55+.45*sin(2.*a-t));
    float coil=line(sin(twist*.5),.105)*(1.-smoothstep(.25,2.12,r));
    float spark=0.;
    for(int j=0;j<3;j++){
      float k=float(j);
      vec2 q=p*vec2(3.1,1.45)+vec2(6.7*k,-t*(.9+k*.25));
      vec2 cell=floor(q);
      float h=fract(sin(dot(cell,vec2(27.13,82.57)))*913.2);
      vec2 d=fract(q)-vec2(.15+.7*h,.5);
      spark+=step(.84,h)*line(length(d),.056);
    }
    vec3 light=vec3(.006,.26,.45)*(glow+.45*line(r-2.,.48))
      +vec3(.12,.84,1.)*(filaments+.53*coil)
      +vec3(.63,1.,1.)*(line(r,.28)+spark*.9);
    light*=1.-smoothstep(3.35,5.4,r);
  `)
  if(reflection)veil('Fen • reflected light',66,false,`
    float r=length(v),a=atan(v.y,v.x+.00001);
    if(r>${(poolRadius-.1).toFixed(4)}||(r>5.96&&(abs(v.y)<2.04)))discard;
    float wave=.58*sin(v.x*1.4+sin(v.y*1.67+t)+t)+.42*sin(v.y*2.5-t);
    float drift=sin(3.4*r-t*2.4+wave);
    vec2 eye=normalize(cameraPosition.xz-vec2(-320.,-600.)+vec2(.001));
    float reflection=line(dot(vec2(eye.y,-eye.x),v)+wave*.62,1.12);
    float glint=line(drift,.15)*(.55+.45*sin(9.*v.y+wave*3.+t));
    float pool=exp(-.09*r*r);
    float pulse=line(sin(r*2.7-t*1.8+sin(a*4.-t)*.25),.11);
    vec3 light=vec3(.02,.75,1.)*(pool*(.93+.65*pulse)+.19*line(r-3.82,.15));
    if(r>6.)light+=vec3(.06,.55,.82)*(.36*glint+reflection*(.17+glint)*.65)
      +vec3(.41,.15,.33)*glint*(.5+.5*wave);
  `)
  return {dispose(){
    for(const m of effects){
      m.removeFromParent()
      m.geometry.dispose()
      m.material.dispose()
    }
    effects.length=0
  }}
}
