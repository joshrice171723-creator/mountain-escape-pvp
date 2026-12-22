import * as T from 'three'
import {elevation} from './passes.js'
import {miningNodes,miningForges} from './mining.js'

// Bake flat facets once per resource type. Each site uses a single draw call.
// Underground crowns are cut inside the original octahedron. The surrounding
// stone, the four narrow seams and the spent rock retain their surveyed bounds.
function mineralCut(ore,i){
  // Number of sides, height, top radius and thickness across the narrow axis.
  const [sides,height,cap,depth]={
    ironOre:[4,.51,.42,.94],
    coal:[5,.22,.72,.88],
    mithrilOre:[6,i%3?.72:.88,.11,.64],
    adamantOre:[4,.62,.36,1],
    runiteOre:[5,.82,.16,.88],
    obsidianShard:[3,i%2?.56:1,0,.48],
    wyrmOre:[4,i%3?.46:1,0,.87]
  }[ore]
  const vertices=[]
  const point=(k,r,y)=>{
    const a=k*Math.PI*2/sides
    const u=Math.cos(a),v=Math.sin(a),t=r/(Math.abs(u)+Math.abs(v))
    return [u*t,y,v*t*depth]
  }
  for(let j=0;j<sides;j++){
    const a=point(j,1,0),b=point(j+1,1,0)
    const c=point(j,cap,height),d=point(j+1,cap,height)
    vertices.push(...a,...b,0,-1,0,...b,...a,...c)
    if(cap)vertices.push(...b,...c,...d,...d,...c,0,height,0)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  return geometry
}

function buildModel(ore,material,shaft=false,cut=0){
  const positions=[],colors=[],matrix=new T.Matrix4(),v=new T.Vector3(),tone=new T.Color()
  function shape(geo,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    matrix.makeRotationFromEuler(new T.Euler(rx,ry,rz))
    matrix.scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
    const src=geo.attributes.position
    tone.set(c)
    for(let i=0;i<(geo.index?.count??src.count);i++){
      v.fromBufferAttribute(src,geo.index?geo.index.getX(i):i).applyMatrix4(matrix)
      positions.push(v.x,v.y,v.z);colors.push(tone.r,tone.g,tone.b)
    }
    geo.dispose()
  }
  const box=(...args)=>shape(new T.BoxGeometry(),...args)
  const lump=(...args)=>shape(new T.DodecahedronGeometry(1,0),...args)
  if(ore){
    const veins={
      ironOre:[0x803c2c,0xc56335,0xffb25d],
      coal:[0x161628,0x28283f,0x60678b],
      mithrilOre:[0x2553ad,0x19a4d7,0x84efff],
      adamantOre:[0x245648,0x6cb648,0xd9ef80],
      obsidianShard:[0x160f25,0x5f375e,0xfe6995],
      wyrmOre:[0x791916,0xfa3d19,0xffea87],
      runiteOre:[0x431d7b,0x934ae1,0xefd3ff]
    }[ore]
    lump(0x585364,0,.39,0,1.03,.84,.81,.17,.19,.1)
    lump(0x847979,-.52,.21,.28,.66,.56,.68,.1,.71,.3)
    lump(0x726a73,.58,.17,-.3,.63,.6,.64,.24,.21,.53)
    if(cut&&veins){
      // Expose real seams through the shoulder of the stone. All crystals leave with the active mesh.
      const coal=ore==='coal'
      for(let k=0;k<3;k++){
        const a=cut*.97+k*2.095
        lump(coal?0x373847:0x49586a,.51*Math.sin(a),.44,.49*Math.cos(a),.45,.48+.08*cut,.39,.32,a,.19*k)
        for(let j=0;j<4;j++){
          const u=a+.138*Math.sin(j*1.74),r=.88-.067*j
          lump(veins[j%3],Math.sin(u)*r,.37+.23*j,Math.cos(u)*r,.156,.211,coal?.24:.146,.36,u,.29)
        }
      }
    }
    if(veins){
    // Weathered mineral stains follow the original shoulder faces. These
    // share vertices with the active body, with no extra collision volume.
    if(shaft){
      const tint=new T.Color(veins[0])
      for(let k=0;k<positions.length;k+=9){
        const y=(positions[k+1]+positions[k+4]+positions[k+7])/3
        if(y<.5||y>1.03||Math.cos(k*1.43)>.012)continue
        for(let j=0;j<9;j+=3){
          const n=k+j
          colors[n]=colors[n]*.28+tint.r*.72
          colors[n+1]=colors[n+1]*.28+tint.g*.72
          colors[n+2]=colors[n+2]*.28+tint.b*.72
        }
      }
    }
    for(let i=0;i<10;i++){
      const a=i*2.4,r=.22+.21*(i%3),h=1.2-r*.58
      const x=Math.sin(a)*r,z=Math.cos(a)*r
      shape(shaft?new T.IcosahedronGeometry(1,0):new T.DodecahedronGeometry(1,0),veins[i%2],x,h,z,.29,.34,.23,.19,a,.38)
      const cut=shaft?mineralCut(ore,i):new T.OctahedronGeometry()
      // Coal catches a cool glint on its cleavage planes. Wyrm has isolated hot tips.
      const tint=shaft&&ore==='coal'?(i%3?0x20263b:0x95abc6):
        shaft&&ore==='wyrmOre'?(i%3?0xeb4a20:0xffeb94):veins[1+i%2]
      shape(cut,tint,x,h+.2,z,.19,.29,.16,.18,a,.24)
    }
    for(let i=0;i<8;i++)shape(shaft?new T.OctahedronGeometry():new T.DodecahedronGeometry(1,0),i%2?veins[0]:0x67606d,Math.sin(i*2.4)*1.05,.06,Math.cos(i*2.4)*.87,.21,.15,.18,0,i,.32)
    }
  }else{
    // Open front and back so the bellows and firebed read from either approach.
    const slate=0x353442,iron=0x262b37,brass=0xe4aa50
    const ashlar=[0x827678,0x938685,0x6f6670,0xb19c87]
    box(slate,0,.095,0,2.72,.19,1.94)
    for(let i=0;i<4;i++){
      box(ashlar[i],(i-1.5)*.62,.35,0,.605,.32,1.72)
      box(ashlar[(i+2)%4],(i-1.5)*.62,.59,0,.605,.145,1.76)
    }
    box(iron,0,.714,0,2.62,.115,1.89)
    box(0xe04d12,0,.8,0,1.83,.07,1.63)
    for(const s of [-1,1]){
      for(let j=0;j<4;j++)for(let k=0;k<2;k++)
        box(ashlar[(j+k)%4],s*1.05,.906+j*.267,(k-.5)*.84,.43,.251,.826)
      box(brass,s*1.05,1.832,0,.48,.084,1.78)
      box(iron,0,.838,s*.83,1.78,.082,.094)
      for(let i=-3;i<=3;i++){
        box(iron,i*.235,.913,s*.838,.046,.205,.067)
        lump(i%2?0x41262b:0x812f19,i*.236,.893,s*.64,.155,.109,.142,.1,i,.24)
      }
    }
    for(let i=-3;i<=3;i++){
      const h=.34+(3-Math.abs(i))*.125+.12*Math.cos(i*3)
      shape(new T.ConeGeometry(1,1,5),0xff6616,i*.219,.86+h/2,0,.216,h,.28,0,i,.17*Math.cos(i))
      for(const s of [-1,1])
        shape(new T.OctahedronGeometry(),i%2?0xffb31c:0xffeb86,i*.204,1.034,s*.326,.164,h*.52,.236,.08,i,.21)
    }
    box(iron,0,1.933,0,2.7,.182,1.91)
    shape(new T.CylinderGeometry(.46,1.26,.78,4).rotateY(Math.PI/4),0x595865,0,2.399,0,1.45,1,1)
    for(const s of [-1,1]){
      box(brass,0,1.931,s*.962,2.52,.042,.018)
      for(let i=-2;i<=2;i++)box(iron,i*.53,1.934,s*.962,.103,.154,.022)
      for(const k of [-1,1]){
        box(0x31313d,k*.845,2.379,s*.615,.087,1.152,.078,s*-.54,0,k*.737)
        box(brass,k*.862,2.003,s*.92,.077,.073,.058)
      }
    }
    for(let i=0;i<3;i++)box(ashlar[i],0,2.87+i*.192,0,.954,.179,.716)
    box(iron,0,3.41,0,1.131,.14,.888)
    box(brass,0,3.479,0,1.066,.045,.837)
    box(0x27252c,0,3.507,0,.812,.03,.595)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  return new T.Mesh(g,material)
}

// Four narrow seams border monster homes. Keep their full height and shrink
// the exposed rock and depleted base together, without moving the mining target.
const seamWidth=new Map([
  ['shaftA--150.0--104.0',.58],['shaftQ--21.0--287.0',.58],
  ['shaftD-153.2--272.4',.48],['shaftK-104.0--262.0',.53]
])
function fragments(scene){
  const geo=new T.OctahedronGeometry(.092)
  const mat=new T.MeshLambertMaterial({color:0x688b9e,flatShading:true})
  return Array.from({length:7},()=>{const chip=new T.Mesh(geo,mat);scene.add(chip);return chip})
}
function createMiningArt(scene){
  const templates=new Map(),material=new T.MeshLambertMaterial({vertexColors:true,flatShading:true})
  const bare=buildModel("bare",material).geometry
  return [...miningNodes,...miningForges].map(site=>{
    const variation=site.id?.startsWith('shaftD-')?1+Math.abs(Math.round(site.x+site.z*7))%3:0
    const shaft=site.id?.startsWith('shaft'),key=shaft?'shaft:'+site.ore+':'+variation:site.ore
    if(!templates.has(key))templates.set(key,buildModel(site.ore,material,shaft,variation))
    const obj=templates.get(key).clone()
    if(site.ore)obj.userData={id:site.id,bare,vein:obj.geometry}
    obj.name=site.name
    obj.position.set(site.x,elevation(site.x,site.z),site.z)
    if(site.ore)obj.rotation.y=site.x*.71+site.z*.39
    else if(site===miningForges[0]){obj.rotation.y=Math.PI/2;obj.scale.set(.715,1,1.37)}
    const width=seamWidth.get(site.id)
    if(width)obj.scale.set(width,1,width)
    if(variation){
      const k=Math.abs(Math.sin(site.x*4+site.z))
      obj.scale.y=.82+k*.31
      obj.scale.z*=.85+k*.13
      obj.userData.works=true
      obj.userData.chipped=obj.geometry.clone()
      const pos=obj.userData.chipped.attributes.position
      for(let i=0;i<pos.count;i++){
        const height=pos.getY(i)
        if(height>.72&&pos.getX(i)>.05)pos.setY(i,.72+(height-.72)*.38)
      }
      obj.userData.chipped.computeVertexNormals()
    }
    obj.receiveShadow=true
    scene.add(obj)
    return obj
  })
}
export function updateMiningArt(view){
  const models=view.miningModels??=createMiningArt(view.scene)
  const h=view.game.hero
  const depleted=new Set(view.game.mining?.nodes?.filter(n=>n.seconds).map(n=>n.id))
  for(const obj of models){
    const {id,bare,vein}=obj.userData
    if(id)obj.geometry=depleted.has(id)?bare:vein
    if(obj.userData.works){
      if(!depleted.has(id)&&view.game.mining?.active===id&&view.game.mining.strike>.44)obj.geometry=obj.userData.chipped
      if(obj.userData.dug===false&&depleted.has(id))obj.userData.impact=view.time
      obj.userData.dug=depleted.has(id)
      if(obj.userData.impact!=null){
        const t=view.time-obj.userData.impact
        if(t<.66){
          const chips=view.worksChips??=fragments(view.scene)
          for(let j=0;j<chips.length;j++){
            const a=j*2.4,frag=chips[j]
            frag.visible=true
            frag.position.set(obj.position.x+Math.cos(a)*t*1.62,Math.max(.08,.96+t*(1.4+.4*(j%4))-6.68*t*t),obj.position.z+Math.sin(a)*t*1.62)
            frag.rotation.set(t*9,j,t*5)
          }
        }else{
          delete obj.userData.impact
          for(const c of view.worksChips||[])c.visible=false
        }
      }
    }
    obj.visible=!view.scope&&!h.galleryY&&Math.hypot(h.x-obj.position.x,h.z-obj.position.z)<95
  }
}
