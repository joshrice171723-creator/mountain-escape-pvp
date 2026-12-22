import * as T from 'three'
import {makeVesperLight} from './vesper-light.js'
import {vesperLift} from './vesper-ground.js'
import {elevation} from './passes.js'

const pools=new WeakMap()
const palettes={
  Dragonfire:[0xff401e,0xffac29,0xfff4bc],
  'Falling stars':[0x9141ff,0x45deff,0xf2fdff],
  'Tail sweep':[0xff781e,0xffcd4e,0xfff5c1],
  'Skyfall slam':[0xef2557,0xff7452,0xfff3dc]
}
const tau=2*Math.PI
const clamp=n=>Math.max(0,Math.min(1,n))
const axis=new T.Vector3(0,1,0)
const point=new T.Vector3(),direction=new T.Vector3()
const rotation=new T.Quaternion(),scale=new T.Vector3(),matrix=new T.Matrix4(),color=new T.Color()
const crystal=new T.OctahedronGeometry(1)
const flame=new T.IcosahedronGeometry(1,0)
const ground=(x,z)=>elevation(x,z)+vesperLift(x,z)+.13

// Damage uses combatDistance against single-tile players. Merge overlaps before
// drawing the border so adjacent flame marks never suggest a safe seam.
function footprint(circles){
  const cells=new Map()
  for(const {x,z,r} of circles){
    for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
      const i=x+a,j=z+b
      cells.set(i+','+j,[i,j])
    }
  }
  return cells
}
function terrain(circles,palette){
  const cells=footprint(circles),positions=[],colors=[]
  const lip=palette===palettes.Dragonfire?.115:.06
  function rect(x,z,w,d,hex,alpha){
    color.setHex(hex)
    for(const [i,j] of [[0,0],[0,1],[1,0],[0,1],[1,1],[1,0]]){
      const a=x+w*i,b=z+d*j
      positions.push(a,ground(a,b),b)
      colors.push(color.r,color.g,color.b,alpha)
    }
  }
  for(const [i,j] of cells.values()){
    const x=i-.5,z=j-.5
    rect(x,z,1,1,palette[0],.32)
    for(const s of [-1,1]){
      if(!cells.has((i+s)+','+j)){
        rect(x+(s>0?.80:0),z,.20,1,palette[1],.94)
        rect(x+(s>0?1-lip:0),z,lip,1,palette[2],1)
      }
      if(!cells.has(i+','+(j+s))){
        rect(x,z+(s>0?.80:0),1,.20,palette[1],.94)
        rect(x,z+(s>0?1-lip:0),1,lip,palette[2],1)
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  return geometry
}

function batch(label,n){
  const obj=new T.InstancedMesh(crystal,new T.MeshBasicMaterial({transparent:true,depthWrite:false}),n)
  obj.frustumCulled=false
  obj.name='Vesper • '+label
  obj.visible=false
  obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
  obj.renderOrder=11
  return obj
}
// The dragon can hide a melee player entirely. Keep the four corners of
// that player's tile readable through the body during a committed attack.
function playerTile(scene){
  const positions=[]
  for(const x of [-1,1])for(const z of [-1,1]){
    for(const [w,h] of [[.14,.62],[.62,.14]]){
      for(const [i,j] of [[0,0],[0,1],[1,0],[0,1],[1,1],[1,0]])
        positions.push(x*(.85-w*i),0,z*(.85-h*j))
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  const marker=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xfff1a4,transparent:true,
    depthTest:false,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}))
  marker.name='Vesper • player position'
  marker.visible=false
  marker.renderOrder=22
  marker.raycast=()=>{}
  scene.add(marker)
  return marker
}
function create(scene){
  const tiles=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({
    transparent:true,vertexColors:true,depthWrite:false,side:T.DoubleSide
  }))
  tiles.name='Vesper • danger tiles'
  tiles.material.forceSinglePass=true
  tiles.renderOrder=8
  tiles.visible=false
  const flight=batch('flight',512),impact=batch('impact',512)
  scene.add(tiles,flight,impact)
  const state={jet:makeJet(scene),floor:moltenFloor(tiles.material),tiles,flight,impact,marker:playerTile(scene),light:makeVesperLight(scene),origin:new T.Vector3()}
  pools.set(scene,state)
  return state
}
function shard(obj,x,y,z,width,length,tint,dx=0,dy=1,dz=0){
  if(obj.count>=obj.instanceMatrix.count)return
  direction.set(dx,dy,dz).normalize()
  rotation.setFromUnitVectors(axis,direction)
  matrix.compose(point.set(x,y,z),rotation,scale.set(width,length,width))
  obj.setMatrixAt(obj.count,matrix)
  obj.setColorAt(obj.count++,color.setHex(tint))
}
function finish(obj){
  obj.visible=obj.count>0
  if(!obj.visible)return
  obj.instanceMatrix.needsUpdate=true
  obj.instanceColor.needsUpdate=true
}
function mouth(view,a,p){
  const socket=view.models.get(a.id)?.mouth
  if(socket)return socket.getWorldPosition(p)
  return p.set(a.x,ground(a.x,a.z)+8,a.z)
}

// A single sheet turns toward the eye around the jaw-to-target axis.
// Longitudinal turbulence flows from the moving socket to the fixed hit.
function makeJet(scene){
  const uniforms={jaw:{value:new T.Vector3()},target:{value:new T.Vector3()},
    reach:{value:0},clock:{value:0},width:{value:1}}
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2,1,32),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      uniform vec3 jaw,target;
      uniform float reach,width;
      varying vec2 coord;
      void main(){
        float u=uv.y*reach;
        vec3 a=(viewMatrix*vec4(jaw,1.)).xyz;
        vec3 b=(viewMatrix*vec4(target,1.)).xyz;
        vec3 side=cross(b-a,-a);
        side=dot(side,side)<.00001?vec3(1.,0.,0.):normalize(side);
        vec3 p=mix(a,b,u)+side*position.x*width*(.34+2.7*u);
        coord=vec2(position.x,u);
        gl_Position=projectionMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float reach,clock;
      varying vec2 coord;
      float hash21(vec2 p){
        vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      float billow(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),
          mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y);
      }
      void main(){
        float u=coord.y,t=clock;
        float curl=billow(vec2(u*8.-t*5.,t*2.))-.5;
        float x=coord.x+curl*.36;
        vec2 q=vec2(x*5.,u*6.-t*7.);
        float eddy=billow(q);
        float fine=billow(q*2.8+vec2(eddy*1.8,t*2.));
        float heat=.64-abs(x)+.49*(eddy-.5)+.27*(fine-.5);
        heat-=smoothstep(max(0.,reach-.19),reach+.001,u)*(.46+.25*fine);
        float alpha=smoothstep(-.19,.18,heat)*(1.-smoothstep(.68,1.,abs(coord.x)));
        vec3 col=mix(vec3(.91,.023,.002),vec3(1.,.31,.005),smoothstep(.02,.38,heat));
        col=mix(col,vec3(1.,.81,.055),smoothstep(.33,.59,heat));
        col=mix(col,vec3(1.,1.,.72),smoothstep(.53,.73,heat+.09*fine));
        gl_FragColor=vec4(col,alpha);
        #include <colorspace_fragment>
      }`
  }))
  mesh.name='Vesper • molten jet'
  mesh.frustumCulled=mesh.visible=false
  mesh.raycast=()=>{}
  mesh.renderOrder=13
  scene.add(mesh)
  return mesh
}

// Calculate cracks in world space. The warning perimeter stays on the exact
// tile boundary, while veins cross adjacent tiles with no repeating seams.
function moltenFloor(material){
  const fire={value:0},clock={value:0}
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{fire,clock})
    shader.vertexShader='varying vec2 stone;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nstone=position.xz;')
    shader.fragmentShader=`
      varying vec2 stone;
      uniform float fire,clock;
      vec2 seedPoint(vec2 p){
        vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
        v+=dot(v,v.yzx+33.33);
        return fract((v.xx+v.yz)*v.zy);
      }
      float fault(vec2 p){
        vec2 g=floor(p),f=fract(p);
        vec2 d=vec2(8.);
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
          vec2 k=vec2(float(i),float(j));
          vec2 r=k+.08+.84*seedPoint(g+k)-f;
          float a=dot(r,r);
          d=vec2(min(d.x,a),min(d.y,max(d.x,a)));
        }
        return sqrt(d.y)-sqrt(d.x);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(fire>.5&&vColor.a<.5){
        vec2 p=(stone-vec2(0.,-866.))*.85;
        p+=.038*sin(p.yx*7.+1.3*sin(p*4.));
        float d=fault(p);
        float a=max(.008,.48*fwidth(d));
        float pulse=.5+.5*sin(clock*5.+p.y*1.35+p.x);
        float vein=1.-smoothstep(.012,.052+a,d);
        float glow=1.-smoothstep(.015,.20,d);
        diffuseColor.rgb=mix(vec3(.46,.025,.004),vec3(1.,.18,.002),glow);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.53+.32*pulse,.05),vein);
        diffuseColor.a=opacity*(.39+.29*glow+.32*vein);
      }
    `)
  }
  return (enabled,t)=>{fire.value=enabled?1:0;clock.value=t}
}
function breath(jet,light,obj,origin,end,p,time,execution){
  const [red,gold,white]=palettes.Dragonfire
  const y=ground(end.x,end.z)+(execution?1.15:.18)
  const dx=end.x-origin.x,dy=y-origin.y,dz=end.z-origin.z
  const reach=clamp(p),size=execution?.52:1
  const uniforms=jet.material.uniforms
  uniforms.jaw.value.copy(origin)
  uniforms.target.value.set(end.x,y,end.z)
  uniforms.reach.value=reach
  uniforms.clock.value=time
  uniforms.width.value=size
  jet.visible=reach>.001
  shard(obj,origin.x,origin.y,origin.z,.15,.31,white,dx,dy,dz)
  for(let i=0;i<=8;i++){
    const u=reach*i/8,radius=size*(.92+2.2*u)
    light.add(origin.x+u*dx,origin.y+u*dy,origin.z+u*dz,radius,radius,0xff5010)
  }
  const horizontal=Math.hypot(dx,dz)
  const sx=horizontal?dz/horizontal:1,sz=horizontal?-dx/horizontal:0
  for(let i=0;i<94;i++){
    const u=reach*((time*(.88+.12*(i%7))+i*.618)%1),a=i*2.4+u*3
    const r=size*(.2+u*2.5)*(.38+.11*(i%9))
    const w=.013+.023*(1+Math.sin(i*19+time*7))*.5
    shard(obj,origin.x+u*dx+sx*r*Math.cos(a),origin.y+u*dy+r*Math.sin(a)+u*u*.6,
      origin.z+u*dz+sz*r*Math.cos(a),w,w*(2+i%6),i%4?gold:red,dx,dy+u*4,dz)
  }
}
function stars(light,obj,circles,p,time){
  const [amethyst,blue,white]=palettes['Falling stars']
  for(const [i,c] of circles.entries()){
    const angle=i*2.4
    const dx=4*Math.cos(angle),dz=4*Math.sin(angle)
    const h=ground(c.x,c.z)
    for(let j=0;j<24;j++){
      const u=clamp(p-j*.012),fall=1-u*u
      const x=c.x+dx*fall,y=h+16*fall,z=c.z+dz*fall
      const width=(1-j/24)*(.37+.09*Math.sin(time*18+i+j))
      if(j===0)light.add(x,y,z,2.6,3.4,blue)
      shard(obj,x,y,z,width,width*2.8,j===0?white:j<11?blue:amethyst,dx,16,dz)
      if(j%2)continue
      const a=j*.56+time*12
      shard(obj,x+width*1.6*Math.cos(a),y,z+width*1.6*Math.sin(a),
        width*.38,width*1.9,j<6?white:amethyst,dx,16,dz)
    }
  }
}
function windup(obj,w,left,time){
  const [,gold,white]=palettes[w.name]
  const sweep=w.name==='Tail sweep'
  // Inset chevrons close toward each impact point over the cast.
  for(const c of w.circles){
    if(w.name==='Dragonfire'){
      for(let i=0;i<8;i++){
        const phase=(time*.84+i*.618+c.x*.17+c.z*.13)%1+1
        const u=phase%1,angle=i*2.4+c.z
        const x=c.x+Math.sin(angle)*(c.r-.32),z=c.z+Math.cos(angle)*(c.r-.32)
        const size=.036*Math.sin(Math.PI*u)
        shard(obj,x,ground(x,z)+.09+u*u*1.35,z,size,size*2.6,i%3?gold:white,.3,1,.2)
      }
      continue
    }
    const r=(c.r+.5)*(.12+.78*left/w.duration)
    for(let k=0;k<4;k++){
      const a=k*Math.PI/2+(sweep?time*2:.785)
      const dx=Math.sin(a),dz=Math.cos(a)
      for(let s of [-1,1]){
        const x=c.x+r*dx+s*.15*dz,z=c.z+r*dz-s*.15*dx
        shard(obj,x,ground(x,z)+.07,z,.08,.34,left<.6?white:gold,dx+s*dz,0,dz-s*dx)
      }
    }
  }
  if(sweep&&left<1.2){
    const c=w.circles[0]
    for(let i=0;i<86;i++){
      const a=tau*(1-left/1.2)-i*.041,r=(c.r-.45)*(1-i*.005)
      const x=c.x+r*Math.sin(a),z=c.z+r*Math.cos(a)
      shard(obj,x,ground(x,z)+.19,z,.16-i*.0015,.5,i%3?white:gold,Math.cos(a),.04,-Math.sin(a))
    }
  }
  if(w.name==='Skyfall slam'){
    for(const c of w.circles)for(let i=0;i<18;i++){
      const a=tau*i/18,r=c.r*.78,x=c.x+r*Math.sin(a),z=c.z+r*Math.cos(a)
      const u=1-left/w.duration
      shard(obj,x,ground(x,z)+.17+u*(.55+.35*Math.sin(time*6+i)),z,
        .065+.09*u,.16+.28*u,i%4?0x573039:gold,Math.sin(a)*.5,1,Math.cos(a)*.5)
    }
  }
}

function contact(light,obj,p){
  const {technique,circles}=obj.userData
  const [rim,core,hot]=palettes[technique]
  const slam=technique==='Skyfall slam',sweep=technique==='Tail sweep'
  const fire=technique==='Dragonfire'
  const n=Math.min(104,Math.floor(512/circles.length))
  for(const [k,c] of circles.entries()){
    const radius=c.r+.45
    const heat=Math.sin(Math.PI*Math.sqrt(p))
    const y=ground(c.x,c.z)
    light.add(c.x,y+.48,c.z,radius*1.6*(1-p),(.7+heat)*radius*.95,core)
    if(fire){
      for(let i=0;i<n;i++){
        const a=i*2.39996+k*1.71,dx=Math.sin(a),dz=Math.cos(a)
        const seed=.5+.5*Math.sin(i*97.21+k*29)
        const r=radius*(.09+.87*seed)*(1-(1-p)**3)
        const x=c.x+dx*r,z=c.z+dz*r
        const lift=.11+p*(1-p)*(2+10*(1-seed))+p*.44
        const w=(.012+.037*seed)*(1-p*p)
        shard(obj,x,ground(x,z)+lift,z,w,w*(2+i%5),
          i%5===0?hot:i%3?core:rim,dx*(1-p),1.3-2*p,dz*(1-p))
      }
      continue
    }
    // A square shock front reaches the same corner tiles as the hit test.
    for(let i=0;i<n;i++){
      const a=i*2.39996+k,dx=Math.sin(a),dz=Math.cos(a)
      const front=i%3!==0
      const r=radius*(front?1-(1-p)**4:p*(.24+.12*(i%6)))/Math.max(Math.abs(dx),Math.abs(dz))
      const x=c.x+dx*r,z=c.z+dz*r
      const lift=front?.16:p*(1-p)*(sweep?3:slam?14:9)*(1+.18*(i%5))
      const width=(1-p)*Math.min(.44,radius*.1)*(front?.75:1.65)
      const tint=front?(i%2?core:hot):slam?0x724543:rim
      shard(obj,x,ground(x,z)+lift,z,width,front?width*3.3:width*2.8,
        tint,front?dz:dx,front?.1:1.5-p,front?-dx:dz)
    }
    shard(obj,c.x,ground(c.x,c.z)+.15,c.z,.55*(1-p),1.9*(1-p),hot)
  }
  obj.material.opacity=Math.min(1,(1-p)*2)
}
export function isVesperEffect(e,actors){
  if(e.type!=='areaImpact'&&!(e.type==='attack'&&(e.areaResolved||e.spell==='Dragonfire'||e.spell==='Falling stars')))return false
  return e.vesper===true||actors.some(a=>a.id===e.actorId&&a.boss==='dragon')
}
export function updateVesperAttacks(view,frame,time,events=[]){
  const {scene}=view
  let state=pools.get(scene)
  const a=frame.warnings.find(a=>a.boss==='dragon'&&a.hp>0)
  const w=state?.hit!=null&&time-state.hit<.65&&state.impact.userData.technique===a?.warning?.name?null:a?.warning
  if(!state&&!w&&!events.some(e=>e.vesper))return
  state??=create(scene)
  const {tiles,flight,impact,origin,light}=state
  const player=view.models.get(view.game?.hero?.id)?.root
  state.marker.visible=!!(w&&player?.visible&&view.game.hero.hp>0&&!view.scope&&!view.firstPerson&&
    Math.hypot(player.position.x-a.x,player.position.z-a.z)<23)
  if(state.marker.visible){
    state.marker.position.copy(player.position)
    state.marker.position.y+=.19
  }
  state.jet.visible=false
  state.floor(w?.name==='Dragonfire',time)
  light.begin()
  flight.count=impact.count=0
  tiles.visible=false
  for(const e of events){
    if(!isVesperEffect(e,frame.actors))continue
    if(e.type==='areaImpact'&&palettes[e.technique]&&e.circles?.length){
      impact.userData={technique:e.technique,circles:e.circles}
      state.marker.visible=false
      state.hit=time
      state.fireSource=e.technique==='Dragonfire'?frame.actors.find(actor=>actor.id===e.actorId):null
      state.key=null
    }
    if(e.execution&&Number.isFinite(e.impactX+e.impactZ)){
      state.execution={caster:{id:e.actorId,x:e.x,z:e.z},target:{x:e.impactX,z:e.impactZ,r:1},at:time,life:e.flight||.6,id:e.targetId}
    }
  }
  const execution=state.execution
  if(execution){
    const p=(time-execution.at)/execution.life
    if(events.some(e=>e.type==='damage'&&e.actorId===execution.id&&e.sourceId===execution.caster.id)){
      impact.userData={technique:'Dragonfire',circles:[execution.target]}
      state.hit=time
      state.execution=null
    }else if(p>=0&&p<1.2){
      flight.userData={technique:'Dragonfire',circles:[execution.target]}
      flight.geometry=flame
      breath(state.jet,light,flight,mouth(view,execution.caster,origin),execution.target,p,time,true)
    }else state.execution=null
  }
  if(w&&palettes[w.name]&&w.circles?.length&&state.hit!==time){
    const key=w.name+'|'+w.circles.map(c=>[c.x,c.z,c.r].join(',')).join('|')
    if(key!==state.key){
      state.key=key
      tiles.geometry.dispose()
      tiles.geometry=terrain(w.circles,palettes[w.name])
      tiles.userData={technique:w.name,circles:w.circles}
      state.remaining=null
    }
    if(state.remaining!==w.remaining){
      state.remaining=w.remaining
      state.at=time
    }
    const left=Math.max(0,w.remaining-Math.min(.6,time-state.at))
    tiles.visible=true
    tiles.material.opacity=.82+.13*Math.sin(time*9)+.05*(1-left/w.duration)
    flight.userData=tiles.userData
    flight.geometry=crystal
    windup(flight,w,left,time)
    if(w.name==='Dragonfire'&&left<=.65){
      flight.geometry=flame
      breath(state.jet,light,flight,mouth(view,a,origin),w.circles.at(-1),1-left/.6,time,false)
    }
    if(w.name==='Falling stars'&&left<=1.2)stars(light,flight,w.circles,1-left/1.2,time)
  }else state.key=null
  if(state.hit!=null){
    const p=(time-state.hit)/.65
    // Fade the jet at contact without extending the damage or warning.
    if(p>=0&&p<.52&&state.fireSource?.hp>0&&!w&&!execution&&impact.userData.technique==='Dragonfire'){
      breath(state.jet,light,flight,mouth(view,state.fireSource,origin),impact.userData.circles.at(-1),1,time,false)
      state.jet.material.uniforms.width.value=1.3*(1-Math.pow(p/.52,3))
    }
    if(p>=0&&p<1)contact(light,impact,p)
    else state.hit=null
  }
  finish(flight)
  finish(impact)
  light.end()
}
