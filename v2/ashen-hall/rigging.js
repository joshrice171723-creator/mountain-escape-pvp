import * as T from 'three'
import {vaultHeight} from './height.js'
export function rigging(root){
  const group=new T.Group(),p=new T.Vector3(),up=new T.Vector3(0,1,0)
  const brass=new T.MeshStandardMaterial({color:0xcda454,metalness:.36}),rope=new T.MeshStandardMaterial({color:0x8c6c47})
  function bar(a,b,r,m){
    const v=b.clone().sub(a)
    const o=new T.Mesh(new T.CylinderGeometry(r,r,v.length(),8),m)
    o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(up,v.normalize());group.add(o)
  }
  const path=[]
  for(let j=0;j<=40;j++){
    const t=j/40
    path.push(new T.Vector3(7990-112*t,17.4-3*Math.sin(Math.PI*t),-137-179*t))
  }
  const cable=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path),64,.105,7,false),rope)
  group.add(cable)
  for(const a of [path[0],path.at(-1)]){
    p.set(a.x,vaultHeight(a.x,a.z)+2.3,a.z)
    bar(p,a,.084,rope)
    const wheel=new T.Mesh(new T.TorusGeometry(.53,.12,6,16),brass)
    wheel.position.copy(a);group.add(wheel)
  }
  const handle=new T.Mesh(new T.TorusGeometry(.28,.08,6,12),brass)
  group.add(handle);root.add(group)
  return h=>{
    handle.visible=h.shortcutY!=null
    if(handle.visible)handle.position.set(h.x,h.shortcutY+2.14,h.z)
    group.visible=handle.visible
  }
}
