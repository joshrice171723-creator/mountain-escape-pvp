import {dungeonTraining} from './dungeon-test-player.mjs'
import {DUNGEONS as D,dungeonWalkable} from './dungeons.js'
import {mineWalkable} from './mines.js'
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const [stage,out,kind='town']=process.argv.slice(2)
const revision=readFileSync(stage+'/private-build.txt','utf8').trim()
const html=readFileSync(stage+'/Solo.html','utf8')
assert(html.includes(revision))
mkdirSync(out,{recursive:true})
const tablet=kind==='tablet'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--mute-audio','--disable-dev-shm-usage']})
const errors=[],frames=[]
try{
 const p=await browser.newPage(tablet?{viewport:{width:1180,height:820},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPad; CPU OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1'}:{viewport:{width:1250,height:760}})
 p.on('pageerror',e=>{errors.push(e.message);console.log('page error',e.message.slice(0,240))})
 await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.fulfill({status:204}))
 await p.goto('http://127.0.0.1:43734/play?profile=normal#test',{waitUntil:'domcontentloaded',timeout:90000})
 await p.waitForFunction(()=>window.testGame?.view?.renderer.info.render.calls>0,null,{timeout:145000})
 console.log('ready',revision)

 const summary=await p.evaluate(()=>{
  const {game:g,view:v}=testGame
  const merchant=g.townMerchants.find(a=>a.id==='merchant')||g.merchant
  Object.assign(g.hero,{x:merchant.x,z:merchant.z})
  g.claimKit()
  if(g.online)throw Error('Solo only')
  return {kit:g.kitClaimed,quality:v.quality}
 })
 const poses=[
  ['briar',1145.5,-88.5,Math.PI],['wheelshaft',1382.5,-293.5,Math.PI],['wheel-bank',1389.5,-271.5,.5],
  ['ledger',1382.5,-467.5,Math.PI],['nightfall',1015.5,-797.5,Math.PI],
  ['briar-return',1145.5,-84.5,.29],['wheel-c',1272.5,-150.5,.12],
  ['night-return',1015.5,-793.5,.31],['ledger-return',1382.5,-462.5,.18],
  ['rift',5120.5,-30.5,0,0],['rift-pack',5116.5,-84.5,0,0],
  ['blackpine',6640.5,-199.5,-1.45,4],['blackpine-pack',6680.5,-204.5,-Math.PI/2,4],
  ['rift-high',5116.5,-84.5,.45,0],['blackpine-high',6680.5,-204.5,-Math.PI/2+.45,4],
  ['vault',8114.5,-88.5,1.3,7],['vault-pack',8016.5,-113.5,1.32,7],
  ['ashfall',8348.5,-184.5,1.55,8],['ashfall-pack',8324.5,-189.5,1.57,8]
 ]
 for(let [name,x,z,yaw,di] of poses){
   if(process.env.ONLY&&!new RegExp(process.env.ONLY).test(name))continue
   const legal=di===undefined?mineWalkable:dungeonWalkable
   if(!legal(x,z)){
     let near=[]
     for(let i=-13;i<=13;i++)for(let j=-13;j<=13;j++)if(legal(x+i,z+j))near.push([x+i,z+j,i*i+j*j])
     if(!near.length){console.log('no floor',name);continue}
     ;[x,z]=near.sort((a,b)=>a[2]-b[2])[0]
   }
   const gate=D[di]?.gates[0]
   const data=await p.evaluate(async({x,z,yaw,gate,di,preset,training})=>{
     const {game:g,view:v}=testGame
     if(g.run&&g.run.d.index!==di)g.restoreDungeonSurface()
     Object.assign(g.hero,{hp:g.hero.maxHp||g.hero.hp||10,root:0,route:null,immortal:true})
     g.combatTimer=0
     if(gate&&!g.run){
       Object.assign(g.levels,training.levels);Object.assign(g.skillXP,training.skillXP)
       if(di===8)g.fireKey=true
       g.stats()
       Object.assign(g.hero,{x:gate.x,z:gate.z})
       g.enterGate(gate.id)
       for(let j=0;j<25&&!g.run;j++)g.update(.12)
       if(!g.run)return {error:'gate',at:[g.hero.x,g.hero.z],hp:g.hero.hp}
     }
     g.target(null)
     Object.assign(g.hero,{x,z,route:null,root:0})
     v.resetCamera();v.yaw=yaw;v.pitch=.49;v.manualPitch=false;v.setZoom(1)
     if(preset&&v.quality!==preset)v.setQuality(preset)
     for(let i=0;i<5;i++)await new Promise(resolve=>requestAnimationFrame(resolve))
     const {calls,triangles}=v.renderer.info.render
     const objects=[]
     v.scene.traverseVisible(o=>{if(o.isMesh&&o.material?.visible&&!o.material.transparent&&o.geometry.drawRange.count&&o.geometry.boundingSphere)objects.push(o)})
     const hits=[]
     const probes=[[-.85,0],[0,0],[.15,-.08],[.28,.3],[-.6,.48],[0,.59],[.25,-.3],[0,-.3]]
     for(const [u,w] of probes){
       v.ray.setFromCamera({x:u,y:w},v.camera)
       const r=v.ray.intersectObjects(objects,false)[0]
       if(!r)continue
       const o=r.object
       hits.push({u,w,p:r.point.toArray().map(n=>+n.toFixed(2)),distance:+r.distance.toFixed(2),
         name:o.name||o.parent?.name,geo:o.geometry.type,mat:o.material.name||o.material.type,
         vtx:o.geometry.attributes.position.count,instanced:o.isInstancedMesh})
     }
     return {x:g.hero.x,z:g.hero.z,hp:g.hero.hp,calls,triangles,quality:v.quality,loot:document.getElementById('expedition-loot')?.innerText,cam:v.camera.position.toArray().map(n=>+n.toFixed(1)),gl:v.renderer.getContext().getError(),hits}
   },{x,z,yaw,gate,di,training:gate&&dungeonTraining(gate.minCombat),preset:kind==='low'?'low':'ultra'})
   if(data.error){console.log(name,data);continue}
   assert.equal(data.gl,0);assert(data.calls>0)
   await p.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:94,timeout:165000})
   frames.push({name,...data})
   console.log(name,data.quality,data.triangles,data.cam,data.hp)
   writeFileSync(out+'/results.json',JSON.stringify({revision,summary,frames,errors},null,2))
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
