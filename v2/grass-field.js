import * as T from 'three'
import {walkable,region,LANDMARKS,WILD_HALF} from './navigation.js'
import {northRoad,riverX,riverScale,PONDS} from './geography.js'
import {castle} from './castle-site.js'
import {planters} from './town-sites.js'
import {pilotGround,pilotTravel,pilotWet,laneAt} from './pilot-ground.js'

const colors={
  town:[0x579535,0xb2cf52],scrub:[0x83982d,0xd6cd55],
  pine:[0x397342,0x93b947],moor:[0x675378,0xd496b8],
  clay:[0xae6734,0xebba57],frost:[0x719eae,0xd1ece7]
}

function openGround(x,z,y){
  return z<-.45 && y!==null && Math.abs(pilotTravel(x,z)-y)<.01 && !laneAt(x,z,.45) && !pilotWet(x,z,.45) && Math.abs(x)<=WILD_HALF && Math.abs(x-northRoad(z))>2.55 &&
    Math.abs(x-riverX(z))>1.1*riverScale(z)+.65 &&
    (Math.abs(x-castle.x)>51||Math.abs(z-castle.z)>51) &&
    !LANDMARKS.some(([u,v])=>Math.abs(x-u)<5 && Math.abs(z-v)<6) &&
    !PONDS.some(([u,v,w,d])=>((x-u)/(w+.65))**2+((z-v)/(d+.65))**2<1) &&
    walkable(x,z)
}

// Three arched ribbons and four fine blades share one anchored clump.
function blades(){
  const vertices=[],shades=[]
  for(let i=0;i<7;i++){
    const a=i*2.4,x=Math.cos(a),z=Math.sin(a),r=.04+i*.033,h=.48+(i*5%7)*.085
    function point(radius,y,w,light){
      vertices.push(x*radius-z*w,y,z*radius+x*w)
      shades.push(light*(.82+.32*y),light,light*(1.13-.39*y))
    }
    const reach=.09+i*.012
    if(i<3){
      // A tight heel opens into a bent, gold-edged flag.
      const heel=()=>point(r,0,-.053,.23)
      const knee=()=>point(r+.022,h*.58,.037,.84)
      const fold=()=>point(r+.022,h*.58,-.037,.64)
      heel();point(r,0,.053,.32);knee()
      heel();knee();fold()
      fold();knee();point(r+reach*1.7,h,0,1.36)
    }else{
      point(r,0,-.033,.26)
      point(r,0,.033,.38)
      point(r+reach,h,0,1.17)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  geometry.computeVertexNormals()
  return geometry
}

export function grassField(scene){
  const wind={value:0},focus={value:new T.Vector2()},range={value:18}
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{wind,focus,grassRange:range})
    shader.vertexShader='uniform float wind, grassRange; uniform vec2 focus;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      vec2 root=instanceMatrix[3].xz;
      float fade=1.0-smoothstep(grassRange-5.0,grassRange,distance(root,focus));
      float gust=sin(dot(root,vec2(.58,.32))+wind*1.7)
                +.35*sin(dot(root,vec2(-1.2,.84))+wind*2.6);
      vec3 transformed=position;
      transformed.y*=fade;
      transformed.xz+=vec2(.064,.025)*gust*position.y*position.y*fade;
    `)
  }
  const mesh=new T.InstancedMesh(blades(),material,2048)
  mesh.name='Windblown grasses'
  mesh.frustumCulled=false
  mesh.count=0
  scene.add(mesh)
  const pose=new T.Object3D(),color=new T.Color(),tip=new T.Color()
  let seed,lastX,lastZ,lastRange,previous=new Map(),cursor=0
  const jobs=[]
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  function add(x,y,z,zone,height){
    if(mesh.count>=mesh.instanceMatrix.count)return
    const [base,light]=colors[zone]
    pose.position.set(x,y,z)
    pose.rotation.y=random()*6.283
    pose.scale.set(.6+random()*.5,height*(.62+random()*.65),.7+random()*.4)
    pose.updateMatrix()
    mesh.setMatrixAt(mesh.count,pose.matrix)
    mesh.setColorAt(mesh.count++,color.setHex(base).lerp(tip.setHex(light),
      zone==='town'?random():.35*random()+.33+.19*Math.sin(x*.57+z*.31)+.12*Math.cos(z*.86-x*.23)))
  }
  return (time,hero,quality)=>{
    wind.value=time
    focus.value.set(hero.x,hero.z)
    const cx=Math.round(hero.x/4)*4,cz=Math.round(hero.z/4)*4
    range.value=quality==='low'?11:18
    const changed=cx!==lastX||cz!==lastZ||range.value!==lastRange
    if(!changed&&cursor>=jobs.length)return
    const radius=range.value+3
    if(changed){
      lastX=cx;lastZ=cz;lastRange=range.value
      mesh.count=0
      cursor=jobs.length=0
      for(const [u,v] of planters){
        if(Math.hypot(cx-u,cz-v)>radius+2)continue
        seed=u*389+v
        for(let i=0;i<34;i++){
          const dx=random()*3.5-1.75,dz=random()*2.6-1.3
          if(dx*dx+dz*dz>.18)add(u+dx,.61,v+dz,'town',.4)
        }
      }
      // Keep the overlap, including empty cells. Queue only the new edge.
      const next=new Map()
      for(let j=cz-radius;j<=Math.min(-1,cz+radius);j++){
        for(let i=cx-radius;i<=cx+radius;i++){
          const key=j*4096+i,point=previous.get(key)
          if(point===undefined){jobs.push(key);continue}
          next.set(key,point)
          if(!point||(point.x-cx)**2+(point.z-cz)**2>radius*radius)continue
          seed=point.seed
          add(point.x,point.y,point.z,point.zone,point.height)
        }
      }
      previous=next
    }
    // A cell can involve many terrain and collision queries. Bound the slice
    // even on diagonal crossings and discard obsolete work after teleports.
    const start=mesh.count,deadline=performance.now()+.55
    while(cursor<jobs.length){
      const key=jobs[cursor++],j=Math.round(key/4096),i=key-j*4096
      seed=Math.imul(i,73856093)^Math.imul(j,19349663)
      const x=i+random(),z=j+random()
      const zone=region(x,z),dry=zone==='clay'||zone==='frost'
      const patch=.16*Math.sin(x*.91+z*.42)+.13*Math.cos(z*1.16-x*.35)
      const ground=Object.hasOwn(colors,zone)&&random()<=(dry?.26:.78)+patch?pilotGround(x,z):null
      const point=openGround(x,z,ground)?
        {x,z,y:ground-.05,zone,height:(dry?.29:.42)+patch*.35,seed}:null
      previous.set(key,point)
      if(point&&(x-cx)**2+(z-cz)**2<=radius*radius)add(x,point.y,z,zone,point.height)
      if((cursor&7)===0&&performance.now()>=deadline)break
    }
    if(!changed&&start===mesh.count)return
    mesh.visible=mesh.count>0
    mesh.instanceMatrix.needsUpdate=true
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
}
