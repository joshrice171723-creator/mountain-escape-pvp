import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group, Mesh, PlaneGeometry, Points, ShaderMaterial } from 'three'

const duration = 1.15
const ringVertex = `
varying vec2 p;
void main(){
  p = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
}`
const ringFragment = `
varying vec2 p;
uniform float age;
uniform vec3 tint;
float ink(float d,float w,float aa){
  return 1.-smoothstep(w,w+aa,abs(d));
}
void main(){
  float r=length(p);
  float aa=max(.002,fwidth(r));
  if(r>.995) discard;
  float a=atan(p.y,p.x+.00001);
  float t=age*1.15;
  // Draw light inward at the caster. This event carries no target or result.
  float gather=smoothstep(0.,.38,age);
  float focus=.92-.69*gather;
  float pulse=1.-smoothstep(.33,.52,age);
  float crest=.5+.5*cos(6.*a-8.*t);
  float rim=min(abs(r-.91),abs(r-.713));
  float lines=ink(rim,.011,aa)+.21*ink(rim,.006,.065);
  // Fold into 24 sectors. Jewel-shaped runes alternate with split bars.
  float sector=(a-.65*t)*3.8197186;
  vec2 q=vec2((fract(sector)-.5)*.21,r-.812);
  float jewel=abs(q.x)+.75*abs(q.y)-.05;
  float bars=max(abs(abs(q.x)-.026)-.004,abs(q.y)-.042);
  lines+=mix(ink(jewel,.006,aa),1.-smoothstep(0.,aa,bars),mod(floor(sector),2.));
  // Two opposed triangles form a revolving six-point seal.
  float b=mod(a+.46*t,1.04719755)-.52359878;
  float star=min(abs(r*cos(b)-.34),abs(r*cos(1.04719755-abs(b))-.34));
  lines+=ink(star,.005,aa)*step(r,.71);
  float wave=sin(3.*a-10.*t+11.*r);
  float d=abs(r-.41-.055*wave-.027*sin(6.*a+5.*t));
  float glow=.32*ink(d,.003,.105)+.55*ink(d,.003,aa);
  glow+=.12*(1.-smoothstep(.01,.7,r))+.1*ink(r-.817,.07,.115);
  float sweep=ink(r-focus,.018,aa)+.36*ink(r-focus,.025,.10);
  lines+=pulse*(.22+.78*crest*crest)*sweep;
  glow+=.48*pow(crest,6.)*ink(r-.81,.035,.14)*(1.-gather);
  float fade=smoothstep(0.,.045,age)*(1.-smoothstep(.54,1.,age));
  gl_FragColor=vec4(mix(tint,vec3(1.),.23*min(lines,1.)),fade*min(.86,lines+glow));
  #include <colorspace_fragment>
}`

const sparkVertex = `
uniform float age;
varying float light;
void main(){
  // Stagger launches from the rim so the first frame has no overhead sparks.
  float h=clamp((age-.32*position.x)/.65,0.,1.);
  float a=position.y+3.6*h+age*1.2;
  float r=(1.05+.29*position.z)*(1.-.82*smoothstep(0.,.75,h));
  vec3 pos=vec3(r*cos(a),.035+1.56*h+.56*h*h,r*sin(a));
  vec4 eye=modelViewMatrix*vec4(pos,1.);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=clamp((32.+position.z*44.)/max(.1,-eye.z),2.,11.);
  light=smoothstep(0.,.14,h)*(1.-smoothstep(.65,1.,h))*(1.-smoothstep(.55,1.,age));
}`
const sparkFragment = `
uniform vec3 tint;
varying float light;
void main(){
  vec2 q=2.*gl_PointCoord-1.;
  float k=max(0.,1.-dot(q,q));
  gl_FragColor=vec4(mix(tint,vec3(1.),k*k*.6),light*k*k);
  #include <colorspace_fragment>
}`

export function arcaneFX(scene) {
  const plane = new PlaneGeometry(3,3)
  const seeds = new Float32Array(72*3)
  for(let i=0;i<seeds.length;i++) seeds[i]=Math.random()*(i%3===1 ? 2*Math.PI : 1)
  const sparks = new BufferGeometry()
  sparks.setAttribute('position',new BufferAttribute(seeds,3))
  const pool = Array.from({length:6},()=>{
    const group = new Group()
    const uniforms = {age:{value:0}, tint:{value:new Color()}}
    const material = (vertexShader,fragmentShader)=>new ShaderMaterial({
      uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,
      blending:AdditiveBlending,toneMapped:false
    })
    const ring = new Mesh(plane,material(ringVertex,ringFragment))
    ring.rotation.x=-Math.PI/2
    const motes = new Points(sparks,material(sparkVertex,sparkFragment))
    motes.frustumCulled=false
    group.add(ring,motes)
    group.visible=false
    scene.add(group)
    return {group,uniforms,elapsed:0}
  })
  let next=0
  return {
    cast(x,y,z,color,scale=1){
      const slot=pool[next]
      next=(next+1)%pool.length
      slot.elapsed=0
      slot.uniforms.age.value=0
      slot.uniforms.tint.value.set(color)
      slot.group.position.set(x,y+.055,z)
      slot.group.scale.setScalar(scale)
      slot.group.visible=true
    },
    update(dt,quality=1){
      sparks.setDrawRange(0,quality==='low'||quality<.6 ? 32 : 72)
      for(const slot of pool){
        if(!slot.group.visible) continue
        slot.elapsed+=dt
        slot.group.visible=slot.elapsed<duration
        slot.uniforms.age.value=Math.min(1,slot.elapsed/duration)
      }
    }
  }
}

