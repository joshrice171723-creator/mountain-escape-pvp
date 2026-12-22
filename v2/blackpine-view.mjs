import {capture} from './dungeon-proof.mjs'
import {DUNGEONS} from './dungeons.js'
import {Realm} from './realm.js'
import {mkdirSync} from 'node:fs'
const dir='../graphics/blackpine'
mkdirSync(dir,{recursive:true})
const d=DUNGEONS[4],r=new Realm().dungeons.createRun(d,null,new Set(['art']),'look')
const shots=['Pine sentries','Cell rats','Iron wardens','Bolt crews','M1 Gaoler Tarn','M2 Captain Vey','Marshal Venn'].map((name,i)=>{
 const a=r.monsters.find(b=>b.name===name),on=r.monsters.filter(b=>b.floor===a.floor)
 const target=[a.x,a.z],hero=[a.x+2.5,a.z+2]
 const toPublic=b=>Object.fromEntries(['id','name','x','z','hp','maxHp','level','style','form','species','variant','biome','gridFootprint','boss','dragonType','equipped','kind'].map(k=>[k,b[k]]))
 const nearby=on.filter(b=>Math.hypot(b.x-a.x,b.z-a.z)<14).map(toPublic)
 const modes=[{mode:'Pack',nearby,homes:on.map(b=>[b.x,b.z])},{mode:'Single',nearby:[toPublic(a)],homes:[target]}]
 return {title:name,index:4,group:a.encounterId,target,hero,modes,rooms:d.tiles.filter(t=>t.floor===a.floor).map(t=>[t.x,t.z,t.w,t.d]),file:i+'.jpg'}
})
await capture(shots.filter((_,i)=>[0,5,6].includes(i)),dir,(name,v)=>console.log(name,v[0].views.map(t=>t.triangles)))
