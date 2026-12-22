import {rubyFire} from './ruby-fire.js'
import {Mesh,PlaneGeometry,ShaderMaterial,Vector3,AdditiveBlending} from 'three'

// One camera-facing surface per wearer. All characters share geometry and programs.
const plane=new PlaneGeometry(1,1),styles=new Map()
// Include the shader-expanded billboard and its depth offset in frustum tests.
plane.computeBoundingSphere()
plane.boundingSphere.radius=4.4
const colors=[[1,.035,.025],[.46,.09,1],[1,.19,.012],[.84,.94,1],[1,.69,.04]]
function energy(tier){
  if(styles.has(tier))return styles.get(tier)
  const material=new ShaderMaterial({
    uniforms:{clock:{value:0},tint:{value:new Vector3(...colors[tier-8])},kind:{value:tier}},
    transparent:true,depthWrite:false,blending:AdditiveBlending,toneMapped:false,
    vertexShader:`
      varying vec2 v;
      void main(){
        v=uv;
        vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
        center.xy+=position.xy*vec2(6.4,4.9)*length(modelMatrix[0].xyz);
        center.z-=.24;
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      varying vec2 v;
      uniform float clock,kind;
      uniform vec3 tint;
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00584))));}
      void main(){
        float t=clock*(kind==11.?.58:kind==12.?.74:kind==10.?1.12:.88);
        float y=v.y;
        float x=(v.x-.5)*2.;
        float edge=abs(x);
        float rise=smoothstep(.07,.19,y)*(1.-smoothstep(.69,.98,y));
        float wave=sin(x*17.+y*6.-t*2.5)+.55*sin(x*31.-y*11.+t*4.);
        float flow=x+.026*wave;
        if(kind==9.)flow+=.095*sin(11.*y-t*2.);
        float comb=abs(fract(flow*6.5+.16*sin(10.*flow+t))-.5)*2.;
        float spike=pow(1.-comb,2.);
        float crown=.72-.44*edge+.26*spike+.046*wave;
        float width=.33+.17*sin(y*3.14)+.045*wave;
        float fire=(1.-smoothstep(crown-.14,crown,y))*(1.-smoothstep(width-.12,width,edge));
        // A narrow filament and its soft spill share the same moving contour.
        float contour=edge-.23-.12*sin(4.*y)-.03*wave;
        float rim=1./(1.+620.*contour*contour);
        float veil=1./(1.+78.*contour*contour);
        float haze=exp(-4.2*x*x-6.*(y-.43)*(y-.43))*(1.-smoothstep(.72,1.,edge));
        float streak=spike*spike*spike*(.58+.42*sin(y*20.-t*4.+x*50.));
        vec2 cell=vec2(x*12.,y*5.-t*(kind==11.?.48:1.1));
        float seed=hash(floor(cell));
        vec2 d=fract(cell)-.5;d.x+=(seed-.5)*.48+.065*sin(t*2.+seed*31.+y*8.);
        float mote=length(d*vec2(1.,.62));
        float dust=(1.-smoothstep(.015,.085,mote)+.24*(1.-smoothstep(.04,.18,mote)))*step(.61,seed);
        if(kind==11.||kind==12.)dust+=max(0.,1.-min(abs(d.x)*42.+abs(d.y)*4.,abs(d.y)*42.+abs(d.x)*6.))*step(.82,seed);
        vec3 core=mix(tint,vec3(1.,.94,.61),.45);
        if(kind==10.)core=vec3(1.,.66,.045);
        if(kind==9.)core=vec3(.22,.68,1.);
        if(kind==11.)core=vec3(1.);
        float sparks=dust*(1.-smoothstep(.45,.88,edge));
        float shell=smoothstep(.06,.26,edge);
        float plasma=fire*(.28+.72*shell);
        vec3 rgb=tint*(haze*.24+veil*haze*.42+plasma*(.12+spike*.43))
                +core*(rim*(.42*fire+.24*haze)+plasma*streak*.68+.94*sparks);
        if(kind==10.)rgb+=vec3(1.,.29,.01)*plasma*.55*max(0.,sin(37.*flow+wave*2.-y*9.+t*3.));
        gl_FragColor=vec4(rgb,rise*(kind==11.?.49:.88));
      }`
  })
  if(tier===8){
    material.uniforms.time=material.uniforms.clock
    material.fragmentShader=rubyFire
    material.vertexShader=material.vertexShader.replace('vec2(6.4,4.9)','vec2(3.2,3.85)')
      .replace('center.z-=.24;', 'center.z-=.74*length(modelMatrix[0].xyz);')
  }
  styles.set(tier,material)
  return material
}
export function setAura(root,aura,tier,time){
  if(!colors[tier-8]){if(aura)aura.visible=false;return aura}
  const material=energy(tier)
  if(!aura){
    aura=new Mesh(plane,material)
    aura.name='Armor aura'
    aura.position.y=1.98
    aura.raycast=()=>{}
    root.add(aura)
  }
  aura.visible=true
  aura.position.y=tier===8?1.3:1.98
  aura.material=material
  material.uniforms.clock.value=time
  return aura
}
