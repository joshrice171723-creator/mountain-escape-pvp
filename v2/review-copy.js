import * as T from 'three'
import {makeActor} from './actors.js'
import {ITEMS} from './game.js'

// Reuse the regular rig's dyed sections. Only the fitting room needs these copies.
export function copyKit(state,base,signature){
  if(base&&signature&&!state.equipped.shield)return base
  const source=makeActor({kind:'hero',trial:true})
  source.update(state)
  const raw=source.reviewParts(),owned=[]
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.67})
  function copy(node){
    if(!node)return
    const group=new T.Group()
    const add=(part,parent)=>{
      const data=part.userData.section
      if(data&&!part.userData.replaced){
        const geo=new T.BufferGeometry()
        geo.setAttribute('position',new T.Float32BufferAttribute(data.p,3))
        geo.setAttribute('color',new T.Float32BufferAttribute(data.c,3))
        geo.setIndex(Array.from(data.indices))
        geo.computeVertexNormals()
        owned.push(geo)
        parent.add(new T.Mesh(geo,material))
      }
      for(const c of part.children)if(c.visible){
        if(c.isMesh){parent.add(c.clone());continue}
        const child=new T.Group()
        child.position.copy(c.position);child.quaternion.copy(c.quaternion);child.scale.copy(c.scale)
        parent.add(child);add(c,child)
      }
    }
    add(node,group)
    return group
  }
  const kit=base?{...base}:Object.fromEntries(Object.entries(raw).filter(([k])=>!['weapon','shield','shoulders'].includes(k)).map(([k,v])=>[k,copy(v)]))
  if(!base)kit.shoulders=raw.shoulders?.map(copy)
  if(!signature){
    kit.weapon=state.equipped.weapon?copy(raw.weapon):null
    const shape=ITEMS[state.equipped.weapon]?.icon.split(':')[0]
    kit.weaponSize=({staff:490,dagger:165,knife:165,greataxe:430,greatSword:430,crossbow:255,shortSword:255,hatchet:235})[shape]||330
  }
  kit.shield=state.equipped.shield?copy(raw.shield):null
  source.dispose()
  kit.releaseCopies=()=>{owned.forEach(g=>g.dispose());material.dispose()}
  return kit
}
