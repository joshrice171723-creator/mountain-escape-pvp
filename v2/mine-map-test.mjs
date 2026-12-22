import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync} from 'node:fs'
const source=`
import {drawMap,mapPoint,travelPoint,frame} from './map.js'
import {MINE_GATES} from './mines.js'
window.test=()=>{
 const c=document.createElement('canvas')
 c.width=c.height=610
 c.getBoundingClientRect=()=>({width:610,height:610,left:0,top:0})
 let count=0
 for(const gate of MINE_GATES.filter(t=>t.id.startsWith('mine-out'))){
  const hero={...gate,hp:10,yaw:0,id:'hero'}
  const g={hero,rivals:[],visibleLoot:[],travelers:[],nearbyIds:new Set(),sameParty:()=>false,online:true,underground:{graves:[]}}
  drawMap(c,g,null,true)
  const f=frame(g,true,c),p=travelPoint(c,f.X(hero.x+2),f.Y(hero.z))
  if(!p||Math.hypot(p.x-hero.x-2,p.z-hero.z)>.01)throw Error(gate.name)
  count++
 }
 return count
}
`
const bundle=await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false,define:{__STUDIO_FILES__:'[]'},plugins:[{name:'frame',setup(build){build.onLoad({filter:/\/map\.js$/},a=>({contents:readFileSync(a.path,'utf8')+'\nexport {frame}'}))}}]})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-dev-shm-usage']})
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.error(e.message))
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 const rows=await page.evaluate(()=>window.test())
 console.log(rows,'mine map clicks passed')
}finally{await browser.close()}
