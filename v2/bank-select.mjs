import {pilotPonds,pilotGround,pilotTravel,pilotClear,pilotTrees,pilotLanes,pilotWet,pilotRiver,shortcuts} from './pilot-ground.js'
import data from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {writeFileSync} from 'node:fs'
const zones=[...data.districts,pilot.districts[5]],sites=[],lines=[]
for(const l of pilotLanes){
 const p=l.points_XZY
 for(let i=1;i<p.length;i++)lines.push([p[i-1],p[i],l.width/2+2.35])
}
const near=(x,z,[a,b,w])=>{
 const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)))
 return (x-a[0]-dx*t)**2+(z-a[1]-dz*t)**2<w*w
}
for(let j=0;j<44;j++){
 const candidates=[]
 for(let k=0;k<24;k++)for(const side of [-1,1]){
  const z=-20-j*25-k,r=pilotRiver(z),x=+(r.x+side*(r.radius+2.3+(k%4)*.5)).toFixed(2)
  if(pilotWet(x,z,1)||pilotTrees.some(t=>t.biome!=="willow"&&Math.hypot(t.x-x,t.z-z)<6.5)||sites.some(t=>Math.hypot(t.x-x,t.z-z)<17))continue
  if(lines.some(p=>near(x,z,p))||shortcuts.some(t=>t.shortcut_XZY.some(([a,b])=>Math.hypot(x-a,z-b)<6)))continue
  if(zones.some(d=>d.survey.spawns.some(p=>Math.hypot(p.x-x,p.z-z)<6)||d.survey.construction.structures.some(({bounds_XZ:[w,n,e,s]})=>x>w-5&&x<e+5&&z>n-5&&z<s+5)))continue
  const y=pilotGround(x,z)
  if(y>r.y+7||Math.abs(pilotTravel(x,z)-y)>.05)continue
  let grade=0
  for(let i=0;i<8;i++){
   const a=x+1.1*Math.cos(i*Math.PI/4),b=z+1.1*Math.sin(i*Math.PI/4)
   grade=Math.max(grade,Math.abs(y-pilotGround(a,b)))
   if(!pilotClear(x,z,a,b)&&!pilotTrees.some(t=>t.biome==="willow"&&t.x===x&&t.z===z))grade=100
  }
  if(grade>.98)continue
  const district=zones.find(d=>{const [w,n,e,s]=d.bounds_XZ;return x>=w&&x<e&&z>=n&&z<s})
  if(!district)continue
  candidates.push({cost:grade+y*.14+(side===(j%2?1:-1)?.18:0)+.02*(k%4),tree:{name:'RW'+String(j+1).padStart(2,'0'),district:district.district,x,z,biome:'willow',radius:4+.25*(j%4),height_target:8.5+(j*7%13)/4,yaw:side>0?3.14159:0}})
 }
 if(candidates.length)sites.push(candidates.sort((a,b)=>a.cost-b.cost)[0].tree)
}

console.log('River:',sites.length)
for(const pond of pilotPonds){
 const count=pond.width_X+pond.depth_Z>=34?3:2
 const options=[]
 for(let i=0;i<96;i++)for(const spread of [2.25,3.25,4.75,6]){
  const a=i*Math.PI/48,x=+(pond.x+(pond.width_X/2+spread)*Math.cos(a)).toFixed(2),z=+(pond.z+(pond.depth_Z/2+spread)*Math.sin(a)).toFixed(2)
  if(z<(pond.clip_min_Z??-1120)||z>(pond.clip_max_Z??0)||pilotWet(x,z,1))continue
  if(lines.some(p=>near(x,z,p))||shortcuts.some(t=>t.shortcut_XZY.some(([a,b])=>Math.hypot(x-a,z-b)<5)))continue
  if(pilotTrees.some(t=>t.biome!=='willow'&&Math.hypot(t.x-x,t.z-z)<5))continue
  if(zones.some(d=>d.survey.spawns.some(p=>Math.hypot(p.x-x,p.z-z)<4)||d.survey.construction.structures.some(({bounds_XZ:[w,n,e,s]})=>x>w-4&&x<e+4&&z>n-4&&z<s+4)))continue
  const district=zones.find(d=>{const [w,n,e,s]=d.bounds_XZ;return x>=w&&x<e&&z>=n&&z<s})
  if(!district)continue
  const y=pilotGround(x,z)
  if(Math.abs(y-pond.water_Y)>6||Math.abs(pilotTravel(x,z)-y)>.08)continue
  let grade=0
  for(let k=0;k<6;k++){
   const u=x+Math.cos(k*Math.PI/3),v=z+Math.sin(k*Math.PI/3)
   grade=Math.max(grade,Math.abs(y-pilotGround(u,v)))
   if(!pilotClear(x,z,u,v)&&!pilotTrees.some(t=>t.biome==='willow'&&t.x===x&&t.z===z))grade=100
  }
  if(grade>1.1)continue
  options.push({cost:spread+.85*grade+.35*Math.abs(y-pond.water_Y)+.68*Math.sin(i*7+pond.x),x,z,district:district.district,yaw:+Math.atan2(pond.z-z,pond.x-x).toFixed(4)})
 }
 options.sort((a,b)=>a.cost-b.cost)
 let placed=0
 for(const {x,z,district,yaw} of options){
  if(sites.some(t=>Math.hypot(t.x-x,t.z-z)<8.8))continue
  sites.push({name:pond.name+'W'+(placed+1),district,x,z,biome:'willow',radius:3.5+.25*(sites.length%5),height_target:8+.25*(sites.length*7%13),yaw})
  if(++placed===count)break
 }
 if(!placed)console.log('Missing',pond.name)
}
console.log('Total',sites.length)

writeFileSync('willow-sites.js','// Bank trees use identical anchors for the renderer, minimap and server.\nexport const willows=[\n'+sites.map(t=>'  '+JSON.stringify(t)).join(',\n')+'\n]\n')
