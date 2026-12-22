import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const src=`
import {Scene,PerspectiveCamera,Vector3,Raycaster} from 'three'
import {View} from './view.js'
import {mountShortcuts} from './pilot-shortcuts.js'
import {Game} from './game.js'
import {activeCourse,circuits,arenaTiers,platformY,courseHeight,deckAt,courseStep} from './circuits.js'
import {elevation} from './passes.js'
import {cursorForAction} from './action-cursors.js'
import {fieldTiers} from './field-courses.js'
import {fieldSurface} from './field-motion.js'
import {agilityThreshold} from './district-agility.js'
import {shortcuts,ascents,mountainRoutes} from './pilot-ground.js'
import {cloudCrossings} from './district-cloud.js'
import {shortcutLanding} from './grid-links.js'
const g=new Game({server:true}),h=g.hero
g.iceMember=true;g.fireKey=true;g.actors=[h];g.rivals=[]
const canvas=document.querySelector('canvas'),cam=new PerspectiveCamera(48,1.5,.1,500)
const v=Object.assign(Object.create(View.prototype),{game:g,scene:new Scene(),hits:[],renderer:{domElement:canvas},camera:cam,w:900,h:600,time:1,container:document.body,ray:new Raycaster(),walkSurfaces:[]})
v.bind(canvas)
v.walkAt=()=>window.miss=true
const ui=mountShortcuts(g,v)
const rows=[]
for(const c of [...fieldTiers,...circuits.filter(c=>!c.field&&c.id!=='yard'),...arenaTiers]){
 for(let i=0;i<c.points.length;i++)for(const safe of i===c.branch?[false,true]:[false]){
   const a=c.points[i],b=c.landings[i],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||1
   const rope=c.types[i].startsWith('rope'),y=deckAt(c,i)??elevation(a.x,a.z)
   const x=(a.x+b.x)/2-(safe?1.5*dz/d:0),z=rope?112.5:(a.z+b.z)/2+(safe?1.5*dx/d:0)
   const mid=rope?(platformY(y)+platformY(deckAt(c,i+1)))/2:(deckAt(c,i)??elevation(x,z))+courseHeight(c,i,.5)+(safe?.18:c.branch===i?.46:.82)
   const contact=c.field&&fieldSurface(c.items[i],c.types[i]==='dismount'?0:.5,safe?1.75:0,elevation)
   rows.push({c,i,a,b,safe,y:deckAt(c,i),id:'lap:'+c.id+':'+i+(safe?':safe':''),pos:contact?[contact.x,contact.y+.25,contact.z]:[x,mid,z]})
 }
}
const routes=[...new Map([...shortcuts,...ascents,...mountainRoutes,...cloudCrossings].map(r=>[r.id,r])).values()]
for(const r of routes)for(const side of r.direction==='Both'?[0,1]:[0]){
 const a=shortcutLanding(...r.shortcut_XZY[side]),b=shortcutLanding(...r.shortcut_XZY[1-side])
 const [x,z,y]=r.travel_XZY[Math.floor(r.travel_XZY.length/2)]
 rows.push({r,id:r.id,a,b,pos:[x,y+(r.kind==="zipline"?2.2:0),z],side})
}
window.count=rows.length
window.prepare=(n,angle=0)=>{
 const {a,c,i,id,pos,y,safe,r,side}=rows[n]
 g.circuit=c&&i?{key:c.id,index:i,tier:c.level}:null
 g.shortcut=g.goal=null;g.agilityLevel=c?.level??99;g.agilityXP=agilityThreshold(g.agilityLevel)
 Object.assign(h,{x:a.x,z:a.z,hp:50,root:0,upper:false,dead:0})
 delete h.shortcutY;delete h.galleryY;delete h.logPose
 if(c?.field&&i)h.shortcutY=elevation(a.x,a.z)+c.items[i].a.height
 if(y)h.galleryY=y
 if(c?.types[i]==='drop')h.shortcutY=platformY(y)
 const target=new Vector3(...pos)
 cam.position.copy(target).add(angle?(id==='CS44'?new Vector3(6,12,-4):new Vector3(-7,7,8)):new Vector3(3,11,7))
 cam.lookAt(target);cam.updateMatrixWorld()
 v.hover=null;ui.update(performance.now()+500)
 window.miss=false
 return [id,c?.level,side]
}
window.check=()=>{
 ui.update(performance.now()+650)
 return [document.body.dataset.shortcutHover,canvas.style.cursor===cursorForAction('agility'),getComputedStyle(canvas).cursor.startsWith('url(')&&document.body.innerText.includes('Agility ')]
}
window.finish=n=>{
 const {b,id,c}=rows[n],actual=g.shortcut?.id,poses=[]
 const old=Math.random;Math.random=()=>.999
 try{for(let k=0;g.shortcut&&k<150;k++){
  g.tick(.6,false);if(g.shortcut)poses.push(h.logPose||'walk')
 }}finally{Math.random=old}
 return [actual,Math.hypot(h.x-b.x,h.z-b.z)<.01,[...new Set(poses)],window.miss,g.events.slice(-2).map(e=>e.text).join(' ')]
}
`
const result=await build({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,write:false,format:'iife',loader:{'.glb':'dataurl','.png':'dataurl','.jpg':'dataurl','.webp':'dataurl','.svg':'dataurl'},define:{__STUDIO_FILES__:'[]',__REVIEW_MOBS__:'[]'}})
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-dev-shm-usage']})
try{
const p=await b.newPage({viewport:{width:900,height:600}})
p.on('pageerror',e=>console.log('ERROR',e.message.slice(0,150)))
await p.route('http://localhost/',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0"><canvas width="900" height="600"></canvas>'}))
await p.goto('http://localhost/')
await p.addScriptTag({content:result.outputFiles[0].text})
const count=await p.evaluate(()=>window.count)
assert(count>60)
let ok=0,edge=0,menus=0
for(let n=0;n<count;n++){
 const [id,level,side]=await p.evaluate(([n,a])=>prepare(n,a),[n,Number(process.env.ANGLE||0)])
 const hover=[]
 for(const [x,y] of [[437,300],[463,300],[450,287],[450,313],[450,300]]){
  await p.mouse.move(x,y)
  const [hit,style,url]=await p.evaluate(()=>check())
  hover.push(hit===id&&style&&url?'ok':hit||'-')
 }
 edge+=hover.slice(0,4).filter(x=>x==='ok').length
 await p.mouse.click(450,300,{button:'right'})
 const menu=await p.evaluate(()=>{const el=document.querySelector(':popover-open');if(!el)return [];const rows=[...el.querySelectorAll('button')].map(x=>x.textContent);el.hidePopover();return rows})
 if(menu.includes('Examine')&&menu.includes('Walk here'))menus++
 await p.mouse.click(450,300)
 const [actual,land,poses,miss,msg]=await p.evaluate(n=>finish(n),n)
 const pass=actual===id&&land&&poses.length>0&&!poses.includes('walk')&&hover.at(-1)==='ok'
 if(pass)ok++
 console.log(pass?'PASS':'FAIL',id,level??side,hover.join('/'),actual,land,poses.join(','),menu.length,pass?'':msg)
}
console.log({count,ok,edge,totalEdges:count*4,menus})
assert.equal(edge,count*4);assert.equal(ok,count);assert.equal(menus,count)
}finally{await b.close()}
