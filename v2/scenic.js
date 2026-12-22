import {insidePilot} from './pilot-art.js'
import * as T from 'three'
import {crown} from './ridge-crown.js'
import {region} from './navigation.js'
import {ridges} from './scenic-data.js'
import {instanceAt} from './instances.js'

const {sin,cos,abs,pow,PI}=Math
const rock={
  pine:[0x433e40,0x675952,0x968171,0x536a39,0x92a94c],
  scrub:[0x594437,0x806449,0xb89368,0x968338,0xd6b356],
  clay:[0x693428,0xab4c2c,0xd3723b,0xeb994e,0xffca7c],
  moor:[0x372b4a,0x60516b,0x89768d,0x825783,0xb887af],
  frost:[0x324767,0x4c6387,0x95b6cc,0xc0e1ef,0xf2fbff]
}

// Same mathematical crest at three resolutions. Only solid ridge footprints
// receive high relief. Traversable saddles still use the collision height mesh.
function ridgeMesh({x,z,w,d,h},index,n,material){
  const zone=x>630?'moor':x>430?'clay':region(x,z),palette=rock[zone]||rock.pine
  const ice=zone==='frost',mesa=zone==='clay',spire=zone==='moor'
  const positions=[],colors=[],tint=new T.Color()
  function tri(a,b,c,color,light=1){
    positions.push(...a,...b,...c)
    tint.setHex(color).multiplyScalar(light)
    for(let i=0;i<3;i++)colors.push(tint.r,tint.g,tint.b)
  }
  const phase=index*2.39, height=h*(z< -140?1.55:1.18)
  const step=n/2
  let previous
  for(let j=-step;j<=step;j++){
    const row=[],v=j/step
    for(let i=-n;i<=n;i++){
      const u=i/n,edge=(1-u*u)*(1-v*v)
      const spine=.19*sin(u*6+phase)*sin(u*5)
      const rib=1-abs(sin(u*8+v*1.6+phase))
      const tooth=1-abs(cos(u*13+v*2.1-phase))
      const cut=abs(v-spine)
      const relief=(.66+.36*rib+.18*tooth)*Math.max(.12,1-.83*cut)
      const shelf=mesa?Math.min(.83,relief*1.7):relief
      const y=height*pow(Math.max(0,edge),mesa?.24:.59)*shelf
      const detail=.052*sin(u*34+phase+v*6)*sin(v*18+phase)
      row.push([w*(u+.038*edge*sin(v*6+phase)),edge===0?-.38:y+height*edge*detail,d*(v+.053*edge*cos(9*u+phase))])
      const k=row.length-1
      if(previous&&k){
        const a=previous[k-1],b=previous[k],c=row[k],e=row[k-1]
        const f=(a[1]+b[1]+c[1]+e[1])/(4*height)
        const shade=.91+.09*cos(16*u+phase+v)
        const snowLine=.49+.09*sin(14*u+v*3+phase)
        const band=mesa?Math.floor(f*11+u*.9+phase)%3:f+.12*sin(u*8+phase+v*3)>.52?2:f<.13?0:1
        const cap=ice?f>snowLine:mesa?f>.64:f>.66&&cut<.32
        const stone=cap?palette[3+Number(f>(ice?.67:.74))]:palette[band===0?0:band===1?1:2]
        tri(a,e,c,stone,shade)
        tri(a,c,b,stone,shade+.05)
      }
    }
    previous=row
  }
  if(x<430&&(z< -170||abs(x)>150)&&index%4!==1){
    const y=height*(mesa?.83:.66+.36*(1-abs(sin(phase)))+.18*(1-abs(cos(phase)))+.052*sin(phase)**2)
    crown(tri,zone,index,0,y-.22,0)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals();geo.computeBoundingSphere()
  const mesh=new T.Mesh(geo,material)
  mesh.name='Escarpment '+index
  mesh.castShadow=n>6;mesh.receiveShadow=true
  return mesh
}

// A second, distant range closes the view below the painted skyline, even from
// high passes. The camera moves inside it. Its base stays below playable land.
function horizon(scene){
  const vertices=[],colors=[],color=new T.Color()
  const segments=192
  for(let row=0;row<6;row++){
    for(let i=0;i<=segments;i++){
      const a=i*2*PI/segments
      const tooth=1-abs(sin(11*a+.75*sin(5*a)))
      const crest=13+35*tooth+8*cos(31*a)+4*sin(55*a)
      const radius=[72,148,181,207,226,247][row]
      const y=[-5,-3,7+5*sin(13*a),crest*.57,crest*.89,crest][row]
      vertices.push(radius*sin(a),y,radius*cos(a))
      color.setHex([0x597253,0x647f6a,0x567472,0x526d83,0x708ba1,crest>39?0xc2d6df:0x839cb4][row])
      color.multiplyScalar(.93+.07*cos(29*a+row))
      colors.push(color.r,color.g,color.b)
    }
  }
  const geo=new T.BufferGeometry(),indices=[]
  for(let row=0;row<5;row++)for(let i=0;i<segments;i++){
    const a=row*(segments+1)+i,b=a+segments+1
    indices.push(a,b,b+1,a,b+1,a+1)
  }
  geo.setIndex(indices)
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const faces=geo.toNonIndexed()
  geo.dispose()
  faces.computeVertexNormals()
  const {color:tint,normal}=faces.attributes
  for(let i=0;i<tint.count;i++){
    const shade=.96+.19*normal.getX(i)+.11*normal.getZ(i)
    tint.setXYZ(i,tint.getX(i)*shade,tint.getY(i)*shade,tint.getZ(i)*shade)
  }
  const mesh=new T.Mesh(faces,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  mesh.name='Beyond the Wilds'
  scene.add(mesh)
  return mesh
}

export function addRidges(scene){
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,flatShading:true})
  const backdrop=horizon(scene),ranges=new T.Group()
  scene.add(ranges)
  for(const [index,ridge] of ridges.entries()){
    const {x,z,w}=ridge
    if(insidePilot(x,z))continue
    const lod=new T.LOD()
    lod.position.set(x,0,z)
    for(const [n,dist] of [[20,0],[12,26+w],[6,70+w]])lod.addLevel(ridgeMesh(ridge,index,n,material),dist,.1)
    lod.addLevel(new T.Object3D(),192,.08)
    ranges.add(lod)
  }
  // Separate portal backdrops keep the mine enclosed and the isles suspended.
  const portals=[500,700].map(cx=>{
    const group=new T.Group()
    for(let i=0;i<12;i++){
      const a=i*PI/6,r=61+sin(i*7)*6
      const ridge={x:cx+sin(a)*r,z:-40+cos(a)*r,w:20,d:13,h:cx===500?24:18}
      const crag=ridgeMesh(ridge,i+72,8,material)
      crag.rotation.y=a
      crag.position.set(ridge.x,cx===500?-3:-10,ridge.z)
      group.add(crag)
    }
    scene.add(group)
    return group
  })
  return (hero,camera,scoped=false)=>{
    const area=instanceAt(hero.x)
    ranges.visible=area==='wild'
    backdrop.visible=ranges.visible&&!scoped
    backdrop.position.set(camera.position.x,0,camera.position.z)
    backdrop.scale.y=1+Math.min(.9,Math.max(0,camera.position.y-12)*.018)
    portals[0].visible=area==='mine'
    portals[1].visible=area==='rift'
  }
}
