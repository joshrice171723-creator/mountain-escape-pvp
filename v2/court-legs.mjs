import {pilotLanes,pilotBlocked,pilotTravel,pilotClear,pilotTrees} from './pilot-ground.js'
for(const l of pilotLanes.filter(l=>l.districtId==='11'&&!l.climb)){
 const p=l.points_XZY
 for(let i=1;i<p.length;i++)for(const k of [-.5,0,.5]){
 const [x,z]=p[i-1],[u,v]=p[i],d=Math.hypot(u-x,v-z),dx=k*l.width*(v-z)/d,dz=k*l.width*(x-u)/d
 if(pilotClear(x+dx,z+dz,u+dx,v+dz))continue
 let h=pilotTravel(x+dx,z+dz)
 for(let j=0;j<=Math.ceil(d*6);j++){
 const t=j/Math.ceil(d*6),a=x+dx+t*(u-x),b=z+dz+t*(v-z),y=pilotTravel(a,b)
 if(pilotBlocked(a,b)||Math.abs(h-y)>.19){
 console.log(l.name,k,a.toFixed(2),b.toFixed(2),pilotBlocked(a,b),h.toFixed(2),y.toFixed(2),pilotTrees.find(t=>Math.hypot(a-t.x,b-t.z)<1)?.name)
 break}h=y
 }
 }}
