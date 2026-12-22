import * as T from 'three'

// Keep the original distant-pose tick. Spread its work across the interval.
// Near and combat actors bypass this clock, as do newly attached models.
export function poseClock(clock,time,gap){
  if(clock.start==null||clock.gap!==gap||time-clock.start>=gap||time<clock.start){
    clock.start=time
    clock.gap=gap
    clock.tick=(clock.tick??0)+1
  }
  clock.progress=(time-clock.start)/gap
  return clock
}
export function poseDue(model,time,gap,phase,clock){
  const tick=clock.tick+(phase<=clock.progress?1:0)
  if(gap&&model.poseTime!=null&&model.poseTick===tick&&time-model.poseTime<gap*2)return false
  model.poseTick=tick
  return true
}

const identity=new T.Matrix4(),eye=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
const planes=Array.from({length:5},()=>new T.Plane())
const noop=()=>{}
function inside(p,box){
  const n=p.normal,l=box.min,h=box.max
  return p.constant+n.x*(n.x<0?h.x:l.x)+n.y*(n.y<0?h.y:l.y)+n.z*(n.z<0?h.z:l.z)>.025
}
function depth(v,e){return v.x*e[2]+v.y*e[6]+v.z*e[10]+e[14]}
function edge(p,u,v,w){
  p.setFromCoplanarPoints(eye,u,v)
  if(p.distanceToPoint(w)<0)p.negate()
}
// Merge consecutive triangles only across an identical reversed diagonal.
// Equal midpoints establish a planar convex parallelogram.
const first=[a,b,c],next=Array.from({length:3},()=>new T.Vector3())
const mid=new T.Vector3(),other=new T.Vector3()
function quad(index,pos,i,e,near){
  for(let j=0;j<3;j++)next[j].fromBufferAttribute(pos,index.getX(i+j))
  for(let j=0;j<3;j++){
    const u=first[j],v=first[(j+1)%3],w=first[(j+2)%3]
    for(let k=0;k<3;k++){
      const t=next[(k+2)%3]
      if(!v.equals(next[k])||!u.equals(next[(k+1)%3])||
         !mid.addVectors(u,v).equals(other.addVectors(w,t))||depth(t,e)>=-near-.05)continue
      edge(planes[1],v,w,u);edge(planes[2],w,u,v)
      edge(planes[3],u,t,v);edge(planes[4],t,v,u)
      return true
    }
  }
  return false
}
// Never infer coverage
// from a wall's bounds, which also enclose windows and doorways.
export function occlude(scene,camera){
  if(!camera.isPerspectiveCamera)return noop
  const walls=[]
  for(const m of scene.children)if(m.visible&&m.userData.cutBox&&m.geometry.drawRange.count&&
    m.matrixWorld.equals(identity)&&m.material.isMeshLambertMaterial&&m.material.visible&&
    !m.material.wireframe&&!m.material.alphaHash&&!m.material.transparent&&m.material.depthWrite&&!m.material.alphaTest&&!m.material.clippingPlanes?.length&&
    !m.material.map&&!m.material.alphaMap&&m.material.onBeforeCompile===T.Material.prototype.onBeforeCompile&&
    m.geometry.boundingBox.distanceToPoint(camera.position)<36)walls.push(m)
  if(!walls.length)return noop
  const candidates=scene.children.filter(m=>m.visible&&m.isMesh&&!m.castShadow&&!m.children.length&&
    !m.matrixWorldAutoUpdate&&!m.matrixAutoUpdate&&m.matrixWorld.equals(identity)&&
    !m.isInstancedMesh&&!m.isSkinnedMesh&&m.geometry.boundingBox&&m.material.isMeshLambertMaterial&&!m.userData.cutBox)
  const hidden=[]
  eye.copy(camera.position)
  let budget=128
  for(const wall of walls){
    const {index,attributes,drawRange}=wall.geometry
    if(!index)continue
    const end=Math.min(index.count,drawRange.start+drawRange.count)
    for(let i=drawRange.start;i+2<end&&budget>0;i+=3){
      budget--
      a.fromBufferAttribute(attributes.position,index.getX(i))
      b.fromBufferAttribute(attributes.position,index.getX(i+1))
      c.fromBufferAttribute(attributes.position,index.getX(i+2))
      const e=camera.matrixWorldInverse.elements
      if(Math.max(depth(a,e),depth(b,e),depth(c,e))>=-camera.near-.05)continue
      const face=planes[0].setFromCoplanarPoints(a,b,c)
      const d=face.distanceToPoint(eye)
      if(!(Math.abs(d)>camera.near+.05)||Math.abs(d)>=camera.far)continue
      if(wall.material.side!==(d>0?T.FrontSide:T.BackSide)&&wall.material.side!==T.DoubleSide)continue
      if(d>0)face.negate()
      const paired=i+5<end&&budget>0&&quad(index,attributes.position,i+3,e,camera.near)
      if(paired){i+=3;budget--}
      else{edge(planes[1],a,b,c);edge(planes[2],b,c,a);edge(planes[3],c,a,b)}
      for(const m of candidates){
        const box=m.geometry.boundingBox
        if(m.visible&&inside(face,box)&&inside(planes[1],box)&&inside(planes[2],box)&&inside(planes[3],box)&&(!paired||inside(planes[4],box))){
          m.visible=false;hidden.push(m)
        }
      }
    }
  }
  return ()=>{for(const m of hidden)m.visible=true}
}
