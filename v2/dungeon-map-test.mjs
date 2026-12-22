import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync} from 'node:fs'
const source=`
import {drawMap,mapPoint,travelPoint,frame} from './map.js'
import {DUNGEONS,dungeonFloor} from './dungeons.js'
window.test=()=>{
 const c=document.createElement('canvas'),mini=document.createElement('canvas')
 c.width=c.height=610;mini.width=mini.height=164
 c.getBoundingClientRect=()=>({width:610,height:610,left:0,top:0})
 const results=[]
 for(const d of DUNGEONS)for(const floor of new Set(d.tiles.map(t=>t.floor))){
   const actors=d.spawns.filter(a=>a.floor===floor)
   const hero={...actors[0],hp:10,yaw:0,id:'hero'}
   const target=actors.at(-1)
   const g={hero,rivals:[],visibleLoot:[],travelers:[],nearbyIds:new Set(),sameParty:()=>false,online:true,underground:{graves:[]}}
   const render=()=>{drawMap(c,g,null,true);return c.toDataURL()}
   const empty=render(),f=frame(g,true,c)
   const check=(b,s)=>{if(!b)throw new Error(d.name+' floor '+floor+' '+s)}
   for(const a of actors)check(f.X(a.x)>0&&f.X(a.x)<610&&f.Y(a.z)>0&&f.Y(a.z)<610,'actor clipped')
   const x=f.X(hero.x),y=f.Y(hero.z)
   const p=travelPoint(c,x,y)
   check(p&&Math.hypot(hero.x-p.x,hero.z-p.z)<.001,'travel transform '+JSON.stringify([hero.x,hero.z,p]))
   for(const gate of d.gates.filter(g=>g.floor===floor)){
     const q=mapPoint(c,f.X(gate.x),f.Y(gate.z),g,null,true)
     check(q&&q.x===gate.x&&q.z===gate.z,'gate '+gate.id)
   }
   const b={local:true,...target,owner:true,name:'Recovery',floor,expires:Date.now()+600000}
   g.underground.graves=[{...b,floor:floor+1},{...b,local:false},{...b,expires:0}]
   const other=d.spawns.find(a=>a.floor!==floor)
   if(other){
     g.rivals=[{...other,hp:10}];g.mapMarkers=g.rivals;g.visibleLoot=g.rivals
     check(!mapPoint(c,f.X(other.x),f.Y(other.z),g,null,true),'cross-floor click')
   }
   check(render()===empty,'hidden grave or enemy visible')
   g.underground.graves=[b]
   check(render()!==empty,'missing grave')
   if(other){
     g.hero={...hero,x:other.x,z:other.z}
     const crossed=render()
     g.underground.graves=[]
     check(crossed===render(),'grave visible after crossing')
     g.hero=hero
     check(render()===empty,'wrong floor after return')
     g.underground.graves=[b]
     check(render()!==empty,'grave hidden after return')
   }
   g.rivals=actors.map((a,id)=>({...a,id,hp:10}))
   drawMap(mini,g,null)
   results.push({index:d.index,floor,actors:actors.length,image:render()})
 }
 return results
}`
const bundle=await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false,define:{__STUDIO_FILES__:'[]'},plugins:[{name:'frame',setup(build){build.onLoad({filter:/\/map\.js$/},a=>({contents:readFileSync(a.path,'utf8')+'\nexport {frame}'}))}}]})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-dev-shm-usage']})
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.error(e.message))
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 const rows=await page.evaluate(()=>window.test())
 for(const row of rows){
  writeFileSync('../audit/map-'+row.index+'-'+row.floor+'.png',Buffer.from(row.image.split(',')[1],'base64'))
  delete row.image
 }
 writeFileSync('../audit/dungeon-map.json',JSON.stringify(rows))
 console.log(rows.length,'floors',rows.reduce((s,r)=>s+r.actors,0),'actors, gate clicks, travel, hidden and visible graves passed')
}finally{await browser.close()}
