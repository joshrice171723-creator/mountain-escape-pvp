import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
const models=RIFTMARCH_MODELS
const $=s=>document.querySelector(s)
const canvas=$('canvas'),scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.03,100)
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
const controls=new OrbitControls(camera,canvas)
controls.enablePan=false;controls.autoRotateSpeed=1.8
const draw=()=>renderer.render(scene,camera)
controls.addEventListener('change',draw)
scene.add(new T.HemisphereLight(0xe1f4ff,0xedc6b5,1.65))
for(const [x,y,z,color,power] of [[-3,5,5,0xffedcf,2.25],[3,3,-4,0x90dfff,2.6]]){
 const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l)
}
const plinth=new T.Group();scene.add(plinth)
for(const [radius,y,height,color] of [[1,-.07,.12,0x182932],[1.007,-.034,.012,0xeabb70],[.985,-.013,.022,0x34464c]]){
 const m=new T.Mesh(new T.CylinderGeometry(radius,radius,height,64),new T.MeshStandardMaterial({color,roughness:.7}))
 m.position.y=y;plinth.add(m)
}
let current,dist,pitch,yaw,center,seq=0
function reset(){
 if(!current)return
 const d=dist*Math.max(1,1/camera.aspect)
 controls.target.set(0,center,0)
 camera.position.setFromSphericalCoords(d,Math.PI/2-pitch,yaw).add(controls.target)
 controls.minDistance=.65;controls.maxDistance=d*2.5
 controls.update();draw()
}
new ResizeObserver(()=>{
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();reset()
}).observe(canvas)
$('#reset').onclick=reset
$('#spin').onclick=()=>{
 controls.autoRotate=!controls.autoRotate
 $('#spin').setAttribute('aria-pressed',String(controls.autoRotate))
 renderer.setAnimationLoop(controls.autoRotate?()=>controls.update():null)
}
const loader=new GLTFLoader()
const buttons=models.map((item,i)=>{
 const b=document.createElement('button')
 b.textContent=item.name;b.onclick=()=>select(i).catch(e=>{$('#stats').textContent=e.message})
 $('nav').append(b);return b
})
async function select(i){
 const id=++seq,{name,type,bytes,id:key,yaw:angle=0}=models[i]
 const array=Uint8Array.from(atob(bytes),c=>c.charCodeAt(0))
 const {scene:model}=await loader.parseAsync(array.buffer,'')
 if(seq!==id)return
 if(current){
  scene.remove(current)
  current.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of [o.material].flat()){for(const t of Object.values(m))if(t?.isTexture){t.dispose();t.image?.close?.()}m.dispose()}}})
  URL.revokeObjectURL($('#file').href)
 }
 current=model
 let count=0
 model.traverse(o=>{if(o.isMesh)count+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3})
 model.rotation.y+=angle
 const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3())
 const scale=2.8/Math.max(size.x,size.y,size.z)
 model.scale.multiplyScalar(scale)
 model.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-scale);model.position.y=-box.min.y*scale
 scene.add(model)
 const pass=type==='Terrain'
 pitch=pass?.52:type==='Props'?.27:.105
 yaw=pass?.44:key.includes('mage')?-.18:.3
 center=size.y*scale*.48
 dist=pass?7.65:type==='Props'||key==='sun-shield'?6.9:6.12
 plinth.scale.setScalar(pass?1.68:Math.max(.6,Math.max(size.x,size.z)*scale*.58))
 $('#group').textContent=type
 $('h1').textContent=name
 $('#stats').textContent=count.toLocaleString('en-US')+' triangles · '+Math.ceil(array.length/1024)+' KiB'
 $('#file').download=key+'.glb';$('#file').href=URL.createObjectURL(new Blob([array],{type:'model/gltf-binary'}))
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
 reset()
}
buttons[0].click()
