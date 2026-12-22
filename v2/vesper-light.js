import * as T from 'three'
import {PRISON_CENTER} from './prison-site.js'
import {elevation} from './passes.js'
import {vesperLift} from './vesper-ground.js'

// A single batch of soft light around molten cores and the falling ice.
// Camera-facing quads retain depth testing against the dragon and landscape.
export function makeVesperLight(scene){
  const geometry=new T.PlaneGeometry(2,2)
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    vertexShader:`
      varying vec2 q;
      varying vec3 tint;
      void main(){
        q=position.xy;
        tint=instanceColor;
        vec4 eye=modelViewMatrix*instanceMatrix[3];
        eye.xy+=q*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec2 q;
      varying vec3 tint;
      void main(){
        float r=dot(q,q);
        float v=max(0.,1.-r);
        float fire=step(tint.b,tint.r);
        vec3 hue=mix(tint,tint*vec3(1.,.56,.39),fire);
        gl_FragColor=vec4(hue,v*v*(.14+.23*v*v*v)*mix(1.,.54,fire));
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.InstancedMesh(geometry,material,64)
  mesh.name='Vesper • radiance'
  mesh.frustumCulled=false
  mesh.renderOrder=12
  mesh.count=0
  mesh.raycast=()=>{}
  scene.add(mesh)
  const transform=new T.Matrix4(),tint=new T.Color()
  return {
    begin(){mesh.count=0},
    add(x,y,z,rx,ry,hex){
      if(mesh.count>=64)return
      transform.makeScale(rx,ry,1).setPosition(x,y,z)
      mesh.setMatrixAt(mesh.count,transform)
      mesh.setColorAt(mesh.count++,tint.setHex(hex))
    },
    end(){
      mesh.visible=mesh.count>0
      if(!mesh.visible)return
      mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
    }
  }
}

// Fit the shadows to the sloping paving. Their centers follow the final
// animated joints so raised claws soften independently of the planted pair.
const contacts=new WeakMap()
const floor=(x,z)=>elevation(x,z)+vesperLift(x,z)
function createContacts(scene){
  const geometry=new T.BufferGeometry(),capacity=20,steps=4
  const count=capacity*(steps+1)**2,indices=[]
  const positions=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const marks=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  for(let k=0,i=0;k<capacity;k++)for(let j=0;j<=steps;j++)for(let l=0;l<=steps;l++,i++){
    marks.setXYZ(i,2*l/steps-1,2*j/steps-1,0)
    if(j&&l)indices.push(i-steps-2,i-1,i,i-steps-2,i,i-steps-1)
  }
  geometry.setAttribute('position',positions)
  geometry.setAttribute('mark',marks)
  geometry.setIndex(indices)
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      attribute vec3 mark;
      varying vec3 v;
      void main(){
        v=mark;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 v;
      void main(){
        float r=dot(v.xy,v.xy);
        float alpha=(1.-smoothstep(.015,1.,r))*abs(v.z);
        vec3 tint=v.z<0.?vec3(1.,.145,.012):vec3(.009,.004,.023);
        gl_FragColor=vec4(tint,alpha);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geometry,material),point=new T.Vector3()
  mesh.name='Vesper • contact shadows'
  mesh.frustumCulled=false
  mesh.raycast=()=>{}
  mesh.renderOrder=2
  scene.add(mesh)
  // Cache valley height on a half-tile lattice. The platform profile stays exact.
  const heights=new Float32Array(97*97).fill(NaN)
  function height(i,j){
    const index=i+j*97
    if(Number.isNaN(heights[index]))heights[index]=elevation(PRISON_CENTER.x+i*.5-24,PRISON_CENTER.z+j*.5-24)
    return heights[index]
  }
  function surface(x,z){
    const u=(x-PRISON_CENTER.x)*2+48,v=(z-PRISON_CENTER.z)*2+48
    if(u<0||v<0||u>=96||v>=96)return floor(x,z)
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
    return (1-b)*((1-a)*height(i,j)+a*height(i+1,j))+
      b*((1-a)*height(i,j+1)+a*height(i+1,j+1))+vesperLift(x,z)
  }
  let n=0
  function stamp(x,z,rx,rz,yaw,strength){
    if(n>=capacity)return
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const first=n++*(steps+1)**2
    for(let i=first;i<first+(steps+1)**2;i++){
      const dx=marks.getX(i)*rx,dz=marks.getY(i)*rz
      const px=x+c*dx+s*dz,pz=z+c*dz-s*dx
      positions.setXYZ(i,px,surface(px,pz)+.129,pz)
      marks.setZ(i,strength)
    }
  }
  return {mesh,draw(model,warning){
    n=0
    const {body,feet,tail,mouth}=model.rig
    const yaw=model.root.rotation.y,scale=model.root.scale.x
    body.updateWorldMatrix(true,true)
    point.setFromMatrixPosition(body.matrixWorld)
    stamp(point.x,point.z,4.9,6.8,yaw,.29)
    for(const foot of feet){
      point.set(0,0,.11).applyMatrix4(foot.matrixWorld)
      const lift=Math.max(0,point.y-floor(point.x,point.z)-scale*.16)
      const weight=1/(1+lift*1.45)
      stamp(point.x,point.z,2.32,2.78,yaw,.39*weight)
      stamp(point.x,point.z,1.59,1.98,yaw,.72*weight)
    }
    for(let i=0;i<tail.length;i++){
      point.set(0,0,-.13).applyMatrix4(tail[i].matrixWorld)
      const radius=2.66-.21*i
      const lift=Math.max(0,point.y-floor(point.x,point.z)-radius*.55)
      stamp(point.x,point.z,radius,radius,0,.46/(1+lift*.48))
    }
    if(warning?.name==='Dragonfire'&&warning.remaining<1.2){
      point.setFromMatrixPosition(mouth.matrixWorld)
      stamp(point.x,point.z,3.7,4.7,yaw,-.27*Math.min(1,(1.2-warning.remaining)*2))
    }
    geometry.setDrawRange(0,n*steps*steps*6)
    positions.needsUpdate=marks.needsUpdate=true
    mesh.visible=true
  }}
}

export function updateVesperContacts(view,frame){
  let batch=contacts.get(view.scene)
  const actor=frame.actors.find(a=>a.boss==='dragon'&&a.hp>0)
  const model=actor&&view.models.get(actor.id)
  if(!model?.rig||!model.root.visible||!model.root.parent){
    if(batch)batch.mesh.visible=false
    return
  }
  if(!batch){
    batch=createContacts(view.scene)
    contacts.set(view.scene,batch)
  }
  batch.draw(model,actor.warning)
}
