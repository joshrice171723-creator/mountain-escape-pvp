import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {DUNGEONS,prepareDungeons,dungeonWalkable} from './dungeons.js'
prepareDungeons()
const [stage='../graphics/blackpine-stage',dir='../graphics/blackpine']=process.argv.slice(2)
mkdirSync(dir,{recursive:true})
const revision=readFileSync(stage+'/private-build.txt','utf8').trim()
const html=readFileSync(stage+'/Solo.html','utf8')
assert(html.includes(revision))
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--mute-audio','--disable-dev-shm-usage']})
const errors=[],frames=[]
try{
 const page=await browser.newPage({viewport:{width:1280,height:768}})
 page.on('pageerror',e=>{errors.push(e.message);console.log('page error',e.message.slice(0,240))})
 await page.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.fulfill({status:204}))
 await page.goto('http://127.0.0.1:43734/play?profile=dev#test',{waitUntil:'domcontentloaded',timeout:90000})
 await page.waitForFunction(()=>window.testGame?.view?.renderer.info.render.calls>0,null,{timeout:85000})
 console.log('ready',revision)
 const status=await page.evaluate(p=>{
   const {game:g,view:v}=testGame
   if(g.online)throw Error('requires isolated Solo')
   Object.assign(g.hero,{x:p.x,z:p.z,root:0})
   g.combatTimer=0
   const start=g.worldTick??0,backlog=g.debtMs??0
   const queued=g.enterGate(p.id)
   const due=g.pendingInput?.find(c=>c.op==='enterGate')?.at
   if(!queued||!Number.isInteger(due)||due<=start||g.run)throw Error('gate was not queued')
   // A slow frame can leave several rounds outstanding. One pump advances at most three.
   for(let i=0;i<100&&!g.run&&(g.worldTick??0)<due;i++)g.update(i===0 ? .6 : 0)
   return {queued,start,backlog,due,tick:g.worldTick,gate:g.hero.returnGate,x:g.hero.x,z:g.hero.z,run:g.run?.d?.index,foes:g.rivals.length,quality:v.quality}
 },DUNGEONS[4].gates[0])
 console.log('entered',status)
 assert.equal(status.tick,status.due)
 assert.equal(status.run,4)
 const gate=DUNGEONS[4].gates[0]
 assert.equal(status.gate,gate.id)
 assert(Math.hypot(status.x-gate.toX,status.z-gate.toZ)<.8)
 assert(status.foes>0)
 const positions=[['arrival',status.x,status.z,0,1],['fork',6640,-213,0,1],['threshold',6636,-241,.28,1.12],['sentries',6640,-252,0,1]]
 for(const [name,x,z,yaw,zoom] of positions){
   assert(dungeonWalkable(x,z),name+' blocked')
   const stats=await page.evaluate(async({x,z,yaw,zoom})=>{
     const {game:g,view:v}=testGame
     Object.assign(g.hero,{x,z,route:null})
     v.resetCamera();v.yaw=yaw;v.setZoom(zoom)
     const wait=()=>new Promise(resolve=>requestAnimationFrame(resolve))
     for(let i=0;i<4;i++)await wait()
     const {calls,triangles}=v.renderer.info.render
     return {x:g.hero.x,z:g.hero.z,hp:g.hero.hp,run:g.run?.d?.index,calls,triangles,cam:v.camera.position.toArray().map(n=>+n.toFixed(1)),gl:v.renderer.getContext().getError()}
   },{x,z,yaw,zoom})
   console.log(name,stats)
   assert.equal(stats.run,4);assert.equal(stats.gl,0);assert(stats.calls>0&&stats.hp>0)
   assert(Math.hypot(stats.x-x,stats.z-z)<.8)
   await page.screenshot({path:dir+'/solo-'+name+'.jpg',type:'jpeg',quality:91,timeout:60000})
   frames.push({name,...stats})
 }
 assert.deepEqual(errors,[])
 writeFileSync(dir+'/solo-captures.json',JSON.stringify({revision,status,frames,errors},null,2))
}finally{await browser.close()}
