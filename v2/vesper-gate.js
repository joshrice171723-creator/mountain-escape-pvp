import * as T from 'three'
import {ICE_GATES,ICE_WALL_Z} from './ice-gates.js'
import {arch} from './vesper-gate-arch.js'
import {sun} from './vesper-gate-sun.js'
import {flags} from './vesper-gate-flags.js'
import {piers} from './vesper-gate-piers.js'
import {falls,waterline} from './vesper-gate-falls.js'

// The moving leaves belong to ice-wall.js. This facade never closes the throat.
export function makeVesperGate(group){
  const root=new T.Group()
  root.name='Vesper • crown of Frostfields'
  root.position.set(ICE_GATES[0],4.8,ICE_WALL_Z)
  const positions=[],colors=[],color=new T.Color()
  function face(hex,...points){
    color.set(hex)
    for(let i=1;i+1<points.length;i++)for(const p of [points[0],points[i],points[i+1]]){
      positions.push(...p);colors.push(color.r,color.g,color.b)
    }
  }
  function box(hex,x,y,z,w,h,d){
    const points=Array.from({length:8},(_,i)=>[x+(i&1?w:-w)/2,y+(i&2?h:-h)/2,z+(i&4?d:-d)/2])
    for(const ids of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[2,6,7,3],[0,1,5,4]])
      face(hex,...ids.map(i=>points[i]))
  }
  // Cover the old crest and carry the new star on a recessed, fluted lintel.
  box(0x1e3857,0,24.52,3.96,19.9,7.58,.62)
  for(let j=-8;j<=8;j++)box(j%2?0x254463:0x203c5c,j*1.1,24.54,4.3,1.07,7.44,.11)
  box(0xc18d45,0,28.42,4.15,20,.29,1.2)
  box(0x87b6d0,0,28.91,4.05,20,.68,1.45)
  for(const draw of [arch,piers,flags,sun,falls])draw({face,box})
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  root.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})))
  const spray=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xbdefff}),48)
  spray.instanceMatrix.setUsage(T.DynamicDrawUsage)
  spray.boundingSphere=new T.Sphere(new T.Vector3(0,9,6),30)
  root.add(spray)
  group.add(root)
  const m=new T.Matrix4()
  const jets=Array.from({length:48},(_,i)=>{
    const x=(i%2?1:-1)*(21.2+((i*17)%37)/8)
    return {x,base:waterline(x)}
  })
  function update(time){
    for(let i=0;i<48;i++){
      const f=(time*(.49+(i%5)*.035)+i*.618034)%1
      const {x,base}=jets[i]
      if(i%4>=2){
        const y=base+.28+4*f*(1-f)*(1+i%3*.31)
        spray.setMatrixAt(i,m.makeScale(.09,.15,.09).setPosition(x+.3*f*Math.cos(i),y,7+.85*f))
        continue
      }
      const y=17.5-(17.1-base)*f*f,z=6.59+.41*f
      spray.setMatrixAt(i,m.makeScale(.075,.25+.85*f,.06).setPosition(x,y,z))
    }
    spray.instanceMatrix.needsUpdate=true
  }
  update(0)
  return update
}
