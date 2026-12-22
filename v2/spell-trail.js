import {spellHead} from './spell-head.js'
import * as T from 'three'
import {SPELLS} from './game.js'

const families=['Earth','Frost','Fire','Storm','Blood','Void','Radiance','Nature']
const familyByName=new Map(Object.values(SPELLS).map(s=>[s.name,families.indexOf(s.school)]))

// One draw for the tapering wake and paired motes behind the separate head.
// All casts reuse the same point indices. Only uniforms change in flight.
const count=64,geometry=new T.BufferGeometry()
geometry.setAttribute('position',new T.Float32BufferAttribute(
  Array.from({length:count},(_,i)=>[i<32?(i+1)/33:(1+Math.floor((i-32)/2))/17,i<32?0:i%2?1:-1,i]).flat(),3))
const vertexShader=`
  uniform float progress,reach,arc,lift,phase,radius,fade,swerve,frequency;
  uniform int family;
  varying float energy;
  varying float center;
  void main(){
    float tail=position.x;
    float u=progress-tail*min(.48,3.8/max(reach,.01));
    // Clip unreleased samples instead of stacking them at the caster.
    if(u<=0.){
      gl_Position=vec4(2.,2.,2.,1.);
      gl_PointSize=1.;
      energy=0.;
      center=0.;
      return;
    }
    float side=position.y;
    float t=phase*9.-tail*8.+step(0.,side)*3.14159;
    float fan=smoothstep(0.,.32,tail)*radius;
    float swirl=abs(side)*(.08+tail*.23)*fan;
    float rise=0.;
    if(family==0){ rise=-.52*tail*tail; t=side*.65+tail*12.; }
    if(family==1){ swirl*=1.2; t=.42+step(0.,side)*3.14159; }
    if(family==2){ rise=.58*tail*tail; t+=phase*4.; }
    if(family==3){
      float bolt=sin(floor(tail*12.)*9.+floor(phase*16.));
      rise=.15*bolt*fan;
      swirl*=1.+.5*bolt;
    }
    if(family==4){ swirl*=1.35; t=-t; rise=-.36*tail*abs(side); }
    if(family==5) swirl=abs(side)*(.41-.35*tail)*fan;
    if(family==6) t=phase*3.+step(0.,side)*3.14159;
    if(family==7){ swirl*=1.+.7*sin(tail*16.); t=tail*4.+step(0.,side)*3.14159; }
    vec3 p=vec3(swerve*sin(u*frequency)+cos(t)*swirl,
      (1.-u)*.34+4.*arc*u*(1.-u)+lift*u+rise+sin(t)*swirl,reach*u);
    vec4 mv=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    center=1.-abs(position.y);
    energy=(1.-tail)*fade*smoothstep(0.,.04,u);
    float size=mix(.18,.38,center)*radius*(1.-.65*tail);
    if(family==1 || family==3) size*=mix(1.3,.72,center);
    if(family==2) size*=1.+.26*sin(phase*12.+position.z);
    if(family==5) size*=mix(1.35,.6,center);
    gl_PointSize=clamp(size*projectionMatrix[1][1]*screenHeight/(-2.*mv.z),1.,128.);
  }`
const fragmentShader=`
  uniform vec3 tint;
  uniform int family;
  varying float energy;
  varying float center;
  void main(){
    vec2 q=gl_PointCoord*2.-1.;
    float r=dot(q,q);
    if(family==1 || family==6) r=abs(q.x)+abs(q.y);
    if(family==0) r=max(abs(q.x),abs(q.y));
    float glow=max(0.,1.-r);
    if(family==5 && center<.5) glow=smoothstep(0.,.33,r)*(1.-smoothstep(.33,1.,r));
    vec3 c=mix(tint,vec3(1.),.39*exp(-10.*r)*energy);
    gl_FragColor=vec4(c,glow*glow*energy*mix(.92,.24,center));
    #include <colorspace_fragment>
  }`

export function spellTrail(parent,tint,power,name){
  const head=spellHead(parent,tint,power,name)
  const uniforms={family:{value:familyByName.get(name)??-1},tint:{value:new T.Color(tint)},radius:{value:1+power*.42},
    swerve:{value:name==='Gale lash'?.55:name==='Thunderhead'?.24:0},
    frequency:{value:Math.PI*(name==='Thunderhead'?8:2)}}
  for(const key of ['progress','reach','arc','lift','phase','fade','screenHeight'])uniforms[key]={value:0}
  const material=new T.ShaderMaterial({uniforms,vertexShader:'uniform float screenHeight;\n'+vertexShader,
    fragmentShader,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const points=new T.Points(geometry,material)
  points.name='Spell wake'
  points.frustumCulled=false
  points.onBeforeRender=renderer=>{uniforms.screenHeight.value=renderer.domElement.height}
  parent.add(points)
  return {
    step(u,d,arc,lift,time,p){
      head.step(u,d,arc,lift,time,p)
      uniforms.progress.value=u
      uniforms.reach.value=d
      uniforms.arc.value=arc
      uniforms.lift.value=lift
      uniforms.phase.value=time
      uniforms.fade.value=Math.max(0,1-p*3)
      points.visible=u>0&&uniforms.fade.value>0
    },
    dispose(){head.dispose();points.removeFromParent();material.dispose()}
  }
}
