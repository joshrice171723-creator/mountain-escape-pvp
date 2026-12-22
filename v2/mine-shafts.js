import * as T from 'three'
import {MINE_GATES,mineComponent} from './mines.js'

// A small, static set of tapered light curtains. The thin ends face the roof.
// Feathering on both axes keeps the torch cores and threat marks readable.
export function mineShafts(scene){
  const colors=[0xffda84,0x7ddbef,0xffb85a,0xbb9aff]
  const mats=new Map()
  function material(index){
    if(!mats.has(index))mats.set(index,new T.MeshBasicMaterial({
      color:colors[index],side:T.DoubleSide,transparent:true,forceSinglePass:true,
      blending:T.AdditiveBlending,depthWrite:false,vertexColors:true,toneMapped:false
    }))
    return mats.get(index)
  }
  for(const gate of MINE_GATES){
    if(!gate.id.startsWith('mine-out'))continue
    const {x,z}=gate,index=mineComponent(x,z)
    if(index==null)continue
    const pos=[],rgb=[],indices=[]
    const drift=gate.id==='mine-out-D'
    function shaft(u,v,r,dx,dz,strength){
      for(let k=0;k<3;k++){
        const a=k*Math.PI/3+.22,ox=Math.sin(a),oz=Math.cos(a),base=pos.length/3
        for(let j=0;j<6;j++){
          const f=[0,.064,.36,.68,.94,1][j],w=r*(1.32-.83*f)
          const intensity=[0,.77,1,.66,.14,0][j]*strength
          for(let i=0;i<7;i++){
            const b=i/3-1,t=b*w,alpha=intensity*(1-b*b)**2
            pos.push(u+ox*t+dx*f,.02+8.24*f,v+oz*t+dz*f)
            rgb.push(1,1,1,alpha)
            if(i&&j){
              const p=base+j*7+i
              indices.push(p-8,p-7,p-1,p-1,p-7,p)
            }
          }
        }
      }
    }
    for(const s of [-1,1]){
      const v=drift?3.9:2.34
      const side=index===0?-1.39:-s*.88
      shaft(s*3.85,v,index===0?1.95:1.11,side,-1.62,.045)
      shaft(s*4.38,v+.35,.53,side-.05,-1.62,.041)
      if(!drift)shaft(s*3.98,-2.3,.95,side,-.66,.034)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,4))
    g.setIndex(indices)
    const curtain=new T.Mesh(g,material(index))
    curtain.position.set(x,0,z);curtain.name=gate.name+' · air shaft'
    curtain.renderOrder=-2
    scene.add(curtain)
  }
}
