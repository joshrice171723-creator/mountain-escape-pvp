import {floors} from './mine-floor.js'
import {writeFileSync} from 'node:fs'
const rows=[],names=['Briar','Wheelshaft','Deep Ledger','Nightfall']
for(const [m,{rings}] of floors.entries()){
 let n=0
 for(const [r,ring] of rings.entries()){
 let spacing=0
 ring.forEach(([x,z],i)=>{
 const [a,b]=ring[(i+1)%ring.length],l=Math.hypot(a-x,b-z)
 if((spacing+=l)<17)return
 spacing=0
 const id='BWDN'[m]+String(++n).padStart(3,'0')
 const old={x,z,dx:(a-x)/l,dz:(b-z)/l}
 rows.push([id,names[m],r,i,x,z,old.dx,old.dz])
 })
 }
}
writeFileSync('Mine-before.csv','ID,Mine,Ring,Vertex,X,Z,DirectionX,DirectionZ\n'+rows.map(row=>row.join(',')).join('\n')+'\n')
import {fitMineFrame} from './mine-frame.js'
const used=new Map()
const after=rows.map(([id,name,r,i,x,z])=>{
 const ring=floors[names.indexOf(name)].rings[r]
 if(!used.has(ring))used.set(ring,new Set())
 const f=fitMineFrame(ring,i,used.get(ring))
 const [a,b]=ring[f.j],[c,d]=ring[(f.j+1)%ring.length]
 for(const s of [-1.48,-1.17,0,1.17,1.48]){
   const u=f.x+s*f.scale*f.dx,v=f.z+s*f.scale*f.dz
   if(Math.abs(Math.hypot(u-a,v-b)+Math.hypot(u-c,v-d)-Math.hypot(c-a,d-b))>1e-7)throw Error(id)
 }
 return [id,name,r,i,x,z,f.scale<.5?'Wall lamp':f.scale<1?'Recenter + narrow':'Recenter',f.x,f.z,f.dx,f.dz,f.scale,f.j]
})
writeFileSync('Mine-after.csv','ID,Mine,Ring,OldVertex,OldX,OldZ,Action,X,Z,DirectionX,DirectionZ,WidthRatio,Facet\n'+after.map(row=>row.join(',')).join('\n')+'\n')
for(const name of names)console.log(name,after.filter(r=>r[1]===name&&r[11]<1&&r[11]>=.5).length)
console.log(names.map(n=>after.filter(r=>r[1]===n&&r[11]<.5).length))
console.log('min',Math.min(...after.map(r=>r[11])))
for(const a of after)for(const b of after)if(a[0]<b[0]&&Math.hypot(a[7]-b[7],a[8]-b[8])<1.5*(a[11]+b[11]))console.log(a[0],b[0])
