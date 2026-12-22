import {outsidePilot} from './pilot-art.js'
import * as T from 'three'
import {passes,elevation,highPasses} from './passes.js'
import {region} from './navigation.js'

// The centre strip follows the same piecewise linear slope used for footsteps.
export function addPasses(scene){
  const material=new T.MeshLambertMaterial({flatShading:true,vertexColors:true,side:T.DoubleSide})
  const climbs=[],rgb=new T.Color()
  for(const {x,z,h,name} of passes){
    const p=[],c=[],biome=region(x,z),ice=biome==='frost',red=biome==='clay'
    const rock=ice?[0x495872,0x636e85,0x8596a9]:red?[0x934929,0x9f5839,0xc47d51]:[0x534848,0x756253,0x8a7766]
    const turf=ice?[0xe2f2fc,0xc7dcea]:red?[0xdd9654,0xe0a962]:[0x667c36,0x849441]
    const dirt=ice?[0xa9b9bc,0x9eafb6,0x8a9fa9]:[0xb88a5a,0xc99967,0xc09064]
    let seed=(x+900)*37-z
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    const pick=colors=>colors[Math.floor(rand()*colors.length)]
    function tri(a,b,d,tint){
      outsidePilot(a,b,d,(u,v,w)=>emit(u,v,w,tint))
    }
    function emit(a,b,d,tint){
      p.push(...a,...b,...d);rgb.setHex(tint)
      for(let i=0;i<3;i++)c.push(rgb.r,rgb.g,rgb.b)
    }
    const local=(u,v,bias=0)=>[x+u,elevation(x+u,z+v)+bias,z+v]
    function quad(a,b,d,e,tints){tri(a,b,d,pick(tints));tri(a,d,e,pick(tints))}
    let last
    for(let v=-18;v<=18;v++){
      const w=1.5+.24*Math.cos(v*.58)
      const row=[-12,-8,-4,-w,0,w,4,8,12].map(u=>local(u,v,.028))
      if(last)for(let i=0;i<8;i++)quad(last[i],last[i+1],row[i+1],row[i],i===3||i===4?dirt:i===2||i===5?turf:rock)
      last=row
      if(v%2===0&&Math.abs(v)>3){
        const a=rand()*.32-1.26
        for(let j=0;j<4;j++){
          const u=a+j*.62
          quad(local(u,v,.06),local(u+.57,v,.06),local(u+.57,v+.25,.06),local(u,v+.25,.06),rock)
        }
      }
    }
    for(const side of [-1,1]){
      for(let k=-3;k<=3;k++){
        const u=side*(6.9+rand()),v=k*3.6,top=(h+5+rand()*5)*(1-Math.abs(k)*.175)
        let prev
        for(const [y,r] of [[-.15,1],[.54,.84],[.83,.43],[1,.1]]){
          const row=[]
          for(let i=0;i<7;i++){
            const a=i*Math.PI*2/7
            row.push([x+u+side*y+Math.sin(a)*3.38*r,y*top,z+v+Math.cos(a)*3.15*r])
          }
          if(prev)for(let i=0;i<7;i++){
            const j=(i+1)%7
            quad(prev[i],prev[j],row[j],row[i],y===1?turf:rock)
            if(y===1)tri(row[i],row[j],[x+u+side,top+.22,z+v],pick(turf))
          }
          prev=row
        }
      }
      // Twin gate stones mark the crest.
      for(let i=0;i<4;i++){
        const u=side*3.7,v=0,a=i*Math.PI/2,b=a+Math.PI/2
        const pillar=(t,y,r)=>[x+u+Math.cos(t)*r,h+y,z+v+Math.sin(t)*r]
        quad(pillar(a,0,.53),pillar(b,0,.53),pillar(b,2.6,.33),pillar(a,2.6,.33),rock)
        tri(pillar(a,2.6,.33),pillar(b,2.6,.33),[x+u,h+3.4,z],ice?0x8ff5ff:0xffba44)
      }
    }
    if(!p.length)continue
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
    geo.computeVertexNormals();geo.computeBoundingSphere()
    const mesh=new T.Mesh(geo,material)
    mesh.name=name;mesh.castShadow=mesh.receiveShadow=true
    scene.add(mesh);climbs.push(mesh)
  }
  addHighPasses(scene,material,climbs)
  // The survey mesh owns Skyhold, including its approach and summit.
  // The glider rig and its destination marker are registered separately in view.js.
  return climbs
}

// Four independent strips per range keep distant slopes out of the frustum.
function addHighPasses(scene,material,climbs){
  const color=new T.Color()
  for(const {x,z,h,name,d:depth,columns,rows} of highPasses){
    const biome=region(x,z),clay=biome==='clay',ice=biome==='frost',moor=biome==='moor'
    const rock=clay?[0x9b5037,0xba6545,0xce8152]:moor?[0x514467,0x605472,0x756687]:
      ice?[0x465979,0x617792,0x758ca1]:[0x564e4d,0x716761,0x84766b]
    const heath=clay?[0xd18b50,0xc67a43]:moor?[0x786284,0x866691]:ice?[0xa4c6df,0xc4ddee]:[0x728341,0x819445]
    const snow=[0xbad1e5,0xe1f2ff,0xf6fbff],trail=ice?[0x94a8b9,0x829cb1]:[0xc59864,0xcba16a]
    const point=(i,j)=>[x+columns[i],rows[j][i]+.025,z+j*2-depth]
    for(let start=0;start<depth;start+=28){
      const p=[],c=[]
      function face(a,b,d,tint){
        outsidePilot(a,b,d,(u,v,w)=>emit(u,v,w,tint))
      }
      function emit(a,b,d,tint){
        p.push(...a,...b,...d);color.setHex(tint)
        for(let k=0;k<3;k++)c.push(color.r,color.g,color.b)
      }
      for(let j=start;j<Math.min(depth,start+28);j++){
        const v=j*2-depth
        for(let i=0;i<columns.length-1;i++){
          const a=point(i,j),b=point(i+1,j),d=point(i+1,j+1),e=point(i,j+1)
          const y=(a[1]+b[1]+d[1]+e[1])/4
          if(y<.026)continue
          const u=Math.abs((columns[i]+columns[i+1])/2)
          const bar=h*(ice?.44:clay?1.48:1.17)+4*Math.sin(i*3+j*.9)
          const palette=u<2.6?trail:y>bar?snow:u<5||y<6?heath:rock
          const pick=k=>palette[Math.floor(Math.abs(Math.sin(i*33+j*11+k))*palette.length*.999)]
          face(a,d,b,pick(0));face(a,e,d,pick(1))
        }
        // Recessed stone risers follow the exact plane of the central trail.
        if(j%2===0){
          const step=(u,t)=>[x+u,rows[j][7]*(1-t)+rows[j+1][7]*t+.065,z+v+t*2]
          for(let k=-2;k<2;k++){
            const a=k*1.08+.16*Math.sin(j),b=a+1.01
            face(step(a,0),step(b,.16),step(b,0),rock[1])
            face(step(a,0),step(a,.16),step(b,.16),rock[1])
          }
        }
      }
      if(!p.length)continue
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
      geo.computeVertexNormals();geo.computeBoundingSphere()
      const mesh=new T.Mesh(geo,material)
      mesh.name=name;mesh.castShadow=mesh.receiveShadow=true
      scene.add(mesh);climbs.push(mesh)
    }
  }
}
