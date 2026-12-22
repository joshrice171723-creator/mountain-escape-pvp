import * as T from 'three'
import {keepDeck} from './blackpine-deck.js'
import {contactSkirt} from './blackpine-trim.js'

// Project the same mortar courses across the already batched faces. Keep
// metal, light sources and the independent cutaway groups intact.
export function dressKeepEntrance(root,parts,p){
  const map=keepDeck(1,true)
  for(const part of parts){
    if(!['north','south','east','west','pillar','footings'].includes(part.name))continue
    for(const mesh of part.children){
      const m=mesh.material
      if(!m?.vertexColors||m.metalness>.3||m.emissive.getHex()||m.map)continue
      const geometry=mesh.geometry
      const {position,normal,color}=geometry.attributes
      const uv=new Float32Array(position.count*2)
      for(let i=0;i<position.count;i++){
        const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
        const side=Math.abs(normal.getX(i))>Math.abs(normal.getZ(i))
        const top=Math.abs(normal.getY(i))>.65
        uv[i*2]=(top||!side?x:z)/8
        uv[i*2+1]=(top?-z:y)/5.35
        const tone=part.name==='footings'?(top?1.95:3.3):top?2.4:2.85
        color.setXYZ(i,Math.min(1,color.getX(i)*tone),Math.min(1,color.getY(i)*tone),Math.min(1,color.getZ(i)*tone))
      }
      geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
      m.map=m.bumpMap=map
      m.bumpScale=.065
      m.roughness=.85
    }
  }
  const points=[],colors=[]
  for(const [x,z] of p.pillars)contactSkirt(points,colors,x,0,z,.92,.92,.69)
  for(const [x,z] of p.cover)contactSkirt(points,colors,x,0,z,1.72,.58,.55,Math.sign(x)*.31)
  for(const [x,z] of p.lamps)contactSkirt(points,colors,x,0,z,.5,.5,.64)
  const shade=new T.BufferGeometry()
  shade.setAttribute('position',new T.Float32BufferAttribute(points,3))
  shade.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  root.add(new T.Mesh(shade,mat))
}
