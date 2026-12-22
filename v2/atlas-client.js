import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
const {marks,depth,heights,colors,access,wall,river}=__WORLD__
const scene=new T.Scene(),cam=new T.PerspectiveCamera(48,1,.5,6500),r=new T.WebGLRenderer({antialias:true}),canvas=r.domElement
document.querySelector('#map').append(canvas)
r.setClearColor(0x0c1420);r.setPixelRatio(Math.min(devicePixelRatio,2))
const controls=new OrbitControls(cam,canvas),output=document.querySelector('output')
controls.maxPolarAngle=1.47;controls.minDistance=12;controls.maxDistance=4300
const geo=new T.PlaneGeometry(850,depth+72,170,(depth+72)/4).rotateX(-Math.PI/2).translate(0,0,(72-depth)/2)
heights.forEach((h,i)=>geo.attributes.position.setY(i,h))
geo.computeVertexNormals()
const land=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}))
scene.add(land,new T.HemisphereLight(0xffffff,0x8581aa,1.55))
const sun=new T.DirectionalLight(0xffefcf,2);sun.position.set(-600,700,350);scene.add(sun)
let blocked=false
function paint(){
 const v=new Float32Array(3*colors.length)
 colors.forEach((c,i)=>new T.Color(blocked?(access[i]?0x70bceb:0x302d39):c).toArray(v,i*3))
 geo.setAttribute('color',new T.BufferAttribute(v,3))
}
paint()
function line(path,color,opacity=1){
 const obj=new T.Line(new T.BufferGeometry().setFromPoints(path.map(([x,z])=>new T.Vector3(x,2,z))),new T.LineBasicMaterial({color,transparent:true,opacity,depthTest:false}))
 obj.renderOrder=1;scene.add(obj)
}
for(let x=-425;x<=425;x+=100)line([[x,0],[x,-depth]],0xffffff,.24)
for(let z=0;z>=-depth;z-=100)line([[-425,z],[425,z]],0xffffff,.24)
line(river,0x5ed8ff);line([[-425,wall],[-19,wall]],0xbbfaff);line([[-7,wall],[425,wall]],0xbbfaff)
line([[-73,0],[108,0],[108,72],[-28,72],[-28,30],[-73,30],[-73,0]],0xffd98a)
const draw=()=>r.render(scene,cam)
const groups={Bosses:'#ff5252',Portals:'#52ffff',Sites:'#fff7cd',Town:'#ffd76b',Agility:'#78eea5',Fishing:'#5ecaff',Mining:'#dfabfe',Elites:'#ff8e42',Enemies:'#ff9696',Trees:'#41765e'}
const nodes=[]
for(const [group,color] of Object.entries(groups)){
 const rows=marks.filter(a=>a[0]===group)
 const geo=new T.BufferGeometry().setFromPoints(rows.map(([,n,x,z,y])=>new T.Vector3(x,y+3,z)))
 const dots=new T.Points(geo,new T.PointsMaterial({color,size:group==='Trees'?3:group==='Enemies'?5:9,sizeAttenuation:false,depthTest:false,transparent:true}))
 dots.renderOrder=2;dots.visible=!['Enemies','Trees','Elites'].includes(group);dots.userData.rows=rows;nodes.push(dots);scene.add(dots)
 const label=document.createElement('label');label.style.color=color
 const check=document.createElement('input');check.type='checkbox';check.checked=dots.visible;check.onchange=()=>{dots.visible=check.checked;draw()}
 label.append(check,group+' '+rows.length);document.querySelector('#layers').append(label)
}
function aim(x,z,y,d){controls.target.set(x,y,z);cam.position.set(x,y+d,z+d*.43);controls.update();draw()}
function home(){aim(0,-depth/2,0,Math.max(1860,1050/cam.aspect))}
function resize(){r.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();draw()}
controls.addEventListener('change',draw);addEventListener('resize',resize);resize();home()
document.querySelector('#reset').onclick=home
document.querySelector('#top').onclick=()=>{cam.position.copy(controls.target).add(new T.Vector3(0,controls.getDistance(),.01));controls.update()}
document.querySelector('#access').onclick=()=>{blocked=!blocked;paint();draw()}
const q=document.querySelector('input[placeholder]'),sel=document.querySelector('select')
function show([g,n,x,z,y]){output.textContent=g+' · '+n+'   X '+x.toFixed(1)+'   Z '+z.toFixed(1)+'   Height '+y.toFixed(1)+' u'}
q.oninput=()=>{sel.replaceChildren(new Option('Go to marker',''));marks.forEach(([g,n],i)=>{if((g+' '+n).toLowerCase().includes(q.value.toLowerCase())&&sel.length<161)sel.add(new Option(n+' · '+g,i))})}
q.oninput();sel.onchange=()=>{const a=marks[sel.value];if(!a)return;show(a);aim(a[2],a[3],a[4],115)}
let down
canvas.onpointerdown=e=>down=[e.clientX,e.clientY]
canvas.onpointerup=e=>{
 if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return
 const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam)
 ray.params.Points.threshold=controls.getDistance()*6/innerHeight
 const hit=ray.intersectObjects(nodes.filter(n=>n.visible))[0]
 if(hit)return show(hit.object.userData.rows[hit.index])
 const p=ray.intersectObject(land)[0]?.point
 if(p)show(['Ground','Interpolated',p.x,p.z,p.y])
}
