import {willows} from './willow-sites.js'
import {pilotPonds,pilotGround,pilotTravel,pilotClear,pilotTrees,pilotLanes,pilotWet,pilotRiver,shortcuts} from './pilot-ground.js'
import data from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {writeFileSync} from 'node:fs'
const zones=[...data.districts,pilot.districts[5]],sites=[],lines=[]
for(const l of pilotLanes){
 const p=l.points_XZY
 for(let i=1;i<p.length;i++)lines.push([p[i-1],p[i],l.width/2+1.1])
}
const near=(x,z,[a,b,w])=>{
 const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)))
 return (x-a[0]-dx*t)**2+(z-a[1]-dz*t)**2<w*w
}
sites.push(...willows)
for(const pond of pilotPonds){
 if(sites.some(t=>t.name.startsWith(pond.name+"W")))continue
 const count=1
 const options=[]
 for(let i=0;i<96;i++)for(const spread of [1.45,2.2,3,4,5,6,7,8,9,10]){
  const a=i*Math.PI/48,x=+(pond.x+(pond.width_X/2+spread)*Math.cos(a)).toFixed(2),z=+(pond.z+(pond.depth_Z/2+spread)*Math.sin(a)).toFixed(2)
  if(z<(pond.clip_min_Z??-1120)||z>(pond.clip_max_Z??0)||pilotWet(x,z,1))continue
  if(lines.some(p=>near(x,z,p))||shortcuts.some(t=>t.shortcut_XZY.some(([a,b])=>Math.hypot(x-a,z-b)<5)))continue
  if(pilotTrees.some(t=>t.biome!=='willow'&&Math.hypot(t.x-x,t.z-z)<3.1))continue
  if(zones.some(d=>d.survey.spawns.some(p=>Math.hypot(p.x-x,p.z-z)<3)||d.survey.construction.structures.some(({bounds_XZ:[w,n,e,s]})=>x>w-1.5&&x<e+1.5&&z>n-1.5&&z<s+1.5)))continue
  const district=zones.find(d=>{const [w,n,e,s]=d.bounds_XZ;return x>=w&&x<e&&z>=n&&z<s})
  if(!district)continue
  const y=pilotGround(x,z)
  if(Math.abs(y-pond.water_Y)>15||Math.abs(pilotTravel(x,z)-y)>.08)continue
  let grade=0
  for(let k=0;k<6;k++){
   const u=x+.45*Math.cos(k*Math.PI/3),v=z+.45*Math.sin(k*Math.PI/3)
   grade=Math.max(grade,Math.abs(y-pilotGround(u,v)))
   
  }
  if(grade>.95)continue
  options.push({cost:spread+.85*grade+.35*Math.abs(y-pond.water_Y)+.68*Math.sin(i*7+pond.x),x,z,district:district.district,yaw:+Math.atan2(pond.z-z,pond.x-x).toFixed(4)})
 }
 options.sort((a,b)=>a.cost-b.cost)
 let placed=0
 for(const {x,z,district,yaw} of options){
  if(sites.some(t=>Math.hypot(t.x-x,t.z-z)<8.8))continue
  sites.push({name:pond.name+'W'+(placed+1),district,x,z,biome:'willow',radius:2.8,height_target:6.3,yaw})
  if(++placed===count)break
 }
 if(!placed)console.log("Missing",pond.name,pond.x,pond.z,pond.width_X,pond.depth_Z)
}
console.log('Total',sites.length)

writeFileSync('willow-sites.js','// Bank trees use identical anchors for the renderer, minimap and server.\nexport const willows=[\n'+sites.map(t=>'  '+JSON.stringify(t)).join(',\n')+'\n]\n')
