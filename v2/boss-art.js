import * as T from 'three'

import {elevation} from './passes.js'
import {bossRadius} from './bosses.js'

const layers=new WeakMap()
const disk=new T.CircleGeometry(1,64),rim=new T.RingGeometry(.94,1,64)
function surface(shape,color,opacity,order){
  const mesh=new T.Mesh(shape,new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide}))
  mesh.rotation.x=-Math.PI/2
  mesh.renderOrder=order
  return mesh
}
function marker(){
  const g=new T.Group()
  g.add(surface(disk,0xf71731,.28,6),surface(rim,0xff4525,.96,7),surface(rim,0xffdc87,1,8))
  return g
}
// Divide a circle union into disjoint power cells. At each point the cell
// owner maximizes r² - distance². Clipping its square by the other owners
// leaves a convex polygon; the shader tests the true curved boundary.
function joinedWarning(){
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{progress:{value:0},pulse:{value:0}},
    vertexShader:`attribute vec3 radial;
      varying vec3 circle;
      void main(){
        circle=radial;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 circle;
      uniform float progress,pulse;
      void main(){
        float inset=circle.z-length(circle.xy);
        if(inset<0.)discard;
        float width=min(.19,circle.z*.14);
        float edge=1.-smoothstep(width*.54,width,inset);
        vec3 rim=mix(vec3(1.,.085,.018),vec3(1.,.65,.14),progress);
        gl_FragColor=vec4(mix(vec3(.92,.014,.045),rim,edge),
          mix(.15+.075*progress+.025*pulse,.96,edge));
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(new T.BufferGeometry(),material)
  mesh.renderOrder=7
  mesh.name='Joined danger area'
  return mesh
}

function shapeWarning(mesh,circles,upper){
  const state=mesh.userData
  if(state.upper===upper&&state.cells?.length===circles.length&&
    circles.every((c,i)=>c.x===state.cells[i].x&&c.z===state.cells[i].z&&c.r===state.cells[i].r))return
  state.upper=upper
  state.cells=circles.map(({x,z,r})=>({x,z,r}))
  // Local coordinates retain sub-tile precision at the far end of the map.
  const origin=circles[0]
  mesh.position.set(origin.x,0,origin.z)
  const positions=[],radial=[]
  for(let i=0;i<circles.length;i++){
    const {x,z,r}=circles[i]
    let poly=[[-r,-r],[r,-r],[r,r],[-r,r]]
    for(let j=0;j<circles.length&&poly.length;j++){
      if(i===j)continue
      const other=circles[j],dx=other.x-x,dz=other.z-z,d2=dx*dx+dz*dz
      if(d2>=(r+other.r)**2)continue
      if(!d2){
        if(other.r>r||other.r===r&&j<i)poly=[]
        continue
      }
      const limit=(d2+r*r-other.r**2)*.5
      const clipped=[]
      let a=poly.at(-1),da=dx*a[0]+dz*a[1]-limit
      for(const b of poly){
        const db=dx*b[0]+dz*b[1]-limit
        if((da>0)!==(db>0)){
          const t=da/(da-db)
          clipped.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])
        }
        if(db<=0)clipped.push(b)
        a=b;da=db
      }
      poly=clipped
    }
    const y=elevation(x,z,upper)+.09
    for(let k=2;k<poly.length;k++)for(const [u,v] of [poly[0],poly[k-1],poly[k]]){
      positions.push(x-origin.x+u,y,z-origin.z+v)
      radial.push(u,v,r)
    }
  }
  mesh.geometry.dispose()
  mesh.geometry=new T.BufferGeometry()
  mesh.geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  mesh.geometry.setAttribute('radial',new T.Float32BufferAttribute(radial,3))
}

export function updateWarnings(scene,rivals,time){
  let pool=layers.get(scene)
  if(!pool)layers.set(scene,pool=[])
  const joined=pool.joined??=[]
  let n=0,used=0
  for(const a of rivals){
    const w=a.warning
    if(!w||a.hp<=0)continue
    const progress=1-w.remaining/w.duration
    if(w.circles.length>=8&&!w.name){
      if(!joined[used]){
        joined[used]=joinedWarning()
        scene.add(joined[used])
      }
      const mesh=joined[used++]
      shapeWarning(mesh,w.circles,!!a.upper)
      mesh.material.uniforms.progress.value=progress
      mesh.material.uniforms.pulse.value=Math.sin(time*12)
      mesh.visible=true
      continue
    }
    for(const c of w.circles){
      if(!pool[n]){
        pool[n]=marker()
        scene.add(pool[n])
      }
      const g=pool[n++]
      g.visible=true
      g.position.set(c.x,elevation(c.x,c.z,!!a.upper)+.09,c.z)
      // The inbound object is a cue. Only the server impact can trigger a burst.
      const star=w.name==='Falling stars',ice=w.name==='Lunar frost'||w.name==='Winter crown'
      let bolt=g.children[3]
      if(star||ice){
        if(!bolt){
          bolt=new T.Mesh(shard,new T.MeshBasicMaterial())
          g.add(bolt)
        }
        const clock=bolt.userData
        if(clock.owner!==a.id||clock.remaining!==w.remaining||clock.name!==w.name){
          clock.owner=a.id;clock.remaining=w.remaining;clock.name=w.name;clock.at=time
        }
        const left=Math.max(.025,w.remaining-Math.min(.6,time-clock.at))
        const u=Math.max(0,1-left/1.2)
        bolt.material.color.setHex(star?0xffc448:0x93eeff)
        bolt.position.set(star?(1-u)*3/c.r:0,(1-u*u)*(star?13:6)/c.r,0)
        bolt.scale.set(.18,star?.44:.66,.18)
        bolt.rotation.set(.06,time*3,star?-.24:0)
        bolt.visible=u>0
      }else if(bolt)bolt.visible=false
      g.scale.setScalar(c.r)
      g.children[0].material.opacity=.22+.17*progress+.08*Math.sin(time*12)
      g.children[2].scale.setScalar(Math.max(.02,progress))
    }
  }
  for(;used<joined.length;used++)joined[used].visible=false
  for(;n<pool.length;n++)pool[n].visible=false
}

const ember=new T.IcosahedronGeometry(1,0)
export function bossEffect(view,e,actors){
  if(e.type==='areaImpact'){strikeGround(view,e);return true}
  if(e.areaResolved&&e.special!=='tailSweep')return true
  const sweep=e.special==='tailSweep'
  if(e.type!=='attack'||(!sweep&&e.spell!=='Dragonfire'))return false
  const a=actors.find(actor=>actor.id===e.actorId)
  const circles=a?.warning?.circles||[]
  const index=circles.findIndex(c=>c.x===e.impactX&&c.z===e.impactZ)
  const side=index<0?0:Math.sign(index-(circles.length-1)/2)
  const root=view.models.get(e.actorId)?.root
  const jaw=root?.getObjectByName(side?'sideHead'+side:'head')??(a?.dragonType==='twin'?root?.getObjectByName('sideHead1'):null)
  const ground=elevation(e.x,e.z),endY=sweep?0:elevation(e.impactX,e.impactZ)+.25
  const start=jaw?jaw.localToWorld(jaw.userData.mouth?new T.Vector3():new T.Vector3(0,-.12,.7)):new T.Vector3(e.x,ground+1.8,e.z)
  const radius=(bossRadius[a?.boss||a?.dragonType]??2)+3
  const count=sweep?42:24
  const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const obj=new T.InstancedMesh(ember,material,count)
  obj.frustumCulled=false
  const matrix=new T.Matrix4(),color=new T.Color()
  for(let i=0;i<count;i++){
    obj.setColorAt(i,color.set(i%3===0?0xffef95:i%3===1?0xff8b16:0xf33109))
  }
  view.scene.add(obj)
  view.effects.push({obj,age:0,life:sweep?.55:e.flight||.65,step(t){
    material.opacity=Math.min(1,(1-t)*(sweep?4:16))
    for(let i=0;i<count;i++){
      const f=i/(count-1)
      let x,y,z,size
      if(sweep){
        const angle=(a?.yaw||0)+Math.PI+6.28*t-3.9*f
        const r=radius*(.88+.09*Math.sin(Math.PI*f))
        x=e.x+Math.sin(angle)*r
        z=e.z+Math.cos(angle)*r
        y=elevation(x,z)+.45+.24*Math.sin(angle*3)
        size=radius*.085*(1-.85*f)
      }else{
        const u=Math.max(0,t-.43*f),wave=31*t+2.4*i
        const scatter=f*.46*Math.sin(Math.PI*u)
        x=start.x+(e.impactX-start.x)*u+scatter*Math.cos(wave)
        z=start.z+(e.impactZ-start.z)*u+scatter*Math.sin(wave)
        y=Math.max(elevation(x,z)+.22,start.y+(endY-start.y)*u+5*u*(1-u)+scatter*Math.sin(wave))
        size=u>0?(.48+.08*Math.cos(wave))*(1-.78*f):0
      }
      obj.setMatrixAt(i,matrix.makeScale(size,size,size).setPosition(x,y,z))
    }
    obj.instanceMatrix.needsUpdate=true
  },dispose(){obj.dispose();material.dispose()}})
  return true
}

// One instanced burst for the whole pattern. Positions come from the resolved
// warning, never from a target that may already have escaped.
const shard=new T.OctahedronGeometry(1)
const flarePlane=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2)
function impactLight(marks,color){
  const material=new T.ShaderMaterial({
    uniforms:{hue:{value:new T.Color(color)},phase:{value:0}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`varying vec2 v;void main(){v=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform vec3 hue;uniform float phase;
    void main(){
      float d=length(v),wave=1.-pow(1.-phase,3.);
      float glow=pow(max(0.,1.-d),2.)+0.64*(1.-smoothstep(0.,.19,abs(d-wave*.85)));
      gl_FragColor=vec4(hue,glow*(1.-phase));
    }`
  })
  const obj=new T.InstancedMesh(flarePlane,material,marks.length)
  const m=new T.Matrix4()
  marks.forEach((p,i)=>obj.setMatrixAt(i,m.makeScale(p.r,1,p.r).setPosition(p.x,p.y,p.z)))
  obj.frustumCulled=false
  return obj
}
const themes={
 frost:[0xeaffff,0x4eeaff,0x446bef],sun:[0xfffee4,0xffce35,0xff7019],
 moon:[0xffefff,0xe593ff,0x7653eb],fire:[0xfff49f,0xff8d21,0xdf3117],
 stone:[0xffe2a0,0xd48644,0x614339],steel:[0xffffff,0xffc585,0xcd5742]
}
function strikeGround(view,e){
  const name=e.technique,points=e.circles
  if(!points?.length)return
  const key=/Winter|frost/.test(name)?'frost':/Sun|Solar/.test(name)?'sun':
    /Moon|Crescent/.test(name)?'moon':/Dragon|stars/.test(name)?'fire':
    /Fault|Earth/.test(name)?'stone':'steel'
  const colors=themes[key],line=name==='Piercing strike',rock=key==='stone'
  const geom=rock?ember:shard
  const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false})
  const per=points.length>10?14:28
  const obj=new T.InstancedMesh(geom,mat,per*points.length)
  obj.frustumCulled=false
  const pose=new T.Object3D(),color=new T.Color()
  const marks=points.map(p=>({...p,y:elevation(p.x,p.z,!!e.upper)+.14}))
  const light=line?null:impactLight(marks,colors[1])
  if(light)obj.add(light)
  const heights=line?Array.from({length:per},(_,k)=>{
    const u=k/(per-1),p=marks[0]
    return elevation(e.fromX+(p.x-e.fromX)*u,e.fromZ+(p.z-e.fromZ)*u,!!e.upper)
  }):null
  const put=(i,x,y,z,w,h,d,angle,tilt)=>{
    pose.position.set(x,y,z);pose.rotation.set(0,angle,tilt,'YXZ')
    pose.scale.set(w,h,d);pose.updateMatrix();obj.setMatrixAt(i,pose.matrix)
  }
  for(let i=0;i<obj.count;i++)obj.setColorAt(i,color.set(colors[i%3]))
  const fx={obj,age:0,life:rock?.79:.62,step(t){
    const fade=1-t,out=1-fade**3
    mat.opacity=Math.min(1,fade*2.4)
    if(light)light.material.uniforms.phase.value=t
    for(let j=0;j<marks.length;j++){
      const p=marks[j],r=p.r
      for(let k=0;k<per;k++){
        const i=j*per+k,angle=k*2.39996+j*.71,s=Math.sin(angle),c=Math.cos(angle)
        const seed=(k*17%29)/29
        if(line){
          const u=k/(per-1),x=e.fromX+(p.x-e.fromX)*u,z=e.fromZ+(p.z-e.fromZ)*u
          put(i,x,heights[k]+.55+out*.5+Math.sin(u*Math.PI)*.26,z,.12*fade,.24*fade,.48,Math.atan2(p.x-e.fromX,p.z-e.fromZ),0)
        }else if(k<per/2){
          const a=k*4*Math.PI/per,dist=r*(.14+.84*out)
          put(i,p.x+Math.sin(a)*dist,p.y+.06,p.z+Math.cos(a)*dist,dist*7/per,.09*fade,r*.1*fade,a,0)
        }else{
          const dist=r*(.1+.77*seed)*out
          if(key==='sun'){
            const axis=k%2,offset=r*(seed*2-1)*out
            put(i,p.x+(axis?offset:0),p.y+.35,p.z+(axis?0:offset),.13*fade,(1.7-Math.abs(offset)/r)*fade,.14*fade,axis?0:1.57,0)
            continue
          }
          if(key==='fire'){
            const phase=seed*6.28+t*2,spread=r*seed*out*.85
            put(i,p.x+Math.cos(phase)*spread,p.y+fade*(1.5-seed),p.z+Math.sin(phase)*spread,.32*fade,(1.9-seed)*fade,.29*fade,phase,.35)
            continue
          }
          const high=key==='sun'||key==='frost'
          const width=(.09+.2*seed)*Math.min(1.6,r*.6)*fade
          const rise=high?.3+Math.sin(Math.PI*t)*.87:4*t*fade*(.5+seed*1.5)
          put(i,p.x+s*dist,p.y+rise,p.z+c*dist,width,high?width*6:rock?width*1.3:width*3,width,angle,high?.12:.55+t*2)
        }
      }
    }
    obj.instanceMatrix.needsUpdate=true
  },dispose(){if(light){light.dispose();light.material.dispose()}obj.dispose();mat.dispose()}}
  fx.step(0);view.scene.add(obj);view.effects.push(fx)
}
