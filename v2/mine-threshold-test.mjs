import assert from 'node:assert/strict'
import {MINE_GATES,mineComponent} from './mines.js'
import {threshold} from './mine-threshold.js'
import {frameMineExit,exitCutAway,exitLabelPoint} from './mine-cutaway.js'
import * as T from 'three'
for(const gate of MINE_GATES.filter(g=>g.id.startsWith('mine-out'))){
 const index=mineComponent(gate.x,gate.z)
 let cap=0,triangles=0,bad=0
 const hit=p=>{
   assert(p.every(Number.isFinite))
   if(mineComponent(p[0],p[2])!==index)bad++
   cap=Math.max(cap,p[1])
 }
 const api={
  tri(c,a,b,d){hit(a);hit(b);hit(d);triangles++},
  quad(c,a,b,d,e){hit(a);hit(b);hit(d);hit(e);triangles+=2},
  beam(c,a,b,w,d){hit(a);hit(b);cap=Math.max(cap,Math.max(a[1],b[1])+Math.max(w,d)/2);triangles+=12},
  box(c,x,y,z,w,h,d){hit([x,y+h/2,z]);triangles+=12},layer(){}
 }
 threshold(api,gate,index)
 console.log(gate.id,triangles,bad,cap.toFixed(3))
 assert(triangles>0&&bad===0&&cap<.31)
 if(gate.id==='mine-out-D')continue
 const group=new T.Group()
 const x=gate.x,z=gate.z
 group.position.set(x,0,z);group.add(new T.Group())
 const update=frameMineExit(group,gate),h={x,z:z+2}
 const eye=new T.Vector3(x,6,z-9)
 assert(update(h,eye),gate.id)
 assert(exitCutAway(gate,eye))
 assert(!exitCutAway(gate,eye.clone()))
 assert(!group.children[0].visible)
 assert(!update(h,eye.set(x,6,z+12)))
 assert(!exitCutAway(gate,eye))
 assert(group.children[0].visible)
 assert(!update(h,new T.Vector3(x+14,6,z+3)))
}
for(const [w,h] of [[1250,606],[844,390],[320,568]]){
 for(const y of [h*.5,34]){
   const tip=exitLabelPoint({x:w/2,y:y+22},{x:w/2,y},{x:w/2,y:y+55},w,h,102)
   assert(tip.y>=24&&tip.y<h&&(tip.y+10<y||tip.y-28>y+55))
 }
}
