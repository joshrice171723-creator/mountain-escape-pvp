import {DungeonRuns} from './dungeon-runs.js'
import {DUNGEONS} from './dungeons.js'
import {combatDistance} from './combat-grid.js'
import {gridSweep} from './navigation.js'
import {writeFileSync} from 'node:fs'
import {clearance} from './dungeon-pose-clearance.mjs'
// Maximum attack radii for the 39 movers whose meshes touched a wall in the pose audit.
const radius={
  "M12Q-1-G2#5": 1.4477430456062252,
  "M12Q-1-G3#4": 1.2424662589745057,
  "M12Q-1-G4#4": 1.0854613530337776,
  "M12Q-1-G6#1": 1.0965541080072891,
  "M12Q-1-G9#1": 1.0854613530337773,
  "M12S-1-G2#6": 1.0854613530337773,
  "M12S-1-G4#5": 1.2501871957445618,
  "M12S-1-G5#5": 0.9317884833871479,
  "M12S-1-G9#1": 1.2501871957445618,
  "M12O-1-G2#5": 1.348032869060795,
  "M12O-1-G3#4": 1.3211495277196255,
  "M12P-1-G3#4": 1.3275125014577893,
  "M12P-1-G4#4": 0.9667140722616917,
  "M12P-1-G5#5": 1.0911198174222203,
  "M12P-1-G9#1": 0.9667140722616917,
  "M12R-2-G1#4": 1.338658714347464,
  "M12R-2-G2#5": 1.32480528043436,
  "M12R-2-G5#1": 1.338658714347464,
  "M12R-3-G1#4": 1.338658714347464,
  "M12U-1-G6#1": 0.9681137461825723,
  "M12U-1-G11#1": 0.9681137461825723,
  "M12U-2-G1#4": 1.3282921531675562,
  "M12U-3-G4#1": 0.9681137461825723,
  "M12U-3-G6#1": 1.0885230503560306,
  "M12T-1-G1#8": 1.2551374981809644,
  "M12T-1-G9#1": 0.9317884833871477,
  "M12T-1-G11#1": 1.2551374981809644,
  "M12T-2-G1#5": 0.9317884833871477,
  "M12T-2-G2#4": 1.351590821454625,
  "M12T-2-G6#1": 0.9317884833871479,
  "M12T-2-G11#1": 1.351590821454625,
  "M12V-1-G9#1": 1.4924116352979093,
  "M12V-1-G10#1": 1.0854613530337773,
  "M12V-2-G1#5": 1.3248052804343595,
  "M12V-2-G11#1": 1.3248052804343595,
  "M12V-2-G14#1": 1.4924116352979093,
  "M12V-3-G1#4": 0.9681137461825723,
  "M12V-3-G7#1": 1.0854613530337773,
  "M12V-3-G9#1": 0.9681137461825723
}
const rs=new DungeonRuns({solo:true,players:new Map()},(id,name,x,z,hp)=>({id,name,x,z,hp,maxHp:hp}))
const corrections={}
for(const d of DUNGEONS){
 const r=rs.createRun(d,null,new Set(),'r')
 for(const f of new Set(r.monsters.map(a=>a.floor))){
 const actors=r.monsters.filter(a=>a.floor===f)
 const reserved=[...actors]
 const tiles=d.tiles.filter(t=>t.floor===f)
 for(const a of actors.filter(a=>a.card.motion)){
 const [[x,z],[u,v]]=a.card.motion.route
 const dx=u-x,dz=v-z,n=Math.max(Math.abs(dx),Math.abs(dz))
 const solutions=[]
 const reach=radius[a.encounterId+'#'+a.slot]
 const gaps=new Map()
 function hasRoom(p){
   if(!reach)return true
   const key=p.x+','+p.z
   if(!gaps.has(key))gaps.set(key,clearance(p,tiles))
   return gaps.get(key)>=reach+.001
 }
 const validate=(path)=>{
   for(const [j,p]of path.entries()){
     const last=path[j-1]??a
     if(!hasRoom(p)||!gridSweep(a,last.x,last.z,p.x,p.z)||reserved.some(b=>b.id!==a.id&&combatDistance(b,p)<1))return false
   }
   return true
 }
 const ray=(u,v,n)=>Array.from({length:n},(_,j)=>({...a,x:a.x+Math.round(u*(j+1)/n),z:a.z+Math.round(v*(j+1)/n)}))
 if(validate(ray(dx,dz,n))){reserved.push(...ray(dx,dz,n));continue}
 // Keep the authored travel time. Search bent routes when every straight ray fails.
 {
   const k=n
   for(let u=-k;u<=k;u++)for(let v=-k;v<=k;v++){
     if(Math.max(Math.abs(u),Math.abs(v))!==k)continue
     const path=ray(u,v,k)
     if(validate(path))solutions.push({score:Math.hypot(dx-u,dz-v),path,u,v})
   }
 }
 if(!solutions.length){
   const queue=[[]],seen=new Set([a.x+','+a.z])
   for(const path of queue){
     const last=path.at(-1)??a
     if(path.length===n){solutions.push({path,score:Math.hypot(last.x-a.x-dx,last.z-a.z-dz)});continue}
     for(const [du,dv] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
       const p={...a,x:last.x+du,z:last.z+dv}
       if(seen.has(p.x+','+p.z))continue
       if(!hasRoom(p)||!gridSweep(a,last.x,last.z,p.x,p.z)||reserved.some(b=>b.id!==a.id&&combatDistance(b,p)<1))continue
       seen.add(p.x+','+p.z)
       queue.push([...path,p])
     }
   }
 }
 const solution=solutions.sort((a,b)=>a.score-b.score)[0]
 if(!solution)throw new Error('Blocked patrol '+a.encounterId+' '+a.slot)
 const {path}=solution
 corrections[a.encounterId+'-'+a.slot]=path.map(p=>[p.x-a.x,p.z-a.z])
 reserved.push(...path)
 }
 }
}
console.log('routes',Object.keys(corrections).length,'lengths',Object.values(corrections).map(p=>p.length))
writeFileSync('dungeon-patrols.js','// Swept center offsets around staggered homes, indexed by encounter and slot.\nexport default {\n'+Object.entries(corrections).map(([id,path])=>'  '+JSON.stringify(id)+':'+JSON.stringify(path)).join(',\n')+'\n}\n')
