import * as T from 'three'
import {creatureArt} from './dungeon-creatures.js'
import {gridSize,monsterScale} from './creature-size.js'
import {gridSweep} from './navigation.js'
import {meleeContact,combatDistance,shotClear} from './combat-grid.js'
import {elevation} from './passes.js'

const v=new T.Vector3(),hit=new T.Vector3(),ray=new T.Ray()
const models=new WeakMap()
function positioned(a,index,yaw,attack,moving,time){
  let m=models.get(a)
  if(!m){m=creatureArt(a,index);models.set(a,m)}
  const root=m.root
  root.scale.setScalar(monsterScale(a))
  root.position.set(a.x,elevation(a.x,a.z)+.032,a.z)
  root.rotation.y=yaw
  m.update({...a,dead:0,hurt:0,time,dt:.12,attack,moving,reviewGait:time*3})
  root.updateMatrixWorld(true)
  const spans=[]
  root.traverseVisible(o=>{
    if(!o.isMesh)return
    const p=o.geometry.attributes.position,box=new T.Box3()
    for(let j=0;j<p.count;j++)box.expandByPoint(v.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld))
    spans.push({o,box,part:o.parent.name||'ornament'})
  })
  return spans
}
function faces(o,overlap){
  const p=o.geometry.attributes.position,ix=o.geometry.index,out=[]
  for(let j=0;j<(ix?.count??p.count);j+=3){
    const tri=new T.Triangle()
    let k=j
    for(const node of [tri.a,tri.b,tri.c]){
      node.fromBufferAttribute(p,ix?ix.getX(k):k).applyMatrix4(o.matrixWorld)
      k++
    }
    const box=new T.Box3().setFromPoints([tri.a,tri.b,tri.c])
    if(box.intersectsBox(overlap))out.push({tri,box})
  }
  return out
}
function crosses(a,b){
  for(const [from,to] of [[a.a,a.b],[a.b,a.c],[a.c,a.a]]){
    ray.origin.copy(from);ray.direction.subVectors(to,from)
    const len=ray.direction.length()
    if(len<1e-6)continue
    ray.direction.divideScalar(len)
    if(ray.intersectTriangle(b.a,b.b,b.c,false,hit)){
      const dist=from.distanceTo(hit)
      if(dist>.0001&&dist<len-.0001)return true
    }
  }
  return false
}
function contacts(first,second){
  const hits=[]
  for(const a of first)for(const b of second){
    if(!a.box.intersectsBox(b.box))continue
    const overlap=a.box.clone().intersect(b.box)
    const A=faces(a.o,overlap),B=faces(b.o,overlap)
    let count=0
    outer:for(const p of A)for(const q of B){
      if(!p.box.intersectsBox(q.box))continue
      if(crosses(p.tri,q.tri)||crosses(q.tri,p.tri)){
        if(++count===12)break outer
      }
    }
    if(count)hits.push([a.part,b.part,count])
  }
  return hits
}
function engagement(a,b,actors){
  const spots=[],r=(gridSize(a)+1)/2
  for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]])for(let d=1-r;d<r;d++){
    const p={x:a.x+r*dx+d*dz,z:a.z+r*dz+d*dx}
    if(!gridSweep(null,p.x,p.z,p.x,p.z)||actors.some(q=>combatDistance(q,p)<1))continue
    if(!meleeContact(a,p)&&!shotClear(a,p,3))continue
    spots.push(p)
  }
  const dist=p=>Math.hypot(p.x-b.x,p.z-b.z)
  return spots.sort((x,y)=>dist(x)-dist(y))[0]
}
const yaw=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export function narrow(index,actors,summary,focus=-1){
  const checks=[]
  for(let i=0;i<actors.length;i++)for(let j=i+1;j<actors.length;j++){
    if(focus>=0&&i!==focus&&j!==focus)continue
    const a=actors[i],b=actors[j],A=summary[i],B=summary[j]
    if(Math.hypot(a.x-b.x,a.z-b.z)>Math.max(3,A.radius+B.radius))continue
    const record={pair:[A.id,B.id],checks:[]}
    function test(action,u,v,f,g,moving=false,point){
      const x=positioned(a,index,u,f,moving,1.41)
      const z=positioned(b,index,v,g,moving,1.41)
      const hits=contacts(x,z)
      record.checks.push({action,hits,point})
    }
    test('spawn',a.yaw??0,b.yaw??0,0,0)
    for(const [p,q] of [[a,b],[b,a]]){
      const target=engagement(p,q,actors)
      if(!target)continue
      const second=meleeContact(q,target)||q.style!=='melee'&&shotClear(q,target,6)
      test(p===a?'attack-first':'attack-second',a===p||second?yaw(a,target):0,b===p||second?yaw(b,target):0,
        (a===p||second) ? .5 : 0,(b===p||second) ? .5 : 0,false,target)
    }
    if(a.kind==='Patrol'&&b.kind==='Patrol'){
      const angle=yaw(a,b)+Math.PI/2
      for(let k=0;k<=4;k++)test('turn-'+k,angle+k*Math.PI/4,angle+k*Math.PI/4,0,0,true)
    }
    if(focus>=0){
      const mover=actors[focus]
      for(let k=0;k<=4;k++){
        const angle=mover.yaw+k*Math.PI/4
        const x=positioned(a,index,a===mover?angle:a.yaw??0,0,a===mover,1.41)
        const z=positioned(b,index,b===mover?angle:b.yaw??0,0,b===mover,1.41)
        record.checks.push({action:'reverse-'+k,hits:contacts(x,z)})
      }
    }
    checks.push(record)
  }
  return checks
}

// Compare against actual nearby instanced walls and screens. A camera over
// the actor keeps the near face of the wall in the scene.
export function wallCheck(scene,a,index,radius,point,direction,reverse){
  scene.update({position:point},point,0)
  const walls=[],matrix=new T.Matrix4()
  const h=elevation(point.x,point.z)
  for(const mesh of scene.root.children){
    if(!mesh.isInstancedMesh)continue
    if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox()
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix)
      const {elements:e}=matrix
      if(Math.abs(e[12]-point.x)>radius+12||Math.abs(e[14]-point.z)>radius+12)continue
      const box=mesh.geometry.boundingBox.clone().applyMatrix4(matrix)
      if(box.max.y<h+.1||box.min.x>point.x+radius||box.max.x<point.x-radius||
        box.min.z>point.z+radius||box.max.z<point.z-radius)continue
      walls.push({box,o:{geometry:mesh.geometry,matrixWorld:matrix.clone()},part:mesh.geometry.type})
    }
  }
  const out=[]
  if(!walls.length)return out
  const actor={...a,x:point.x,z:point.z}
  for(const k of reverse?[0,1,2,3,4]:[0,4]){
    const angle=direction+Math.PI*k/4
    for(const attack of [0,.5]){
      const model=positioned(actor,index,angle,attack,!attack,1.41)
      const hits=contacts(model,walls)
      if(hits.length)out.push({angle,attack,hits})
    }
  }
  return out
}

export function crossing(index,a,b,point,before,after){
  const mover={...a,x:point.x,z:point.z}
  const still=positioned(b,index,b.yaw??0,0,false,1.41)
  return [before,after].map((start,k)=>{
    const angle=yaw(start,point)
    const mesh=positioned(mover,index,angle,0,true,1.41)
    return {action:k?'return':'outbound',angle,hits:contacts(mesh,still)}
  })
}
