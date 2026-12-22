import * as T from 'three'
import {GLIDER} from './glider.js'
import {elevation} from './passes.js'

export function addGlider(scene){
  const rig=new T.Group()
  rig.position.set(GLIDER.x,elevation(GLIDER.x,GLIDER.z),GLIDER.z)
  scene.add(rig)
  const timber=new T.MeshStandardMaterial({color:0x843e20})
  const brass=new T.MeshStandardMaterial({color:0xe8ad52,metalness:.35})
  const sails=[0x157388,0xf5d599,0xb74428].map(color=>new T.MeshStandardMaterial({color,side:T.DoubleSide}))
  function spar(a,b,r,material=timber){
    const dir=b.clone().sub(a)
    const rod=new T.Mesh(new T.CylinderGeometry(r,r,dir.length(),8),material)
    rod.position.lerpVectors(a,b,.5)
    rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())
    rod.castShadow=true
    rig.add(rod)
  }
  const v=(...xyz)=>new T.Vector3(...xyz)
  const nose=v(0,2.55,-1.85),tail=v(0,1.93,1.7)
  spar(nose,tail,.09)
  for(const side of [-1,1]){
    const foot=v(side*.91,.12,.43)
    spar(foot,v(0,2.26,-.13),.07)
    spar(foot,v(side*.91,.12,-.88),.09)
    spar(foot,tail,.047)
    const edge=[tail,v(side*.98,1.85,1.16),v(side*1.27,2,1.34),v(side*2.52,2.05,.81),v(side*2.87,2.25,1.02),v(side*4,2.58,.65)]
    edge.slice(1).forEach((end,i)=>{
      const cloth=new T.BufferGeometry().setFromPoints([nose,edge[i],end])
      cloth.computeVertexNormals()
      const panel=new T.Mesh(cloth,sails[[0,1,0,1,2][i]])
      panel.castShadow=true
      rig.add(panel)
      spar(nose,end,i===4?.065:.025,brass)
      spar(edge[i],end,.026)
    })
    spar(foot,edge[3],.015,brass)
  }
  spar(v(-.91,.15,.43),v(.91,.15,.43),.055,brass)
  return rig
}

export function showWing(scene,model,a){
  if(!a.glider){
    model.wing?.removeFromParent()
    return
  }
  if(!model.wing){
    const wing=model.wing=addGlider(scene)
    wing.traverse(part=>{
      if(part.material?.side===T.DoubleSide){
        part.material.transparent=true
        part.material.opacity=.52
        part.material.depthWrite=false
      }
    })
  }
  const wing=model.wing
  if(!wing.parent)scene.add(wing)
  wing.position.copy(model.root.position)
  wing.rotation.y=a.yaw+Math.PI
}

