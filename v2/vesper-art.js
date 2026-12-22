import * as T from 'three'
import {elevation} from './passes.js'
import {DOME_RADIUS,PENTAGON,PRISON_CENTER,inPrison} from './prison-site.js'

import {vesperLift} from './vesper-ground.js'

function wardHeight(x,z){return elevation(x,z)+vesperLift(x,z)}
const prisons=new WeakMap(),tau=Math.PI*2
const common=`
  uniform float clock,inside,channel,rupture,ice,charge[5];
  varying vec3 mark;
  vec3 tint(float i){
    return abs(i-channel)<.3?vec3(1.,.55,.09):vec3(.025,.32+.12*cos(i*1.9),1.);
  }
  float stroke(float d,float w){
    float aa=max(.001,fwidth(d)*.66);
    return 1.-smoothstep(w,w+aa,abs(d));
  }
`
function build(scene){
  const group=new T.Group(),c=PRISON_CENTER,base=wardHeight(c.x,c.z)
  group.name='Vesper • five seals'
  scene.add(group)
  const uniforms={clock:{value:0},inside:{value:0},channel:{value:-1},
    rupture:{value:0},ice:{value:0},charge:{value:new Float32Array(5)}}
  function surface(name,positions,marks,indices,fragment,vertex='',additive=false){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('inscription',new T.Float32BufferAttribute(marks,3))
    geo.setIndex(indices)
    const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
      toneMapped:false,side:T.DoubleSide,forceSinglePass:true,
      blending:additive?T.AdditiveBlending:T.NormalBlending,
      vertexShader:`
        attribute vec3 inscription;
        varying vec3 mark;
        uniform float clock,rupture;
        void main(){
          mark=inscription;
          vec3 p=position;
          ${vertex}
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:common+`
        void main(){
          ${fragment}
          #include <colorspace_fragment>
        }`
    })
    const mesh=new T.Mesh(geo,material)
    mesh.name='Vesper • '+name
    mesh.raycast=()=>{}
    mesh.renderOrder=3
    group.add(mesh)
    return mesh
  }

  // Every face follows the terrain at its foot. The two luminous borders
  // frame the view, with just a faint border when the player is inside.
  const wp=[],wm=[],wi=[]
  for(let i=0;i<5;i++){
    const a=PENTAGON[i],b=PENTAGON[(i+1)%5]
    for(let j=0;j<=32;j++){
      const t=j/32,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=wardHeight(x,z)
      const k=wp.length/3
      wp.push(x,y-.16,z,x,base+13.8,z)
      wm.push(t,0,i,t,1,i)
      if(j)wi.push(k-2,k,k-1,k-1,k,k+1)
    }
  }
  const wall=surface('ward',wp,wm,wi,`
    vec2 uv=mark.xy;
    float edge=min(uv.x,1.-uv.x),rim=min(uv.y,1.-uv.y);
    float bars=stroke(edge,.003)+stroke(rim,.006)+.65*stroke(rim-.036,.002);
    float wave=.5+.5*cos(uv.y*9.-clock*1.7+uv.x*5.);
    vec2 sigil=vec2((fract(uv.x*10.)-.5)*.2,uv.y-.084);
    float herald=stroke(abs(sigil.x)+abs(sigil.y)*1.6-.042,.004);
    float a=.018+.019*wave+.31*bars+.48*herald+.145*exp(-rim*32.);
    vec3 light=mix(vec3(.03,.22,.73),vec3(.025,.67,1.),wave);
    light+=vec3(.32,.66,.86)*(bars+herald);
    float dissolve=mix(1.,.24,max(ice,smoothstep(0.,.24,rupture)));
    gl_FragColor=vec4(light,min(1.,a)*mix(1.,.19,inside)*dissolve);
  `)

  // Independent rings use one mesh and sample the travel surface. The
  // central disc carries only the shadow so the compass stays visible.
  const fp=[],fm=[],fi=[]
  for(const [index,site] of [...PENTAGON,c].entries()){
    const radius=index===5?10.6:2.04,n=index===5?96:36,rows=index===5?13:4
    for(let j=0;j<=n;j++)for(let k=0;k<=rows;k++){
      const u=Math.sin(tau*j/n)*k/rows,v=-Math.cos(tau*j/n)*k/rows
      const x=site.x+u*radius,z=site.z+v*radius,i=fp.length/3
      fp.push(x,wardHeight(x,z)+.116,z)
      fm.push(u,v,index)
      if(k&&j)fi.push(i-rows-2,i-1,i,i-rows-2,i,i-rows-1)
    }
  }
  // Keep the feet seated on the ring even when hardware shadows are off.
  const shade=surface('ground shadow',fp,fm,fi,`
    float r=length(mark.xy*vec2(1.14,.91));
    float shadow=(1.-smoothstep(.15,.98,r))*step(4.5,mark.z);
    gl_FragColor=vec4(.012,.004,.025,shadow*.59);
  `)
  shade.renderOrder=1
  const seals=surface('rune circles',fp,fm,fi,`
    float r=length(mark.xy),a=atan(mark.x,-mark.y+.0001);
    if(mark.z>4.5)discard;
    float alive=charge[int(mark.z+.1)];
    vec3 light=tint(mark.z);
    float rings=stroke(r-.96,.011)+stroke(r-.742,.008)+stroke(r-.691,.004);
    float k=(a-clock*.084)*3.183099;
    vec2 q=vec2((fract(k)-.5)*.26,r-.85);
    float rune=stroke(abs(q.x)+abs(q.y)*.75-.048,.01);
    float wing=stroke(q.x,.009)*step(abs(q.y),.06);
    float glyph=mix(rune,wing,mod(floor(k),2.));
    float pent=0.;
    for(int j=0;j<5;j++){
      float b=a-1.25663706*float(j);
      pent+=stroke(r*cos(b)+.208,.008)*step(r,.68);
    }
    float bright=rings+glyph+pent*.65;
    float glow=.22*(1.-smoothstep(.72,.98,r))+.27*exp(-abs(r-.84)*9.)+.23*exp(-abs(r-.69)*24.);
    float alpha=max(alive,ice*.62);
    gl_FragColor=vec4(light+vec3(.27)*bright,min(1.,bright+glow)*alpha);
  `,'',true)

  // One static buffer contains all interlocking oval links. Their plane
  // alternates through 90 degrees along each sagging line of tension.
  const lp=[],lm=[],li=[],V=T.Vector3
  for(const [i,m] of PENTAGON.entries()){
    const start=new V(m.x,wardHeight(m.x,m.z)+1.82,m.z),end=new V(c.x,base+9.3,c.z)
    const axis=end.clone().sub(start),lateral=new V(-axis.z,0,axis.x).normalize()
    const count=Math.ceil(axis.length()/.71)
    for(let j=0;j<count;j++){
      const t=(j+.5)/count,center=start.clone().lerp(end,t)
      center.y-=1.38*Math.sin(t*Math.PI)
      const forward=axis.clone()
      forward.y-=1.38*Math.PI*Math.cos(t*Math.PI)
      forward.normalize()
      const side=lateral.clone().applyAxisAngle(forward,.37+j*Math.PI/2)
      const normal=new V().crossVectors(forward,side)
      const offset=lp.length/3
      for(let a=0;a<10;a++)for(let b=0;b<4;b++){
        const u=tau*a/10,v=tau*b/4,wire=.091*Math.cos(v)
        const p=center.clone().addScaledVector(forward,(.455+wire)*Math.cos(u))
          .addScaledVector(side,(.226+wire)*Math.sin(u)).addScaledVector(normal,.091*Math.sin(v))
        lp.push(p.x,p.y,p.z)
        lm.push(t,.55+.42*Math.cos(v+u*.6),i)
        const x=offset+a*4,y=offset+(a+1)%10*4,d=(b+1)%4
        li.push(x+b,y+b,y+d,x+b,y+d,x+d)
      }
    }
  }
  const chains=surface('five bindings',lp,lm,li,`
    float power=charge[int(mark.z+.1)];
    float pulse=pow(.5+.5*cos(12.566*mark.x-clock*4.5+mark.z),12.);
    vec3 hue=tint(mark.z);
    vec3 metal=mix(vec3(.018,.026,.071),vec3(.57,.39,.17),mark.y*mark.y);
    metal+=hue*(.15+.7*pulse)+vec3(.55,.82,1.)*pulse*mark.y;
    float release=smoothstep(mark.x-.16,mark.x+.02,1.-power);
    gl_FragColor=vec4(metal+release*hue,power*(1.-release));
  `)

  // Staggered cuts share exact endpoints. Duplicate each triangle's corners
  // for barycentric highlights and a single, rigid flight vector per facet.
  const dp=[],dm=[],di=[],flight=[],heights=[],cuts=40
  function facet(a,b,d){
    const i=dp.length/3,n=i/3
    const dx=(a.x+b.x+d.x)/3-c.x,dz=(a.z+b.z+d.z)/3-c.z
    const seed=(n*.618033989)%1
    for(const p of [a,b,d]){
      dp.push(p.x,p.y,p.z)
      flight.push(dx/19.5,dz/19.5,seed)
      heights.push((a.y+b.y+d.y)/3-base-13.5)
    }
    dm.push(1,0,0,0,1,0,0,0,1)
    di.push(i,i+1,i+2)
  }
  const profile=[[-.65,DOME_RADIUS],[.2,DOME_RADIUS],[3,16.8],[6,19.5],[9,19.5],[12,19.5],
    [15,19.5],[18,19.3],[21,18],[23.5,15.5],[25.5,12],[27,8],[28,4]]
  let prev
  for(const [row,[height,r]] of profile.entries()){
    const ring=Array.from({length:cuts},(_,j)=>{
      const a=tau*(j+row*.5)/cuts
      const x=c.x+r*Math.sin(a),z=c.z-r*Math.cos(a)
      return new V(x,(row?base:wardHeight(x,z))+height,z)
    })
    for(let j=0;j<cuts;j++){
      const k=(j+1)%cuts
      if(prev){
        facet(prev[j],prev[k],ring[j])
        facet(ring[j],prev[k],ring[k])
      }else facet(ring[k],ring[j],new V(c.x,base-1,c.z))
    }
    prev=ring
  }
  for(let j=0;j<cuts;j++)facet(prev[j],prev[(j+1)%cuts],new V(c.x,base+28.5,c.z))
  const dome=surface('crystal dome',dp,dm,di,`
    float edge=min(mark.x,min(mark.y,mark.z));
    vec3 n=normalize(shell*vec3(1.,1.21,1.));
    float rim=1.-clamp(abs(dot(n,normalize(cameraPosition-world))),0.,1.);
    float edgeLight=pow(rim,3.);
    float cracks=smoothstep(.064,.23,rupture+.06*seed);
    float seam=stroke(edge,.012)*cracks;
    float a=atan(shell.z,shell.x+.0001);
    float phase=5.*a+clock*.48;
    float h=shell.y+.84*sin(phase)+.37*sin(3.*a-clock*.73);
    float filament=exp(-abs(h-2.1)*3.)+.55*exp(-abs(h-2.65-.32*sin(phase))*5.);
    float wisp=filament*pow(.5+.5*cos(phase+2.*sin(a*3.+clock*.22)),3.);
    vec2 glyph=vec2(fract(a*3.18309886-clock*.012)-.5,(shell.y+7.5)*.18);
    float rune=stroke(abs(glyph.x)+abs(glyph.y)*.78-.145,.018);
    rune+=stroke(glyph.x,.013)*step(abs(glyph.y),.28);
    float flash=smoothstep(.215,.25,rupture)*(1.-smoothstep(.25,.41,rupture));
    vec3 hue=mix(vec3(.022,.41,.95),vec3(.22,.94,1.),edgeLight);
    vec3 light=hue+vec3(.56,.8,1.)*(seam+flash+wisp+.34*rune);
    float alpha=.012+.52*edgeLight+.25*wisp+.21*rune+.64*seam+flash*.4;
    alpha+=cracks*(.025+.15*seed);
    gl_FragColor=vec4(light,min(1.,alpha)*(1.-smoothstep(.38,.89,rupture)));
  `,`
    seed=drift.z;
    world=(modelMatrix*vec4(position,1.)).xyz;
    shell=world-wardCenter;
    float t=max(0.,rupture-.24)/.76;
    float spin=t*(seed-.5)*13.;
    vec3 pivot=vec3(drift.x*19.5,centerY,drift.y*19.5)+wardCenter;
    vec3 local=p-pivot;
    local.xy=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*local.xy;
    p=pivot+local;
    p.xz+=drift.xy*t*(12.+seed*22.);
    p.y+=t*(13.+seed*30.)-59.*t*t;

  `)
  dome.geometry.setAttribute('drift',new T.Float32BufferAttribute(flight,3))
  uniforms.wardCenter={value:new V(c.x,base+13.5,c.z)}
  dome.geometry.setAttribute('centerY',new T.Float32BufferAttribute(heights,1))
  const vary='varying float seed; varying vec3 shell,world;\n'
  dome.material.vertexShader=vary+'uniform vec3 wardCenter; attribute float centerY; attribute vec3 drift;\n'+dome.material.vertexShader
  dome.material.fragmentShader=vary+dome.material.fragmentShader
  dome.frustumCulled=false
  const blast=new T.Mesh(new T.RingGeometry(.928,1,96),
    new T.MeshBasicMaterial({color:0xa7efff,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  blast.material.forceSinglePass=true
  blast.name='Vesper • release shockwave'
  blast.rotation.x=-Math.PI/2
  blast.position.set(c.x,base+2.65,c.z)
  group.add(blast)
  // Each shattered seal sends a helix of ice up around its restored mage.
  const frost=new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false}),100)
  frost.name='Vesper • five resurrections'
  frost.frustumCulled=false
  frost.raycast=()=>{}
  frost.renderOrder=5
  const shard=new T.Object3D(),color=new T.Color()
  const sites=PENTAGON.map(p=>({...p,y:wardHeight(p.x,p.z)}))
  for(let i=0;i<100;i++)frost.setColorAt(i,color.setHex([0xaafaff,0x52d7ff,0xffffff,0x9d87ff][i%4]))
  group.add(frost)
  function resurrect(t){
    frost.visible=t>=0&&t<1.5
    if(!frost.visible)return
    const p=t/1.5
    frost.material.opacity=Math.min(1,(1-p)*3)
    for(let i=0;i<100;i++){
      const site=sites[Math.floor(i/20)],j=i%20
      const a=j*.94248+5*p+i*.17,r=.72+(1-p)*1.4+.24*Math.sin(j+7*p)
      const h=(1-(1-p)**3)*(2.8+.61*(j%7))
      shard.position.set(site.x+r*Math.sin(a),site.y+h,site.z+r*Math.cos(a))
      shard.rotation.set(.24*Math.cos(a),a,-.3*Math.sin(a))
      const width=.055+.086*Math.sin(p*Math.PI)
      shard.scale.set(width,.19+.54*Math.sin(p*Math.PI+j*.04),width)
      shard.updateMatrix()
      frost.setMatrixAt(i,shard.matrix)
    }
    frost.instanceMatrix.needsUpdate=true
  }
  return {group,wall,seals,chains,dome,blast,resurrect,uniforms,phase:null,stamp:0,last:0}
}

// The boss camera pulls well beyond the player's usual tree cutaway.
// Clear only the foreground cone over the ritual, without changing collision.
function sightCone(camera){
  const eye=camera.position,dx=eye.x-PRISON_CENTER.x,dz=eye.z-PRISON_CENTER.z
  const span=dx*dx+dz*dz,base=wardHeight(PRISON_CENTER.x,PRISON_CENTER.z)
  if(span<1)return null
  return tree=>{
    const x=tree.x-PRISON_CENTER.x,z=tree.z-PRISON_CENTER.z
    const u=(x*dx+z*dz)/span
    if(u<=0||u>1.05)return false
    const width=20*Math.max(0,1-u)+tree.r+1.5
    return (x-u*dx)**2+(z-u*dz)**2<width*width&&
      tree.sphere.center.y+tree.sphere.radius>base+(eye.y-base)*u-5
  }
}

export function updatePrison(view,g,time){
  let fx=prisons.get(view)
  const d=Math.hypot(g.hero.x-PRISON_CENTER.x,g.hero.z-PRISON_CENTER.z)
  if(view.camera)view.camera.userData.vesperSight=d<40&&g.prisonPhase&&g.prisonPhase!=='open'&&!view.scope?sightCone(view.camera):null
  if(d>103||!g.prisonPhase||g.prisonPhase==='open'){
    if(fx){fx.group.visible=false;fx.phase=null}
    return
  }
  if(!fx){fx=build(view.scene);prisons.set(view,fx)}
  const {group,uniforms:u,wall,chains,dome,blast}=fx
  group.visible=true
  const phase=g.prisonPhase,changed=phase!==fx.phase
  if(changed){
    // Do not replay the resurrection for someone arriving mid-fight.
    fx.stamp=time-(phase==='ice'&&fx.phase!=='break'?2:0)
    fx.shattered=null
    fx.phase=phase
  }
  const dt=Math.max(0,Math.min(.1,time-fx.last)),age=Math.max(0,time-fx.stamp)
  fx.last=time
  const breaking=phase==='break',active=phase==='bound'||phase==='mages'
  // The living mask comes from mage HP in both modes. Hold the shell
  // through delayed execution snapshots, then separate every facet at once.
  const mask=g.prisonLiving??31
  const sealed=breaking&&Boolean(mask&(1<<(g.prisonChannel??0)))
  if(!breaking||sealed)fx.shattered=null
  else fx.shattered??=time
  const elapsed=fx.shattered===null?0:time-fx.shattered
  const progress=sealed?Math.min(.21,age/2.5):breaking?Math.min(1,.255+elapsed/2.5):0
  u.clock.value=time%4096
  u.rupture.value=progress
  u.ice.value=phase==='ice'?1:0
  u.channel.value=phase==='mages'||breaking?(g.prisonChannel??0):-1
  const inner=inPrison(g.hero.x,g.hero.z)?1:0
  u.inside.value+=((inner-u.inside.value)*Math.min(1,dt*10))
  let remaining=false
  for(let i=0;i<5;i++){
    const alive=(active||breaking)&&(mask&(1<<i))?1:0
    const old=u.charge.value[i]
    u.charge.value[i]=phase==='bound'?alive:old+Math.sign(alive-old)*Math.min(Math.abs(alive-old),dt*3.7)
    remaining||=u.charge.value[i]>.001
  }
  fx.resurrect(phase==='ice'?age:-1)
  chains.visible=remaining&&phase!=='ice'
  wall.visible=active||breaking||phase==='ice'
  dome.visible=active||breaking&&progress<.89
  const wave=breaking?Math.min(1,elapsed/1.48):phase==='ice'?Math.min(1,age/1.15):1
  blast.visible=wave<1&&!sealed
  if(blast.visible){
    const scale=breaking?2+35*wave:16-14*wave
    blast.scale.set(scale,scale,1)
    blast.material.opacity=.95*(1-wave*wave)
  }
}
