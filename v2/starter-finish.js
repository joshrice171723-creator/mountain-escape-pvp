import * as T from 'three'
import {buildVillage} from './village-art.js'
import {addGardens} from './garden-art.js'

// Match the two pairs of timber houses facing the market road in world.js.
export function addStarterFinish(group){
  addGardens(group)
  buildVillage(group)
  const wood=[],plants=[]
  for(const side of [-1,1])for(const center of [4.4,11.4])for(const k of [-1,1]){
    const front=side*(side>0?141.4:78.4)-side*2.55
    const sill=center+k*1.9
    function part(list,color,d,y,z,w,h,l,angle=0){
      list.push([color,front-side*d,y,sill+z,w,h,l,angle])
    }
    part(wood,0x74351c,.26,1.005,0,.39,.24,1.26)
    part(wood,0xc56b32,.28,1.115,0,.45,.075,1.34)
    part(wood,0x9c4820,.28,.91,0,.39,.055,1.26)
    for(const s of [-1,1]){
      part(wood,0x402c26,.465,.995,s*.48,.04,.17,.075)
      part(wood,0xffc05a,.49,1,s*.48,.025,.045,.045)
      for(let j=0;j<5;j++){
        part(plants,j%2?0x468135:0x80aa32,.52,1.17-j*.084,
          s*(.46+.048*Math.sin(j*4)),.064,.113,.071,s*(j%2?.74:-.74))
      }
    }
    for(let i=0;i<13;i++){
      const z=(i-6)*.094,y=1.19+.052*Math.sin(i*4+center)
      part(plants,[0x326430,0x598b23,0x90b832][i%3],.39,y,z,.16,.116,.128,i*.74)
      if(i%2)continue
      const bloom=[0xff3650,0xffebe0,0xff6782,0xf43357][(i/2+(k+1))%4]
      for(let j=0;j<5;j++){
        const a=j*Math.PI*.4+i
        part(plants,bloom,.51,y+.081+.053*Math.cos(a),z+.053*Math.sin(a),.043,.059,.046,a)
      }
      part(plants,0xffc336,.55,y+.081,z,.036,.039,.039)
    }
  }
  const pose=new T.Object3D(),color=new T.Color()
  const material=new T.MeshLambertMaterial({flatShading:true})
  for(const [items,geometry] of [[wood,new T.BoxGeometry()],[plants,new T.OctahedronGeometry(1)]]){
    const mesh=new T.InstancedMesh(geometry,material,items.length)
    items.forEach(([c,x,y,z,w,h,l,a],i)=>{
      pose.position.set(x,y,z)
      pose.rotation.x=a
      pose.scale.set(w,h,l)
      pose.updateMatrix()
      mesh.setMatrixAt(i,pose.matrix)
      mesh.setColorAt(i,color.setHex(c))
    })
    group.add(mesh)
  }
}


