import {bevel,muscle} from './field-sculpt.js'
import {paintBeast} from './beast-material.js'
import {wildDrake} from './drake-sculpt.js'
import {blackpineKnight} from './blackpine-knight.js'
import {keepKit} from './blackpine-kit.js'
import {mineLooks} from './underground-art.js'
// The encounter remains authoritative for species, footprint, reach and movement.
// Model recipes use the authored labels shared by Solo and realm snapshots.
import * as T from 'three'
import {makeMonster} from './monsters.js'
import {gridSize,monsterScale} from './creature-size.js'

const courts=[
 ['moor',0x654caa,0x9bedff],['fire',0xa53520,0xffb338],['pine',0x397447,0xd4ee68],
 ['water',0x176985,0x67fff0],['clay',0x3a536a,0xffcc75],['frost',0x478ccb,0xbaffff],
 ['moor',0x522979,0xffa6ef],null,['fire',0x273950,0xe4f5ff]
]
const roles={
 'Thornwarden':'golem branch','Sluice Keeper':'giant key',
 'Kilnmaster Orr':'giant ember','Prism Warden':'binder shard',
 'Shardlings':'golem shard','Hollow scouts':'skeleton plume','Echo archers':'skeleton bow','Rift hounds':'wolf shard','Echo wisps':'spirit halo',
 'Coal mites':'spider shell','Cinder dogs':'wolf ember','Slag trolls':'giant shard','Kiln adepts':'binder sun','Cinderlings':'spirit ember',
 'Briar kits':'wolf ears','Thorn beetles':'spider shell','Bark guards':'golem branch','Nettle wolves':'wolf branch','Briar scouts':'skeleton branch',
 'Reed eels':'eel fin','Mill thieves':'skeleton plume','Lock keepers':'giant key','Mill eels':'eel crest',
 'Pine sentries':'golem branch','Bolt crews':'skeleton bow',
 'M1 Gaoler Tarn':'golem key','M2 Captain Vey':'skeleton plume',
 'Ice spiders':'spider shard','Frost skeletons':'skeleton shard','Glacier giants':'giant shard','Ice dragons':'wyrm shard ice',
 'M1 Rimehorn':'boar antler','M2 Pale Wyrm':'wyrm shard ice','M3 Glass Herald':'iceMage sun','Choir Matriarch':'iceMage fan',
 'Drowned ushers':'skeleton halo','Veil archers':'skeleton bow','Choir shades':'spirit choir','Court duelists':'skeleton shield',
 'M1 Cantor Iri':'binder halo','M2 Silent Judge':'golem scale','The Last Juror':'binder scale',
 'Ember husks':'skeleton ember','Hellhounds':'wolf ember','Pyre knights':'giant shield','Rune drakes':'wyrm halo fire',
 'M1 Coalmaw':'wolf ember','M2 Brass Widow':'spider crown','M3 Red Bishop':'binder sun','M4 Ash Regent':'giant standard','Crown of Cinders':'wyrm crown fire'
}
const accents=new Map()
// Leave room for the widest part of each animated stride or strike.
const reach={skeleton:.83,giant:.93,spider:.96,binder:.88,iceMage:.88,wyrm:.89,eel:.93}
const enamel=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.56,metalness:.22})
paintBeast(enamel,'steel',2,.74)
const shapes={
 gem:new T.OctahedronGeometry(.5),stone:muscle,
 bar:bevel,tip:new T.ConeGeometry(.5,1,6).toNonIndexed(),
 ring:new T.TorusGeometry(.5,.048,5,20).toNonIndexed()
}
// Bake the entire insignia into one vertex-coloured mesh shared by the pack.
function ornament(kind,role,base,light,elite,ashfall){
 const positions=[],colors=[],stamp=new T.Object3D(),v=new T.Vector3()
 const gold=ashfall?0xffcc78:0xedab54,ivory=0xffe8bb
 function add(shape,tint,x,y,z,w,h,d,rz=0,rx=0){
   const attr=shapes[shape].attributes.position,c=new T.Color(tint)
   stamp.position.set(x,y,z);stamp.scale.set(w,h,d);stamp.rotation.set(rx,0,rz);stamp.updateMatrix()
   for(let i=0;i<attr.count;i++){
     v.fromBufferAttribute(attr,i).applyMatrix4(stamp.matrix)
     positions.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b)
   }
 }
 if(typeof role==='function')role(add)
 const spine=kind==='wolf'||kind==='boar',bug=kind==='spider',wyrm=kind==='wyrm'
 const y=bug?1.02:spine?1.41:wyrm?1.65:1.91
 if(role==='shell')add('stone',base,0,.93,-.21,1.33,.8,1.33)
 if(role==='halo'||role==='sun'||role==='fan'||role==='scale'){
   add('ring',role==='scale'?gold:light,0,y+.08,-.38,1.53,1.53,1)
   for(let i=-3;i<=3;i++){
     const a=i*.42
     add('gem',i%2?gold:light,.83*Math.sin(a),y+.08+.83*Math.cos(a),-.38,.16,role==='sun'?.57:.27,.13,-a)
   }
 }
 if(role==='bow'){
   for(let i=-3;i<=3;i++){
     const a=i*.33
     add('bar',i%2?gold:base,-.6-.36*Math.cos(a),1.19+.85*Math.sin(a),.41,.1,.33,.11,-a*.54)
   }
   add('bar',ivory,-.74,1.19,.41,.018,1.62,.018)
 }
 if(role==='key'||role==='shield'){
   // Leave space for the curled fingers of the forward gauntlet.
   const z=kind==='giant'?.929:.59
   add('stone',gold,-.58,1.24,z,.96,1.34,.23)
   add('stone',base,-.58,1.24,z+.08,.79,1.15,.16)
   add('gem',light,-.58,1.24,z+.19,.33,.78,.13)
   if(kind==='giant')add('bar',gold,-.686,1.08,.788,.115,.324,.269)
   if(role==='key'){
     add('bar',gold,.89,1.28,.45,.13,2,.14)
     add('ring',gold,.89,2.51,.45,.64,.64,1)
     add('bar',gold,1.04,.52,.45,.39,.15,.14)
   }
 }
 if(role==='plume'||role==='standard'){
   for(let i=0;i<5;i++)add('gem',i%2?gold:base,0,2.34-i*.054,-.13*i,.25,.72,.31,0,-i*.21)
 }
 if(role==='scale')add('bar',gold,0,2.38,-.34,2.5,.09,.12)
 for(const s of [-1,1]){
   if(role==='standard'){
     add('bar',gold,s*.8,1.64,-.35,.07,2.48,.09,-s*.13)
     add('bar',base,s*.96,2.13,-.32,.58,1.17,.09,-s*.13)
     add('gem',gold,s*.96,2.17,-.24,.38,.8,.1)
   }
   if(role==='scale'){
     for(const offset of [-.18,.18])add('bar',gold,s*1.05+offset,1.98,-.33,.033,.8,.033,offset*.9)
     add('tip',gold,s*1.05,1.54,-.33,.67,.22,.6,Math.PI)
     add('gem',light,s*1.05,1.79,-.33,.23,.45,.23)
   }
   if(role==='fan')for(let j=0;j<6;j++){
     const a=.43+j*.28
     add('gem',j%2?light:base,s*1.06*Math.sin(a),1.66+1.06*Math.cos(a),-.47,.33,1.3,.19,-s*a)
   }
   if(role==='branch'||role==='antler'){
     const z=spine?.56:.05
     add('bar',gold,s*.54,y+.2,z,.115,1.05,.13,-s*.55)
     for(let j=0;j<3;j++)add('tip',role==='antler'?ivory:light,s*(.38+.19*j),y+.31+j*.14,z,.2,.53,.19,-s*j*.21)
   }
   if(role==='ears')add('stone',base,s*.31,y+.04,.63,.46,.53,.2,-s*.38)
   if(['shell','shard','ember','crown'].includes(role)){
     for(let i=0;i<3;i++)add('gem',i%2?light:base,s*(bug?.49:.35),y+.09-i*.08,.19-.29*i,.29,.78-i*.11,.32,-s*.45,-.56)
   }
   if(elite){
     add('gem',gold,s*.59,y-.19,.03,.54,.66,.59,-s*.42)
     add('gem',light,s*.59,y-.1,.31,.24,.38,.15)
   }
 }
 if(role==='crown'||role==='ember'){
   for(let j=-2;j<=2;j++)add('tip',j%2?light:gold,j*.19,y+.37,.34,.24,.94-.16*Math.abs(j),.26,-j*.24)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 return g
}

function fitted(a,kind,biome,artRole){
 const silver=a.card?.kind==='Silver'||['The Hollow Stag','The Last Engineer','The Auditor','The Eclipse'].includes(a.name)
 const model=makeMonster(kind,null,kind,biome,{artRole,eliteTier:silver?'Silver':a.eliteTier}),root=new T.Group()
 root.add(model.root)
 const scale=gridSize(a)/monsterScale(a)
 model.root.scale.setScalar(scale*({spirit:.531,eel:.469,rat:.462,candleRat:.468,gearRat:.468,viper:.471,emberMage:.532,miner:.544,stag:.39,giant:.417,golem:.397,wolf:.345,boar:.372,spider:.332,wraith:.614,iceMage:.52,binder:.52}[kind]??.575))
 if(a.name==='Frost skeletons')model.root.scale.multiplyScalar(.74)
 // Make silhouettes readable at chase-camera distance while keeping tile width.
 if(a.mineSlot||a.mineZone){
   if(kind==='miner'||kind==='wraith'){
     // The engineer's cap and the auditor's crown used to sit below the
     // hero's hairline. Leave the hand reach and step width unchanged.
     const lift=artRole==='engine'?1.61:artRole==='scales'?1.55:silver?1.26:1.14
     model.root.scale.y*=lift
   }
   // Keep the rack above the hero at one-tile contact. Preserve depth and
   // strike reach while opening the antlers within the cell.
   if(kind==='stag'){
     model.root.scale.x*=1.56
     model.root.scale.y*=1.72
   }
   // Keep the loaded pouch clear of adjacent ore at full extension.
   if(artRole==='sling')model.root.getObjectByName('sling').scale.setScalar(.78)
 }
 return {root,update:model.update,authored:true}
}
const keepModels=new Map()
function keepCreature(a){
 const artRole=a.name==='Bolt crews'?'crossbow':a.name==='M2 Captain Vey'?'bow':undefined
 const kind=artRole?'miner':a.name==='Cell rats'?'rat':'golem'
 const model=makeMonster(kind,null,kind,'clay',{artRole})
 let kit=keepModels.get(a.name)
 if(!kit){
   const pieces=Object.entries(keepKit[a.name]).map(([joint,draw])=>[joint,ornament(kind,draw)])
   kit={pieces}
   keepModels.set(a.name,kit)
 }
 for(const [joint,geometry] of kit.pieces){
   const mesh=new T.Mesh(geometry,enamel)
   mesh.name='Keep '+joint
   model.root.getObjectByName(joint).add(mesh)
 }
 if(!kit.width){
   const size=new T.Box3().setFromObject(model.root,true).getSize(new T.Vector3())
   kit.width=Math.max(size.x,size.z)
 }
 const root=new T.Group()
 root.add(model.root)
 model.root.scale.setScalar(gridSize(a)/monsterScale(a)*(kind==='rat'?.87:.91)/kit.width)
 if(artRole==='bow')model.root.scale.y*=1.16
 if(artRole==='crossbow'){model.root.scale.x*=.88;model.root.scale.z*=.88}
 return {root,update:model.update,authored:true}
}
export function dungeonCreature(a,index){
 if(index===4&&(a.name==='Iron wardens'||a.name==='Marshal Venn'))return blackpineKnight(a)
 if(index===4&&Object.hasOwn(keepKit,a.name))return keepCreature(a)
 if(a.name==='Thorn beetles')return fitted(a,'beetle','pine','thorn')
 if(a.name==='Coal mites')return fitted(a,'mite','fire')
 if(a.name==='Frost skeletons')return fitted(a,'iceMage','frost')
 if(a.name==='Slag trolls')return fitted(a,'miner','fire','rock')
 if(['Echo archers','Veil archers','Briar scouts','M2 Captain Vey','Bolt crews'].includes(a.name)){
   const biome=a.name==='Echo archers'?'water':courts[index]?.[0]??'pine'
   return fitted(a,'miner',biome,a.name==='Bolt crews'?'crossbow':'bow')
 }
 if(a.name==='Cell rats')return fitted(a,'rat','clay')
 if(a.name==='Foam vipers')return fitted(a,'viper','water')
 const palette=courts[index],recipe=Object.hasOwn(roles,a.name)&&roles[a.name]
 if(!palette||!recipe||a.form||a.boss||a.dragonType)return null
 const [biome,base,light]=palette,[kind,role,dragon]=recipe.split(' ')
 if(kind==='eel'||kind==='spirit')return fitted(a,kind,biome,role)
 const elite=a.species==='wyrm'||/^M[1-4] /.test(a.name)||a.kind==='Guardian'||a.kind==='Boss'
 const model=kind==='wyrm'?wildDrake(dragon||'rift',elite?'Gold':null):makeMonster(kind,dragon,kind,biome,{ashfall:index===8,artRole:a.name==='Hellhounds'?'hell':a.name==='M1 Coalmaw'?'coal':a.name==='M2 Brass Widow'?'widow':undefined})
 const rig=model.root
 const body=rig.getObjectByName('body')
 const key=index+'/'+a.name
 let detail=accents.get(key)
 if(!detail){
   const geometry=ornament(kind,role,base,light,elite,index===8)
   const mesh=new T.Mesh(geometry,enamel)
   body.add(mesh)
   const size=new T.Box3().setFromObject(rig,true).getSize(new T.Vector3())
   mesh.removeFromParent()
   detail={geometry,width:Math.max(size.x,size.z)}
   accents.set(key,detail)
 }
 const insignia=new T.Mesh(detail.geometry,enamel)
 body.add(insignia)
 // Wide scales and the ice fan determine the bounds of these two bosses.
 // Fill the silhouette inside them without moving the seal or the staff.
 if(a.name==='Choir Matriarch'||a.name==='The Last Juror'){
   const core=rig.getObjectByName('core'),head=rig.getObjectByName('head')
   core.scale.x*=1.32
   head.scale.x*=1.19
 }
 // The view applies the real actor scale on the wrapper each frame.
 const root=new T.Group()
 root.add(rig)
 const width=gridSize(a)*(elite?.96:kind==='spirit'?.68:.94)/monsterScale(a)
 const scale=width/detail.width
 const spacing=a.name==='Shardlings' ? .83 : a.name==='Ice spiders' ? .92 : 1
 const horizontal=scale*(reach[kind]??1)*spacing
 rig.scale.set(horizontal,Math.min(scale,elite?1.2:1.12),horizontal)
 return {root,update:model.update}
}

// Use the same actor identity in the field, underground and the Review Arena.
export function creatureArt(a,index){
 if(a.species==='wyrm'&&!a.boss&&!index){
   const family=a.dragonType??(a.form==='iceDragon'?'ice':a.form==='fireDragon'?'fire':'rift')
   return wildDrake(family,a.eliteTier)
 }
 if(Object.hasOwn(mineLooks,a.name)&&(a.mineSlot||a.mineZone||a.id?.toString().startsWith('mine-')))return fitted(a,...mineLooks[a.name])
 if(a.form==='skeleton'&&a.style==='magic'&&a.name?.startsWith('Ice Mage'))return fitted(a,'iceMage','frost')
 if(a.name==='Ember Mage'||(a.form==='skeleton'&&a.biome==='fire'&&a.style==='magic'))return fitted(a,'emberMage','fire')
 // Vault companions walk abreast on adjacent single cells. Their larger
 // counterparts elsewhere use the same models on wider footprints.
 if(a.kind==='Patrol'&&gridSize(a)===1){
   const fit={ashJackal:.48,vaultGuard:.56,oathMage:.82,sealThief:.93}[a.form]
   if(fit){
     const model=makeMonster(a.species,a.dragonType,a.form,a.biome,a),root=new T.Group()
     root.add(model.root)
     model.root.scale.set(fit,Math.min(1,fit*1.18),fit)
     return {root,update:model.update,authored:true}
   }
 }
 const encounter=dungeonCreature(a,index)
 if(encounter)return encounter
 // Clay normally loads a sword-bearing guard. Keep the bow, string and draw
 // animation together only when the actor actually uses ranged combat.
 if(a.form==='skeleton'&&/^The Bell Archer(?: Guard)?$/.test(a.name)){
   if(a.style==='melee')return makeMonster(a.species,a.dragonType,a.form,a.biome,{...a,name:'Bone Guard'})
   if(a.style==='ranged'){
     const model=makeMonster('miner',null,'miner',a.biome,{artRole:'bow',eliteTier:a.eliteTier})
     return {...model,authored:true}
   }
 }
 // The loaded sculpt replaces this local rig only when available.
 if(a.form==='skeleton'&&a.style==='ranged')return makeMonster('miner',null,'miner',a.biome,{artRole:'bow',eliteTier:a.eliteTier})
 if(a.form==='skeleton'&&a.style==='magic')return makeMonster('binder',null,'binder',a.biome,a)
 return makeMonster(a.species,a.dragonType,a.form,a.biome,a)
}
