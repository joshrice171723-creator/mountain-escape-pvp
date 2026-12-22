import {Group,Box3,Vector3} from 'three'
import {makeRubyKit} from './dragonsteel-ruby.js'

// Both rigs use the same sculpt. The compact skeleton has shorter limb sockets
// and uses chest coordinates for its shoulder guards.
let source,compact
export function dragonsteel(alder=false){
  source??=makeRubyKit()
  if(alder)return source
  if(compact)return compact
  function fit(part,center,size){
    const root=new Group(),node=part.clone()
    const box=new Box3().setFromObject(node),ext=box.getSize(new Vector3())
    node.position.sub(box.getCenter(new Vector3()))
    root.add(node)
    root.position.set(...center)
    root.scale.set(size[0]/ext.x,size[1]/ext.y,size[2]/ext.z)
    return root
  }
  function section(...parts){const group=new Group();group.add(...parts);return group}
  const k=source
  compact={
    helm:fit(k.helm,[0,.06,.111],[1.22,.76,.91]),
    armor:section(fit(k.armor,[0,.425,.064],[.83,.87,.68]),fit(k.belt,[0,.075,.069],[.636,.161,.64])),
    shoulders:k.shoulders.map((pad,i)=>fit(pad,[i?.455:-.455,.65,.035],[.54,.45,.62])),
    legs:section(fit(k.legs,[.038,-.151,.026],[.36,.49,.365]),fit(k.hips,[.022,-.008,.022],[.31,.28,.365])),
    gloves:fit(k.gloves,[.024,-.17,.016],[.34,.524,.335]),
    boots:section(fit(k.boots,[0,-.143,.015],[.289,.374,.34]),fit(k.knee,[0,.004,.09],[.274,.252,.252])),
    ankle:fit(k.ankle,[0,-.067,.061],[.284,.217,.454]),
    weapon:fit(k.weapon,[0,.354,.02],[.406,1.39,.148]),
    cape:fit(k.cape,[0,-.698,-.264],[1.34,1.395,.5]),
    part:()=>new Group()
  }
  return compact
}
