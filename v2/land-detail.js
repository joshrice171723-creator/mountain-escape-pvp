import {inRift} from './rift-clearance.js'
import * as T from 'three'
import {pilotGround,pilotWet,pilotLanes,pilotBounds,inPilot,shortcuts} from './pilot-ground.js'
import {region} from './navigation.js'
import {OLD_NORTH,ICE_END,ICE_MID,FIRE_MID,NORTH_Z,northBlocked} from './north-land.js'
import data from './pilot-data.json' with {type:'json'}
import batch from './district-data.json' with {type:'json'}

const size=5, tau=Math.PI*2
const tips=[
 [0x98bc49,0xc3ca60,0x82aa3d,0x49753a],
 [0xe2ab4d,0xdc9745,0xf8cf73,0xca7739],
 [0x8eaa73,0xb69c79,0x658977,0x466b59],
 [0xc3af84,0x9c8967,0xa57d48,0xc1af8d],
 [0x63813e,0x94a94b,0x447553,0x315939]
]
const stone=[0x94867a,0xc18054,0x627472,0xbac6d0,0x757f56,0x443639]
const scoria=[0x221f27,0x342932,0x51444a,0x6b4035,0x864832,0x625256]

// Index the construction footprint and actual route segments once, including
// the side stairs, bridge deck and every climb. Keep a shoulder for foliage.
function exclusionMap(){
 const bins=new Map()
 function insert(a,b,c,d,r,test){
  for(let i=Math.floor((a-r)/size);i<=Math.floor((c+r)/size);i++)
   for(let j=Math.floor((b-r)/size);j<=Math.floor((d+r)/size);j++){
    const k=i+j*1024
    if(!bins.has(k))bins.set(k,[])
    bins.get(k).push(test)
   }
 }
 for(const district of [...data.districts,...batch.districts]){
  for(const {bounds_XZ:[a,b,c,d]} of district?.survey?.construction?.structures??[])
   insert(a,b,c,d,1,(x,z)=>x>a-1&&x<c+1&&z>b-1&&z<d+1)
 }
 function corridor(points,r){
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[u,v]=points[i],dx=u-x,dz=v-z,den=dx*dx+dz*dz||1
   insert(Math.min(x,u),Math.min(z,v),Math.max(x,u),Math.max(z,v),r,(a,b)=>{
    const t=Math.max(0,Math.min(1,((a-x)*dx+(b-z)*dz)/den))
    return (a-x-t*dx)**2+(b-z-t*dz)**2<r*r
   })
  }
 }
 for(const l of pilotLanes)corridor(l.points_XZY,l.width/2+.85)
 for(const s of shortcuts)corridor(s.shortcut_XZY,s.landing_diameter_u/2+.6)
 corridor([[0,0],[0,-12]],3)
 return bins
}

// Preserve the measured travel lanes and the two portal landings.
function clearNorth(x,z){
 return z<OLD_NORTH&&(Math.min(Math.abs(x),Math.abs(Math.abs(x)-210),
   Math.abs(z-ICE_MID),Math.abs(z-ICE_END),Math.abs(z-FIRE_MID))<4.8||
   (x-355)**2+(z+1270)**2<400||x*x+(z+1490)**2<400||northBlocked(x,z))
}

// Fixed origins on the graded rock. The GPU animates one small point batch.
function fireEmbers(scene){
 const [west,,east]=pilotBounds,positions=[],colors=[],drifts=[]
 let seed=0x51c440a
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<390;i++){
  const x=west+5+rnd()*(east-west-10),z=NORTH_Z+5+rnd()*(ICE_END-NORTH_Z-10)
  if(clearNorth(x,z))continue
  for(let j=0;j<8;j++){
   const a=x+(rnd()-.5)*5,b=z+(rnd()-.5)*5
   if(clearNorth(a,b))continue
   positions.push(a,pilotGround(a,b)+.08,b)
   colors.push(1,.09+.52*rnd(),.012+.025*rnd())
   drifts.push(rnd(),.14+.23*rnd(),.46+2.3*rnd())
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('drift',new T.Float32BufferAttribute(drifts,3))
 const clock={value:0}
 const mat=new T.PointsMaterial({size:.18,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.emberSeconds=clock
  shader.vertexShader='uniform float emberSeconds; attribute vec3 drift; varying float spark;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   float age=fract(drift.x+drift.y*emberSeconds);
   float sway=sin(8.*age+drift.x*43.);
   vec3 transformed=position+vec3(age*(.45+.3*sway),age*drift.z,.27*age*sway);
   spark=4.*age*(1.-age);
  `)
  shader.fragmentShader='varying float spark;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 uv=gl_PointCoord-.5;
   diffuseColor.a*=spark*(1.-smoothstep(.015,.25,dot(uv,uv)));
  `)
 }
 const sparks=new T.Points(g,mat)
 sparks.name='Cinder fields'
 scene.add(sparks)
 return hero=>{
  sparks.visible=hero.z<ICE_END+156
  if(sparks.visible)clock.value=performance.now()*.001
 }
}

function tuftGeometry(){
 const positions=[],colors=[],indices=[],simple=[],tips=[]
 for(let i=0;i<9;i++){
  const a=i*2.4,u=Math.cos(a),v=Math.sin(a),h=.53+(i*7%9)/16,b=.18+i*.082
  const k=positions.length/3
  for(const [r,y,w,t] of [[b*.24,-.1,.079,.16],[b*.54,h*.63,.051,.67],[b,h,0,1]]){
   for(const side of [-1,1]){
    positions.push(u*r+side*w*v+.16*y,y,v*r-side*w*u)
    colors.push(t,t,t)
    if(!w)break
   }
  }
  indices.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4)
  simple.push(k,k+1,k+4)
  for(let j=0;j<5;j++)tips.push(u*b+.16*h,h,v*b,j===2||j===3?1:0)
 }
 const grass=new T.BufferGeometry(),straight=new T.BufferGeometry()
 grass.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 grass.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 grass.setAttribute('bladeTip',new T.Float32BufferAttribute(tips,4))
 grass.setIndex(indices)
 grass.computeVertexNormals()
 // Share the original roots, tips, colors and normals after the bend collapses.
 for(const key of ['position','color','normal'])straight.setAttribute(key,grass.getAttribute(key))
 straight.setIndex(simple)
 return {grass,straight}
}

// Curled fronds, paired leaflets and a low arching stem.
function fernGeometry(){
 const pts=[],rgb=[]
 function face(a,b,c,t){pts.push(...a,...b,...c);rgb.push(t,t,t,t*.83,t*.83,t*.83,t,t,t)}
 for(let i=0;i<6;i++){
  const a=i*2.4,c=Math.cos(a),s=Math.sin(a)
  const at=(u,v,h=0)=>[u*c-v*s,Math.sin(u*2.65)*.53+u*.17+h,u*s+v*c]
  for(let j=0;j<6;j++){
   const u=j/6,v=(j+1)/6,t=.39+.095*j
   face(at(u,-.014),at(u,.014),at(v,0),t)
   if(j)for(const k of [-1,1])face(at(u-.08,0),at(u+.11,k*(.2-.019*j),.028),at(u+.065,0),t)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.computeVertexNormals()
 return g
}
// A steep ledge has no horizontal bed to support loose stones. Check both
// sides of the footprint on the same graded surface used by the player.
function sheer(x,z,y,r){
 const limit=1.6*r
 return Math.abs(pilotGround(x+r,z)-y)>limit||Math.abs(pilotGround(x-r,z)-y)>limit||
   Math.abs(pilotGround(x,z+r)-y)>limit||Math.abs(pilotGround(x,z-r)-y)>limit
}
export function addLandDetail(scene){
 const bins=exclusionMap(),{grass,straight}=tuftGeometry(),fern=fernGeometry(),rock=new T.IcosahedronGeometry(1)
 const foliage=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const mineral=new T.MeshLambertMaterial({flatShading:true})
 const focus={value:new T.Vector2()},embers=fireEmbers(scene)
 // Grass fades in exact 1/32-unit steps (10/320). Send integer ticks.
 const grassTicks=32
 // Keep the same rooted clumps across cell and preset changes. Stagger the
 // outer fade by instance order so we can skip the invisible tail of each draw.
 function localMaterial(base,bent=false,ticks=1){
  const material=base.clone()
  material.defines={LOCAL_COVER:1,COVER_TICKS:ticks,...(bent?{BENT_BLADES:1}:{})}
  material.onBeforeCompile=shader=>{
   shader.uniforms.coverFocus=focus
   shader.vertexShader=`
    uniform vec2 coverFocus;
    attribute float endRange;
    #ifdef BENT_BLADES
     attribute vec4 bladeTip;
    #endif
   `+shader.vertexShader.replace('#include <begin_vertex>',`
    vec3 rooted=position;
    #ifdef BENT_BLADES
     float straighten=bladeTip.w*smoothstep(7.,12.,distance(instanceMatrix[3].xyz,cameraPosition));
     rooted=mix(rooted,bladeTip.xyz,straighten);
     vColor.xyz=mix(vColor.xyz,instanceColor,straighten);
    #endif
    float distToRoot=distance(instanceMatrix[3].xz,coverFocus);
    float fadeEnd=endRange/float(COVER_TICKS);
    vec3 transformed=rooted*(1.-smoothstep(fadeEnd-6.,fadeEnd,distToRoot));
   `)
  }
  return material
 }
 const localGrass=localMaterial(foliage,true,grassTicks),localStraight=localMaterial(foliage,false,grassTicks),localStone=localMaterial(mineral),localFern=localMaterial(foliage)
 const active=new Map(),pool=[],m=new T.Object3D(),color=new T.Color()
 let last='',pending=[]
 function instances(geometry,material,count){
  const mesh=new T.InstancedMesh(geometry,material,count)
  mesh.count=0
  mesh.boundingBox=new T.Box3()
  mesh.receiveShadow=true
  mesh.name=geometry===fern?'Fern':geometry===grass||geometry===blades?'Bent grass':'Scree and outcrops'
  mesh.matrixAutoUpdate=false
  mesh.matrixWorldAutoUpdate=false
  return mesh
 }
 function fill({i,j,k}){
  const tile=pool.pop()??[instances(grass,localGrass,320),instances(rock,localStone,108),instances(fern,localFern,16)]
  const [plants,stones,ferns]=tile,tests=bins.get(k)??[]
  let seed=Math.imul(k^0x4aba17,2654435761)
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function put(mesh,x,y,z,r,h,d,tint,lean){
   if(mesh.count>=mesh.instanceMatrix.count)return
   // Keep scattered gravel off shear faces. A pebble planted on the height
   // sample alone can appear to hover well in front of a vertical cliff.
   const turn=rnd()*tau,light=.73+.48*rnd()
   if(mesh===stones&&sheer(x,z,y,Math.max(.17,r*.65)))return
   m.position.set(x,y,z)
   const {min,max}=mesh.boundingBox,extent=mesh.userData.radius*Math.max(r,h,d)
   min.x=Math.min(min.x,x-extent);min.y=Math.min(min.y,y-extent);min.z=Math.min(min.z,z-extent)
   max.x=Math.max(max.x,x+extent);max.y=Math.max(max.y,y+extent);max.z=Math.max(max.z,z+extent)
   m.scale.set(r,h,d)
   m.rotation.set(lean,turn,0,'YXZ')
   m.updateMatrix()
   mesh.setMatrixAt(mesh.count,m.matrix)
   mesh.setColorAt(mesh.count++,color.setHex(tint).multiplyScalar(light))
  }
  for(const mesh of tile){
   mesh.count=0
   mesh.boundingBox.makeEmpty()
   if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere()
   const sphere=mesh.geometry.boundingSphere
   mesh.userData.radius=sphere.radius+sphere.center.length()
  }
  for(let n=0;n<60;n++){
   const a=rnd()*size,b=rnd()*size
   const x0=i*size+a,z0=j*size+b
   if(!inPilot(x0,z0))continue
   const biome=region(x0,z0)
   const kind=biome==='fire'?5:biome==='frost'?3:biome==='clay'?1:biome==='moor'||pilotWet(x0,z0,3)?2:biome==='pine'?4:0
   const density=[1,.34,.91,.13,.83,0][kind]
   if(inRift(x0,z0,16))continue
   const y0=pilotGround(x0,z0)
   const slope=Math.hypot(pilotGround(x0+.25,z0)-y0,pilotGround(x0,z0+.25)-y0)*4
   const scree=kind===5||slope>.65||rnd()<(kind===1?.33:.16)
   if(!scree&&rnd()>density)continue
   const outcrop=kind===5?slope>.45&&rnd()<.47:slope>.85&&rnd()<.29
   const height=.09+.19*rnd()**2
   for(let p=0;p<(scree?5:8);p++){
    const x=x0+(rnd()-.5)*1.05,z=z0+(rnd()-.5)*1.05
    if(x<i*size||x>=(i+1)*size||z<j*size||z>=(j+1)*size||!inPilot(x,z))continue
    if(clearNorth(x,z)||tests.some(test=>test(x,z))||pilotWet(x,z,.12))continue
    const y=pilotGround(x,z)
    if(kind===4&&!p&&!scree&&rnd()<.41){
     const w=.27+rnd()*.31
     put(ferns,x,y,z,w,w,w,0x92bd4a,0)
    }else if(kind===4&&p===1&&!scree){
     put(stones,x,y+.009,z,.13,.009,.012,0x9a602d,0)
    }else if(scree){
     const r=outcrop&&!p?.38+.34*rnd():.025+rnd()**3*(slope>.65?.26:.13)
     put(stones,x,y-r*.09,z,r,r*(.38+.48*rnd()),r*.74,kind===5?scoria[Math.floor(rnd()*scoria.length)]:stone[kind],rnd()*.5-.25)
    }else{
     const h=height*(.51+.69*rnd())*(kind===1?1.26:1)
     put(plants,x,y,z,h,h,h,tips[kind][Math.floor(4*rnd())],0)
    }
   }
  }
  for(const mesh of tile){
   if(!mesh.count)continue
   mesh.instanceMatrix.needsUpdate=true
  }
  active.set(k,{tile,x:(i+.5)*size,z:(j+.5)*size})
 }
 // Bake every 40-unit patch once against the already graded terrain. Submit
 // only the visible region. Walking, turning and teleports never rebuild it.
 const span=40,samples=384,patches=new Map()
 const blades=new T.BufferGeometry()
 const points=[],shades=[]
 for(let n=0;n<5;n++){
  const a=n*2.4,u=Math.cos(a),v=Math.sin(a)
  points.push(-.28*v,-.14,.28*u,.28*v,-.14,-.28*u,.87*u,.64+.09*n,.87*v)
  shades.push(.34,.34,.34,.48,.48,.48,1,1,1)
 }
 blades.setAttribute('position',new T.Float32BufferAttribute(points,3))
 blades.setAttribute('color',new T.Float32BufferAttribute(shades,3))
 blades.computeVertexNormals()
 const rubble=new T.OctahedronGeometry(1)
 function patch(i,j,k){
  const pair=[instances(blades,foliage,samples),instances(rubble,mineral,samples)]
  for(const mesh of pair)mesh.count=0
  let seed=Math.imul(k^0x7ba518,2654435761)
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let n=0;n<samples;n++){
   const x=(i+rnd())*span,z=(j+rnd())*span
   if(!inPilot(x,z)||clearNorth(x,z)||pilotWet(x,z,.18))continue
   const tests=bins.get(Math.floor(x/size)+1024*Math.floor(z/size))
   if(tests?.some(test=>test(x,z)))continue
   if(inRift(x,z))continue
   const y=pilotGround(x,z),biome=region(x,z)
   const kind=biome==='fire'?5:biome==='frost'?3:biome==='clay'?1:biome==='moor'||pilotWet(x,z,3)?2:biome==='pine'?4:0
   const slope=Math.hypot((pilotGround(x+.5,z)??y)-y,(pilotGround(x,z+.5)??y)-y)
   const rocky=kind===5||slope>.32||rnd()<(kind===3?.89:kind===1?.49:.14)
   const mesh=pair[rocky?1:0],w=rocky?.13+.47*rnd()**2:.23+.32*rnd()
   m.position.set(x,y,z)
   m.rotation.set(0,tau*rnd(),0)
   // Flatten scree into chipped slabs and gather taller grasses into broad clumps.
   const clump=Math.sin(.39*x+.18*z)*Math.cos(.32*z-.23*x)
   m.scale.set(w,w*(rocky?.33+.11*clump:.71+.25*clump),w*(rocky?.68:.85))
   m.updateMatrix()
   const tint=kind===5?scoria[Math.floor(rnd()*scoria.length)]:rocky?stone[kind]:tips[kind][Math.floor(4*rnd())]
   const light=.69+.41*rnd()
   if(rocky&&(slope>.8||slope>.3&&sheer(x,z,y,.42)))continue
   mesh.setMatrixAt(mesh.count,m.matrix)
   mesh.setColorAt(mesh.count++,color.setHex(tint).multiplyScalar(light))
  }
  const populated=pair.filter(mesh=>mesh.count)
  for(const mesh of populated){
   // Trim the empty grass/rock slots before the first GPU upload.
   for(const name of ['instanceMatrix','instanceColor']){
    const buffer=mesh[name]
    mesh[name]=new T.InstancedBufferAttribute(buffer.array.slice(0,mesh.count*buffer.itemSize),buffer.itemSize)
   }
   mesh.computeBoundingBox()
  }
  if(populated.length)patches.set(k,populated)
 }
 const [west,north,east,south]=pilotBounds
 for(let j=Math.floor(north/span);j<Math.ceil(south/span);j++)
  for(let i=Math.floor(west/span);i<Math.ceil(east/span);i++)patch(i,j,i+1024*j)
 // Pack visible cells into six draws. Reuse unchanged spans on still frames;
 // camera turns only upload the range whose source or offset changed.
 function batch(geometry,material,capacity,perCell=0){
  const mesh=instances(geometry,material,capacity)
  mesh.frustumCulled=false
  mesh.visible=false
  if(geometry===straight)mesh.name='Bent grass'
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3)
  const buffers=[mesh.instanceMatrix,mesh.instanceColor]
  const ticks=perCell===320?grassTicks:1
  let ranges
  if(perCell){
   ranges=new T.InstancedBufferAttribute(ticks===1?new Float32Array(capacity):new Uint16Array(capacity),1)
   geometry.setAttribute('endRange',ranges)
   buffers.push(ranges)
  }
  for(const buffer of buffers)buffer.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  const previous=[]
  let offset,cursor,dirty
  const spans=[]
  return {
   begin(){offset=cursor=0;dirty=false;spans.length=0},
   add(src,count){
    const prev=previous[cursor],version=src.instanceMatrix.version
    if(!prev||prev.src!==src||prev.version!==version||prev.offset!==offset||prev.count!==count){
     previous[cursor]={src,version,offset,count}
     // A shorter tail needs no writes. Keep untouched spans out of GPU transfers.
     const skip=prev?.src===src&&prev.version===version&&prev.offset===offset?prev.count:0
     if(skip<count){
      const start=offset+skip,end=offset+count
      mesh.instanceMatrix.array.set(src.instanceMatrix.array.subarray(skip*16,count*16),start*16)
      mesh.instanceColor.array.set(src.instanceColor.array.subarray(skip*3,count*3),start*3)
      if(ranges)for(let n=skip;n<count;n++)ranges.array[offset+n]=(30-10*n/perCell)*ticks
      // Merge short gaps to avoid excessive bufferSubData calls.
      if(dirty&&start-spans.at(-1)<=64)spans[spans.length-1]=end
      else spans.push(start,end)
      dirty=true
     }
    }
    cursor++
    offset+=count
   },
   end(){
    previous.length=cursor
    mesh.count=offset
    mesh.visible=offset>0
    if(!dirty)return
    for(const buffer of buffers){
     buffer.clearUpdateRanges()
     for(let i=0;i<spans.length;i+=2)buffer.addUpdateRange(spans[i]*buffer.itemSize,(spans[i+1]-spans[i])*buffer.itemSize)
     buffer.needsUpdate=true
    }
   }
  }
 }
 // At most 9x9 horizon cells and 13x13 local cells intersect the draw radii.
 const farGrass=batch(blades,foliage,81*samples),farRock=batch(rubble,mineral,81*samples)
 const close=batch(grass,localGrass,169*320,320),middle=batch(straight,localStraight,169*320,320)
 const stoneBatch=batch(rock,localStone,169*108,108),fernBatch=batch(fern,localFern,169*16,16)
 const draws=[farGrass,farRock,close,middle,stoneBatch,fernBatch]
 const frustum=new T.Frustum(),vp=new T.Matrix4()
 let center,attached=[]
 function horizon(hero){
  const x=Math.floor(hero.x/span),z=Math.floor(hero.z/span),id=x+1024*z
  if(center===id)return
  center=id
  attached=[]
  for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){
   if(Math.hypot(Math.max(0,Math.abs(a)-1),Math.max(0,Math.abs(b)-1))*span>156)continue
   const pair=patches.get(id+a+1024*b)
   if(pair)attached.push(...pair)
  }
 }
 let previousX,previousZ,leadX=0,leadZ=0
 return (hero,camera)=>{
  const dx=hero.x-previousX,dz=hero.z-previousZ
  previousX=hero.x;previousZ=hero.z
  horizon(hero)
  embers(hero)
  focus.value.set(hero.x,hero.z)
  if(camera)frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(const draw of draws)draw.begin()
  for(const mesh of attached){
   if(camera&&!frustum.intersectsBox(mesh.boundingBox))continue
   const target=mesh.geometry===blades?farGrass:farRock
   // Horizon clutter uses deterministic sample order. Retain the close grass.
   target.add(mesh,camera?.userData?.softwareWorld?Math.ceil(mesh.count/4):mesh.count)
  }
  const x=Math.floor(hero.x/size),z=Math.floor(hero.z/size),key=x+1024*z
  const crossed=key!==last
  if(crossed){
   last=key
   const keep=new Set()
   pending=[]
   // Keep a full cell of lead time outside the 30-unit fade.
   for(let a=-7;a<=7;a++)for(let b=-7;b<=7;b++){
    const i=x+a,j=z+b,k=i+1024*j,d=a*a+b*b
    if(d>8.5**2||!inPilot((i+.5)*size,(j+.5)*size))continue
    keep.add(k)
    if(!active.has(k))pending.push({i,j,k})
   }
   for(const [k,{tile}] of active)if(!keep.has(k)){
    active.delete(k)
    pool.push(tile)
   }
  }
  // Reorder unfinished tiles on turns and acceleration, even inside a cell.
  // Keep visible roots first. Look up to two cells ahead at sprint speed.
  if(pending.length){
   const step=Math.hypot(dx,dz),scale=step>0&&step<size?Math.min(24,10/step):0
   const lx=scale?dx*scale:0,lz=scale?dz*scale:0
   if(crossed||(lx-leadX)**2+(lz-leadZ)**2>1){
    leadX=lx;leadZ=lz
    for(const cell of pending){
     const a=(cell.i+.5)*size-hero.x,b=(cell.j+.5)*size-hero.z
     const near=Math.max(0,Math.abs(a)-size/2)**2+Math.max(0,Math.abs(b)-size/2)**2
     // Rank by the first predicted crossing of the outer fade.
     const forward=a*lx+b*lz,speed2=lx*lx+lz*lz
     const disc=forward*forward-speed2*(a*a+b*b-33**2)
     const arrival=forward>0&&disc>=0?(forward-Math.sqrt(disc))/speed2:Infinity
     cell.priority=near<900?near:arrival<1.5?1000+arrival:2000+near
    }
    pending.sort((a,b)=>b.priority-a.priority)
   }
  }
  // Limit the number of new sources packed into this frame even on fast CPUs.
  const deadline=performance.now()+.9
  for(let built=0;pending.length&&built<3;built++){
   fill(pending.pop())
   if(performance.now()>=deadline)break
  }
  for(const {tile,x,z} of active.values()){
   const dx=Math.max(0,Math.abs(hero.x-x)-size/2),dz=Math.max(0,Math.abs(hero.z-z)-size/2)
   const fraction=Math.max(0,(30-Math.sqrt(dx*dx+dz*dz))/10)
   if(!fraction)continue
   for(const mesh of tile){
    if(!mesh.count||camera&&!frustum.intersectsBox(mesh.boundingBox))continue
    // Round up to stable blocks. The shader collapses the extra roots outside
    // their range, avoiding a repack of every later cell on every small step.
    const block=mesh.geometry===grass?16:4
    const count=Math.min(mesh.count,block*Math.ceil(mesh.instanceMatrix.count*fraction/block))
    const target=mesh.geometry===rock?stoneBatch:mesh.geometry===fern?fernBatch:
     camera&&mesh.boundingBox.distanceToPoint(camera.position)>12?middle:close
    target.add(mesh,count)
   }
  }
  for(const draw of draws)draw.end()
 }
}
