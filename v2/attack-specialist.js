import * as T from 'three'
import {elevation} from './passes.js'

const tile=new T.PlaneGeometry(.95,.95).rotateX(-Math.PI/2)
const shard=new T.OctahedronGeometry(1)
const floor=(a,x,z)=>a.galleryY??a.shortcutY??a.towerY??elevation(x,z,!!a.upper)

export function specialistEffect(view,e,actors){
  const impact=e.type==='pageImpact'
  if(!impact&&e.type!=='pageWarning')return false
  const blast=e.key==='blast'
  if(!blast&&e.key!=='cleave'&&e.key!=='pulverize')return false
  const source=actors.find(a=>a.id===e.actorId)
  const origin=blast||impact?e:source??{...e,x:e.originX,z:e.originZ}
  const radius=Math.floor(blast?e.radius:e.reach)
  if(!Number.isFinite(origin.x+origin.z+radius+e.angle)||radius<1||radius>8||!impact&&!(e.delay>0))return false
  const cells=[]
  for(let x=-radius;x<=radius;x++)for(let z=-radius;z<=radius;z++){
    if(!blast&&Math.cos(Math.atan2(x,z)-e.angle)<Math.SQRT1_2)continue
    cells.push([x,z])
  }
  const obj=new T.Group(),matrix=new T.Matrix4()
  const color=blast?0xa879ff:e.key==='cleave'?0xffad43:0xff603d
  const paint=new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide})
  const light=new T.MeshBasicMaterial({color:blast?0xe4d5ff:0xffedaf,transparent:true,depthWrite:false})
  const grid=new T.InstancedMesh(tile,paint,cells.length)
  const sparks=new T.InstancedMesh(shard,light,16)
  grid.frustumCulled=sparks.frustumCulled=false
  obj.add(grid,sparks)
  view.scene.add(obj)
  let lastX,lastZ
  function step(t){
    const a=impact||blast?origin:view.game.actors?.find(b=>b.id===e.actorId)??origin
    if(lastX!==a.x||lastZ!==a.z){
      lastX=a.x
      lastZ=a.z
      obj.position.set(a.x,floor(a,a.x,a.z),a.z)
      cells.forEach(([x,z],i)=>grid.setMatrixAt(i,matrix.makeTranslation(x,floor(a,a.x+x,a.z+z)-obj.position.y+.09,z)))
      grid.instanceMatrix.needsUpdate=true
    }
    paint.opacity=impact?.65*(1-t)**2:.13+.17*t+.065*Math.sin(6*Math.PI*t)
    light.opacity=impact?1-t:1
    for(let i=0;i<16;i++){
      const angle=blast?i*Math.PI/8+t*.6:e.angle+(i/15-.5)*Math.PI/2
      const dx=Math.sin(angle),dz=Math.cos(angle)
      const r=radius*(impact?.15+.85*t:1-.76*t)/Math.max(Math.abs(dx),Math.abs(dz))
      const x=r*dx,z=r*dz
      const y=floor(a,a.x+x,a.z+z)-obj.position.y+.22
      const h=impact?Math.sin(Math.PI*t)*(1+.28*(i%4)):.12+.24*t
      matrix.makeScale(.075,impact?.44*(1-t):.15,.075).setPosition(x,y+h,z)
      sparks.setMatrixAt(i,matrix)
    }
    sparks.instanceMatrix.needsUpdate=true
  }
  step(0)
  view.effects.push({obj,age:0,life:impact?.42:e.delay,step,dispose(){
    grid.dispose()
    sparks.dispose()
    paint.dispose()
    light.dispose()
  }})
  return true
}
