import {slateGrain,washFloor} from './wheelshaft-slate.js'
import * as T from 'three'
import {mineZones} from './mine-cards.js'
import {mineWorksites} from './mine-landmarks.js'
import {shaftOres} from './shaft-ores.js'
import {mineComponent,MINE_GATES} from './mines.js'

// The survey mesh clips the paint at every wall and rock island. Paint each floor
// once on first visibility. No dynamic lights, per-frame uploads or extra passes.
const palettes=[
  ['#785742','#473029','#ba8a59','#e9ad57','#6d743e'],
  ['#415e6a','#1e3241','#92b7b9','#8bdffa','#b27445'],
  ['#765d48','#382c29','#d0a26d','#ffb75b','#b8904c'],
  ['#414166','#211d3f','#867ea4','#d4a0ff','#c6ae99']
]
// Broad light only. The high-frequency chips, relief and props belong to
// the geometry pass. The baked spill remains clipped to its floor polygon.
function arrivals(index,pool,stroke){
  const colors=[
    ['#36351d','#6e8c32','#f7c759','#ffefaa'],
    ['#132834','#177386','#4ddbe9','#ffc477'],
    ['#222632','#213f49','#c58325','#fff3a0'],
    ['#17102a','#432d86','#9861de','#80dbff']
  ][index]
  const [shade,tint,light,spark]=colors
  for(const gate of MINE_GATES){
    if(!gate.id.startsWith('mine-out')||mineComponent(gate.x,gate.z)!==index)continue
    const {x,z}=gate
    pool(x,z,17,shade,.66)
    for(const side of [-1,1]){
      const u=x+side*4.08
      for(const dir of [-1,1]){
        if(gate.id==='mine-out-D'&&dir<0)continue
        const v=z+dir*6.4
        pool(u+side*1.18,v,5.8,tint,.74)
        pool(u+side*2.8,v+dir*5,5.7,tint,.45)
        if(index===0){
          for(let j=0;j<4;j++){
            stroke([[x+side*4.8,z+dir],[x+side*(4.2+.55*j),v],[u+side*2.74,v+dir*6]],'#534828',.71,.47)
          }
          pool(x-1.2,v,6,'#fab54c',.36)
        }
        if(index===2){
          stroke([[x+side*3.42,z+dir*4],[x+side*3.42,z+dir*13.6]],'#211e22',2.35,.73)
          pool(u+side*1.45,v+dir*1.76,3.51,light,.46)
        }
        if(index===3){
          pool(u,v+dir*2.3,6.6,'#6d479b',.47)
          pool(u,v+dir*1.8,3.08,light,.46)
        }
      }
      pool(u,z,5.2,light,.65)
      pool(u,z+.35,2.8,spark,.73)
      pool(u,z+.35,1.1,shade,.74)
    }
  }
}

function paint(index,rings,bounds,lamps){
  const {x,z,w,h}=bounds
  const canvas=document.createElement('canvas')
  const scale=(index===0||index===1?2048:1024)/Math.max(w,h)
  canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale)
  const ctx=canvas.getContext('2d',{alpha:false})
  ctx.scale(canvas.width/w,canvas.height/h);ctx.translate(-x,-z)
  const [base,deep,edge,light,vein]=palettes[index]
  let state=987421+index
  const roll=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  ctx.fillStyle=base;ctx.fillRect(x,z,w,h)
  function path(pts){
    ctx.beginPath();ctx.moveTo(...pts[0])
    for(let j=1;j<pts.length;j++)ctx.lineTo(...pts[j])
  }
  function stroke(pts,tint,width,opacity){
    path(pts);ctx.lineWidth=width;ctx.strokeStyle=tint;ctx.globalAlpha=opacity;ctx.stroke()
  }
  function pool(u,v,size,tint,opacity){
    const g=ctx.createRadialGradient(u,v,0,u,v,size)
    g.addColorStop(0,tint);g.addColorStop(1,tint+'00')
    ctx.globalAlpha=opacity;ctx.fillStyle=g;ctx.fillRect(u-size,v-size,size*2,size*2)
  }
  if(index===1)washFloor({ctx,x,z,w,h,roll,pool,stroke,groups:mineZones[index].groups})
  else{
  // Fractured bedding follows a different dip in each shaft.
  const angle=[.54,-.32,.12,.94][index],a=Math.cos(angle),b=Math.sin(angle)
  for(let u=x-7;u<x+w+7;u+=5)for(let v=z-7;v<z+h+7;v+=4.1){
    const p=u+roll()*4,q=v+roll()*3,len=1.8+roll()*5,depth=.6+roll()*2
    const at=(i,j)=>[p+i*len*a-j*depth*b,q+i*len*b+j*depth*a]
    const slab=[at(-1,0),at(-.47,-.6),at(.29,-.8),at(1,-.08),at(.49,.73),at(-.57,.5)]
    path(slab);ctx.fillStyle=roll()<.52?deep:edge;ctx.globalAlpha=.08+roll()*.22;ctx.fill()
    if(roll()<.3){
      stroke(slab.slice(0,4),deep,.22,.58)
      stroke(slab.slice(1,3),edge,.1,.75)
    }
  }
  for(const ring of rings){
    const border=[...ring,ring[0]]
    for(const size of [6,3,1.2])stroke(border,deep,size,.32)
  }
  for(const group of mineZones[index].groups){
    const [u,v]=group.pts[0]
    pool(u,v,8+5*roll(),light,.22)
    for(const [px,pz] of group.pts)pool(px,pz,2.6,edge,.21)
    for(let j=0;j<3;j++){
      const turn=roll()*6.28,cs=Math.cos(turn),sn=Math.sin(turn)
      const at=(d,s)=>[u+cs*d-sn*s,v+sn*d+cs*s]
      const run=[at(2,.23),at(3.4,-.34),at(5,.19),at(6.2,-.42),at(9,.31),at(11,-.23)]
      stroke(run,deep,.42,.61);stroke(run.slice(1,-1),vein,.21,.93)
      stroke([run[2],at(6,1.3),at(7,1.24)],deep,.18,.77)

    }
  }
  }
  if(!lamps.length)for(const ring of rings){
    let run=0
    for(let k=0;k<ring.length;k++){
      const [px,pz]=ring[k],[nx,nz]=ring[(k+1)%ring.length]
      run+=Math.hypot(nx-px,nz-pz)
      if(run<17)continue
      run=0
      pool(px,pz,5.4,light,.53)
      pool(px,pz,2.4,'#fff3ba',.49)
    }
  }
  for(const [[u,v]] of mineZones[index].features)pool(u,v,7,light,.26)
  // Bake dust, ballast and hairline cracks into the existing zone map.
  for(let k=0;k<Math.floor(w*h*.47);k++){
    const px=x+w*roll(),pz=z+h*roll(),d=.047+roll()**4*.24
    ctx.globalAlpha=.25+.37*roll()
    ctx.fillStyle=roll()<.53?deep:edge
    ctx.fillRect(px,pz,d*1.38,d)
    if(k%44===0){
      const crack=[[px,pz]]
      for(let n=1;n<=5;n++)crack.push([px+n*.33+roll()*.24,pz+n*.23+roll()*.36])
      stroke(crack,deep,.105,.49)
    }
  }
  for(const border of rings){
    for(let k=0;k<border.length;k+=3){
      const [px,pz]=border[k]
      pool(px,pz,2.1,deep,.42)
    }
  }
  if(index===0){
    // Scalloped gravel fans leave broad strips of lighter, worn sandstone.
    function scree(u,v,r,angle){
      const a=Math.cos(angle),b=Math.sin(angle)
      const at=(i,j)=>[u+r*(i*a-j*b*.46),v+r*(i*b+j*a*.46)]
      const edge=[]
      for(let k=0;k<12;k++){
        const t=k*Math.PI/6,len=.58+roll()*.58
        edge.push(at(Math.sin(t)*len,Math.cos(t)*len))
      }
      path(edge);ctx.fillStyle='#502f29';ctx.globalAlpha=.34;ctx.fill()
      for(let k=0;k<29;k++){
        const [px,pz]=at(roll()*2-1,roll()*2-1),d=.09+roll()**2*.31
        ctx.globalAlpha=.67;ctx.fillStyle='#402427';ctx.fillRect(px,pz,d*1.32,d)
        ctx.fillStyle=roll()<.4?'#dfaa73':'#936243';ctx.fillRect(px,pz-.07,d,d*.59)
      }
    }
    for(let u=x;u<x+w;u+=7)for(let v=z;v<z+h;v+=6){
      if(roll()<.45)continue
      scree(u+roll()*7,v+roll()*6,1.1+roll()*2.7,.55+roll()*1.1)
    }
    // Follow the Stag tram's 24 ties. Broken shoulders soften the dark roadbed.
    const track=(t,d)=>[1187.3+Math.sin(t*.21)*1.3+d,-312+t]
    const run=Array.from({length:25},(_,k)=>track(k*.68,0))
    stroke(run,'#562d21',2.86,.43)
    stroke(run,'#342328',1.96,.71)
    for(let k=0;k<24;k++){
      const t=k*.68
      stroke([track(t,-1),track(t,1)],'#28181e',.22,.7)
      scree(...track(t,(k%2?1:-1)*(.67+roll()*.42)),.62+roll()*.51,1.42)
    }
    for(const [u,v] of [[1187,-314.6],[1192,-311.6],[1195,-308.8]]){
      pool(u,v,2.3,'#371821',.94)
      stroke([[u,v],[u-.46,v+3.1]],'#492124',.51,.53)
    }
  }
  if(index){
    // Ore handling leaves different wear at each deposit. Paint only, no extra floor meshes.
    for(const [,u,v] of shaftOres){
      if(mineComponent(u,v)!==index)continue
      const angle=u*.83+v*.51,cs=Math.cos(angle),sn=Math.sin(angle)
      const at=(i,j)=>[u+i*cs-j*sn,v+i*sn+j*cs]
      pool(u,v,4.6,deep,.74)
      for(let k=0;k<19;k++){
        const t=roll()*6.28,r=1.3+roll()*2.4
        const [p,q]=at(Math.cos(t)*r,Math.sin(t)*r)
        stroke([[p,q],[p+.22+roll()*.41,q+.11]],k%3?deep:edge,.16+roll()*.21,.82)
      }
      if(index===1){
        // Wet barrow ruts and the iron teeth of the drain grating.
        for(const side of [-.64,.64])stroke([at(1.6,side),at(4.8,side),at(7.5,side-.65)],'#273338',.33,.88)
        for(let j=0;j<7;j++)stroke([at(2+j*.35,-.45),at(2+j*.35,.45)],'#80aabb',.18,.77)
      }else if(index===2){
        // Worn edges of the weighing slab and four short brass tally marks.
        const corners=[at(-2,-2),at(-2,2),at(2,2),at(2,-2),at(-2,-2)]
        stroke(corners,'#422b27',.51,.76);stroke(corners,'#eab361',.16,.84)
        for(let j=0;j<4;j++)stroke([at(-.87+j*.53,2.3),at(-.87+j*.53,2.92)],'#ffd381',.26,.78)
      }else{
        // Fragmented survey arcs with a single long reference bearing.
        for(let j=0;j<3;j++){
          const arc=Array.from({length:12},(_,k)=>at(2.73*Math.cos(j*2.1+k*.14),2.73*Math.sin(j*2.1+k*.14)))
          stroke(arc,'#302039',.62,.78);stroke(arc,'#c298c9',.2,.83)
        }
        stroke([at(2.4,0),at(4,0)],'#e5bf95',.26,.9)
      }
    }
    for(const [u,v,dx,dz] of mineWorksites[index]){
      const at=(i,j)=>[u+dz*i+dx*j,v-dx*i+dz*j]
      for(const side of [-1,1]){
        // A drainage channel, bullion sled runners or the path of the rotating sight.
        const line=Array.from({length:23},(_,k)=>at(side*(index===3?4.9*Math.sin(.14*k):2.4+.35*Math.cos(.22*k)),2+k*.62))
        stroke(line,deep,index===1?1.25:.72,.8)
        stroke(line,index===1?'#6cbdcc':index===2?'#d09b58':'#bc83cf',.29,.74)
        for(let k=3;k<19;k+=3)stroke([line[k],at(side*(index===3?5.45*Math.sin(.14*k):3.35),2+k*.62)],edge,.24,.75)
      }
    }
  }
  // The fighting floors need structure at character scale. These irregular
  // seams sit beneath the warnings and never masquerade as raised cover.
  if(index>1)for(const group of mineZones[index].groups){
    if(group.kind!=='Silver'&&group.kind!=='Gold')continue
    const [u,v]=group.pts[0],turn=[0,-.32,.52,1.1][index]
    const cos=Math.cos(turn),sin=Math.sin(turn)
    const point=(i,j)=>[u+i*cos-j*sin,v+i*sin+j*cos]
    for(let row=-5;row<=5;row++){
      let a=-15+roll()*2,b=row*2.25
      const line=[]
      while(a<15){
        const len=1.3+roll()*2.9,n=b+.55*Math.sin(.59*a+row)+roll()*.31
        const edgeA=point(a,n),edgeB=point(a+len*.65,n+.23),edgeC=point(a+len,n-.15)
        line.push(edgeA,edgeB,edgeC)
        if(roll()<.8){
          const face=[edgeA,edgeB,edgeC,point(a+len*.85,n+.58),point(a+.25,n+.8)]
          path(face);ctx.globalAlpha=.13+roll()*.21;ctx.fillStyle=roll()<.53?deep:edge;ctx.fill()
          stroke([edgeA,edgeB,edgeC],deep,.145,.68)
          stroke([point(a,n+.13),point(a+len*.65,n+.36)],edge,.085,.65)
        }
        if(roll()<.32){
          const fork=[edgeB,point(a+len*.43,n+1.1),point(a+len*.67,n+1.63)]
          stroke(fork,deep,.28,.7);stroke(fork,index===3?light:vein,.11,.83)
        }
        a+=len+.16
      }
      if(row%3===0)stroke(line,deep,.12,.46)
    }
  }
  // Pool shade at the actual footings and workfaces. Deposits retain the same
  // contact shadow after mining because the rock stays solid when depleted.
  const [occlusion,drift,wet]=[
    ['#291f1c','#74823c','#2a4a38'],['#11212c','#3a7880','#184656'],
    ['#30201e','#bb7438','#51453d'],['#120e27','#695594','#293562']
  ][index]
  for(const border of rings){
    stroke([...border,border[0]],occlusion,1.05,.61)
    for(let k=0;k<border.length;k+=5){
      const [u,v]=border[k]
      pool(u,v,3.6+2.1*Math.cos(u*.54),drift,.54)
      pool(u,v,1.7,occlusion,.76)
    }
  }
  const zone=mineZones[index]
  for(const [,u,v] of shaftOres)if(mineComponent(u,v)===index){
    pool(u+.46,v-.21,2.46,occlusion,.87)
    pool(u,v,1.48,occlusion,.92)
  }
  for(const group of zone.groups){
    if(!group.rail)continue
    for(const [u,v] of [...group.rail,group.screen])pool(u+.17,v-.15,1.07,occlusion,.82)
  }
  for(const [[u,v]] of zone.features.slice(0,2)){
    pool(u,v,5.2,wet,.89)
    for(let k=0;k<10;k++)pool(u+2.49*Math.cos(k*.83),v+1.6*Math.sin(k*.83),1.31,drift,.45)
  }
  const [[cx,cz]]=zone.features[2]
  pool(cx,cz,6.4,wet,.58)
  for(const side of [-1,1]){
    pool(cx+side*1.65,cz,1.61,occlusion,.94)
    stroke([[cx+side*1.59,cz],[cx+side*1.65+1.6,cz-1.45]],occlusion,.52,.35)
  }
  // Scale and direction vary with the gallery. These marks stay baked into
  // the map so the nearby work surface can stay clear of extra draw calls.
  if(index!==1)for(let k=0;k<Math.floor(w*h/52);k++){
    const u=x+roll()*w,v=z+roll()*h,r=1+roll()*3.1
    const angle=index===2?0:roll()*2.4
    const a=Math.cos(angle),b=Math.sin(angle)
    const pt=(i,j)=>[u+r*(i*a-j*b),v+r*(i*b+j*a)]
    const run=[pt(-1,.08),pt(-.35,.23),pt(.18,.13),pt(.8,-.09),pt(1,-.29)]
    path([...run,pt(.53,-.29),pt(-.32,-.21)])
    ctx.fillStyle=roll()<.6?drift:occlusion;ctx.globalAlpha=.15+roll()*.24;ctx.fill()
    stroke(run,occlusion,.17,.43)
    stroke([pt(-.32,.28),pt(.2,.19),pt(.71,.014)],edge,.13,.51)
    if(index===0){
      for(let j=0;j<7;j++){
        const p=pt(roll()*1.5-.75,roll()*.42-.2)
        stroke([p,[p[0]+.24,p[1]-.15]],j%3?'#a5a044':'#e2a046',.164,.77)
      }
    }
  }
  // The discovery lights have warm pools at work height and a cooler falloff.
  pool(cx,cz,3.7,index===3?'#8c96ed':'#ffb956',.51)
  // Paint after contact shadows. The surveyed floor clips the glow at rock edges.
  const [halo,spill,core]=[
    ['#eb7926','#ffc458','#fff2ad'],['#845336','#ed9538','#ffe2a1'],
    ['#bf501c','#ff992d','#ffe595'],['#603698','#aa77ee','#e2ccff']
  ][index]
  for(const [u,,v] of lamps){
    pool(u,v,6.72,halo,.63)
    pool(u,v,3.86,spill,.79)
    pool(u,v,1.45,core,.76)
  }
  arrivals(index,pool,stroke)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=4
  return map
}
// One repeatable close-range detail layer shared by the four surveyed floors.
let grain
function groundGrain(){
  if(grain)return grain
  let seed=871
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const el=document.createElement('canvas')
  el.width=el.height=512
  const c=el.getContext('2d')
  c.fillStyle='#c8c8c8';c.fillRect(0,0,512,512)
  for(let k=0;k<8500;k++){
    const x=rand()*512,y=rand()*512,w=.45+Math.pow(rand(),7)*4
    c.fillStyle=rand()<.54?'#65564f70':'#fff6e35e'
    c.fillRect(x,y,w,w*.64)
  }
  for(let k=0;k<90;k++){
    let x=rand()*512,y=rand()*512
    c.beginPath();c.moveTo(x,y)
    for(let n=0;n<4;n++)c.lineTo(x+=rand()*7,y+=rand()*11-5)
    c.strokeStyle='#41373982';c.lineWidth=rand()*1.5;c.stroke()
  }
  // Wrap the flakes and seams over both edges of the grain map.
  for(let k=0;k<210;k++){
    const x=rand()*512,y=rand()*512,l=2+rand()**3*34,a=rand()*5.4
    for(const dx of [-512,0,512])for(const dy of [-512,0,512]){
      const u=x+dx,v=y+dy
      if(u< -42||v< -42||u>554||v>554)continue
      c.save();c.translate(u,v);c.rotate(a)
      c.beginPath();c.moveTo(-l,.06*l);c.lineTo(-.42*l,-.31*l)
      c.lineTo(.6*l,-.2*l);c.lineTo(l,.02*l);c.lineTo(.35*l,.19*l);c.closePath()
      c.fillStyle=k%3?'#463f422f':'#fff2ce3b';c.fill()
      c.beginPath();c.moveTo(-l,.06*l);c.lineTo(-.42*l,-.31*l);c.lineTo(.6*l,-.2*l)
      c.strokeStyle='#61595775';c.lineWidth=1.14;c.stroke()
      c.translate(0,1.2);c.strokeStyle='#fff6d876';c.lineWidth=.89;c.stroke()
      c.restore()
    }
  }
  grain=new T.CanvasTexture(el)
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  grain.anisotropy=4
  return grain
}
export function mineStrata(scene,{rings,faces},index,lamps=[]){
  const pts=rings.flat(),xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1])
  const x=Math.min(...xs),z=Math.min(...zs),w=Math.max(...xs)-x,h=Math.max(...zs)-z
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pts.flatMap(([u,v])=>[u,0,v]),3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(pts.flatMap(([u,v])=>[(u-x)/w,(v-z)/h]),2))
  geo.setIndex(faces.flatMap(([i,j,k])=>[i,k,j]))
  geo.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,flatShading:true})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.ballast={value:index===1?slateGrain():groundGrain()}
    shader.vertexShader='varying vec2 mineXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n mineXZ=position.xz;')
    shader.fragmentShader='varying vec2 mineXZ; uniform sampler2D ballast;\n'+shader.fragmentShader.replace('#include <map_fragment>',
      index===1 ? '#include <map_fragment>\n vec2 st=mineXZ/16.; vec3 coarse=texture2D(ballast,st).rgb; vec3 fine=texture2D(ballast,mat2(.77,.64,-.64,.77)*st*1.83).rgb; diffuseColor.rgb*=clamp((coarse*.76+fine*.24-vec3(.76))*2.4+vec3(1.),.31,1.57);' :
      '#include <map_fragment>\n diffuseColor.rgb*=texture2D(ballast,mineXZ/12.).rgb*1.28;')
  }
  // Material programs must stay separate, even on renderers sharing cached shaders.
  mat.customProgramCacheKey=()=>index===1?'wheelshaft-slate-1':'mine-grain-1'
  const mesh=new T.Mesh(geo,mat)
  mesh.name=mineZones[index].name+' strata'
  mesh.receiveShadow=true
  mesh.onBeforeRender=()=>{
    mat.map=paint(index,rings,{x,z,w,h},lamps);mat.needsUpdate=true
    mesh.onBeforeRender=()=>{}
  }
  scene.add(mesh)
}
