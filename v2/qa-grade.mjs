import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {ITEMS} from './game.js'
import {icon} from './icons.js'
import {makeActor} from './actors.js'
import {studioAssets} from './studio-assets.js'
import {registerModel} from './wear-art.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
process.chdir(new URL('.',import.meta.url).pathname.replace(/^\/(.:)/,'$1'))
const models=[],rows=[],groups=new Map()
for(const {id,name} of [...studioAssets,{id:'studio-outrider',name:'Outrider'}]){
 const file='studio/'+id+'.glb'
 if(!fs.existsSync(file)){models.push([name,'Pending',id]);continue}
 const b=fs.readFileSync(file),j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
 const primitives=j.meshes.flatMap(m=>m.primitives),n=primitives.reduce((s,p)=>s+j.accessors[p.indices??p.attributes.POSITION].count/3,0)
 const images=j.images?.length||0
 models.push([name,Math.round(n)+' triangles · '+images+' images · '+primitives.filter(p=>p.attributes.COLOR_0!=null).length+'/'+primitives.length+' primitives with vertex colors',id])
 if(!images&&/helm|cuirass|kiteshield|longsword|warbow|greataxe/.test(id))registerModel(id.slice(7),(await new GLTFLoader().parseAsync(Uint8Array.from(b).buffer,'')).scene)
}
const a=makeActor({trial:true})
function probe(equipped,style){
 a.update({equipped,style,armed:!!equipped.weapon,armored:!!equipped.armor})
 const hash=createHash('sha256'),names=[]
 a.root.traverseVisible(o=>{
 if(o.userData.model)names.push(o.userData.model)
 if(o.isMesh){for(const k of ['position','color']){const v=o.geometry.attributes[k]?.array;if(v)hash.update(v)}
 hash.update(JSON.stringify([o.material.color?.getHex(),o.scale.toArray()]))}
 })
 return [hash.digest('hex'),names.join(', ')]
}
const baselines={}
for(const [id,i] of Object.entries(ITEMS)){
 const svg=icon(i.icon),style=i.style||'melee'
 const r={id,...i,svg,status:'Inventory only'}
 if(!['ammo','bones','food','potion'].includes(i.slot)){
 const bare=baselines[style]??=probe({},style)[0]
 const [key,name]=probe({[i.slot]:id},style)
 r.status=key===bare?'Same as bare':name||'Changed'
 if(!groups.has(key))groups.set(key,[])
 groups.get(key).push(r)
 }
 rows.push(r)
}
a.dispose()
for(const group of groups.values())for(const r of group)r.shared=group.length
console.log(rows.length,rows.filter(r=>r.status==='Same as bare').map(r=>r.id).slice(0,20),models.slice(0,2),rows.filter(r=>r.shared>1).length)
fs.writeFileSync('../grade.json',JSON.stringify({models,rows}))
