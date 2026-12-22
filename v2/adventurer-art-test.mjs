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
 p.on('console',e=>{if(e.type()==='error'&&/shader|WebGL/i.test(e.text()))errors.push(e.text().slice(0,520))})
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
  ['bank-high',.5,2.5,Math.PI,undefined,1.35,.443],
  ['bank-ultra',.5,2.5,Math.PI,undefined,1.35,.443],
  ['bank-angle',1.5,5.5,Math.PI*.24,undefined,1.5,.63],
  ['bank-back',3.5,2.5,0,undefined,1,.443],
  ['bank-low',.5,2.5,Math.PI,undefined,1.35,.443],
  ['market',-12.5,34.5,-1.04,undefined,1,.79],
  ['grove',.5,6.5,2.62,undefined,.88,.77],
  ['briar',1145.5,-88.5,Math.PI,undefined,1,.49],
  ['ledger',1382.5,-467.5,Math.PI,undefined,1,.49],
  ['briar-return',1145.5,-84.5,.29,undefined,1,.49],
  ['alderwatch',.5,2.5,Math.PI,undefined,2.12],
  ['outfit',.5,2.5,Math.PI-.37,undefined,2.15],
  ['terrace',209.5,-66.5,Math.PI,undefined,.91,.51],['cut',207.5,-55.5,1.05,undefined,1.32,.87],
  ['clearing',213.5,-55.5,1.13,undefined,.95,.35],['trail',210.5,-56.5,1.03,undefined,1.03,.44],
  ['trail-n',207.5,-51.5,0,undefined,1,.43],['trail-w',215.5,-58.5,Math.PI/2,undefined,1,.43],
  ['warden',6780.5,-204.5,0,4,1.63,.35],['wardens',6780.5,-207.5,1.61,4,1.44,.48],
  ['vault',8016.5,-113.5,1.32,7,1,.49],
  ['stag',1191.5,-300.5,0,undefined,1.3],['engineer',1549.5,-201.5,0,undefined,1.27],
  ['auditor',1502.5,-751.5,0,undefined,1.25],['eclipse',1196.5,-832.5,0,undefined,1.22]
 ]
 for(let [name,x,z,yaw,di,zoom=1,pitch=.49] of poses){
   if(process.env.ONLY&&!new RegExp(process.env.ONLY).test(name))continue
   const legal=di===undefined?mineWalkable:dungeonWalkable
   if(x>900&&!legal(x,z)){
     let near=[]
     for(let i=-13;i<=13;i++)for(let j=-13;j<=13;j++)if(legal(x+i,z+j))near.push([x+i,z+j,i*i+j*j])
     if(!near.length){console.log('no floor',name);continue}
     ;[x,z]=near.sort((a,b)=>a[2]-b[2])[0]
   }
   const gate=D[di]?.gates[0]
   const data=await p.evaluate(async({x,z,yaw,gate,di,preset,training,zoom,pitch,name})=>{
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
     if(name==='outfit'){
       Object.assign(g.hero.equipped,{weapon:'sword1',helm:'medHelm1',armor:'armor1',shield:'shield1',legs:'legs1',boots:'boots1'})
       g.stats()
     }
     if(name==='alderwatch'||name==='outfit')g.hero.yaw=Math.PI
     Object.assign(g.hero,{x,z,route:null,root:0})
     v.resetCamera();v.yaw=yaw;v.pitch=pitch;v.manualPitch=false;v.setZoom(zoom)
     if(v.setAdaptiveQuality&&v.adaptiveQuality)v.setAdaptiveQuality(false)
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
     const model=v.models.get(g.hero.id)
     if(!model?.humanRig||model.root.name!=='Alderwatch'||!model.root.visible)throw Error('human rig absent')
     const near=g.rivals.filter(a=>Math.hypot(x-a.x,z-a.z)<9).map(a=>[a.name,a.x,a.z,v.models.get(a.id)?.root.name])
     const chest=v.scene.getObjectByName('Alderwatch bank')
     const bank=chest?{visible:chest.visible,faces:chest.geometry.drawRange.count/3,fade:chest.material.transparent,click:v.hits.some(k=>k.kind==='bank')}:null
     const lens=v.renderer.domElement
     const screen={quality:v.quality,px:[lens.width,lens.height],fixed:v.adaptiveQuality===false,shadows:v.renderer.shadowMap.enabled,
       duplicate:!!document.querySelector('#opponent'),worldBars:document.querySelectorAll('#world .rival-life').length,
       playerCast:0,sky:v.ambient.intensity,sun:v.sun.intensity}
     model.root.traverseVisible(o=>{if(o.isMesh&&o.castShadow)screen.playerCast++})
     const gateHits=v.hits.filter(hit=>hit.kind==='gate'&&hit.gate?.id.startsWith('mine-out')).map(({id,l,r,t,b})=>({id,l,r,t,b}))
     const head=v.project(g.hero,2.3)
     return {screen,bank,gateHits,head,near,kit:g.hero.equipped,loc:model.root.position.toArray(),x:g.hero.x,z:g.hero.z,hp:g.hero.hp,calls,triangles,quality:v.quality,loot:document.getElementById('expedition-loot')?.innerText,cam:v.camera.position.toArray().map(n=>+n.toFixed(1)),gl:v.renderer.getContext().getError(),hits}
   },{x,z,yaw,gate,di,name,zoom,pitch,training:gate&&dungeonTraining(gate.minCombat),preset:name==='bank-low'||kind==='low'?'low':name==='bank-high'?'high':'ultra'})
   if(data.error){console.log(name,data);continue}
   assert.equal(data.gl,0);assert(data.calls>0)
   await p.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:94,timeout:165000})
   frames.push({name,...data})
   console.log(name,data.quality,data.triangles,data.cam,data.hp,JSON.stringify({screen:data.screen,bank:data.bank}))
   writeFileSync(out+'/results.json',JSON.stringify({revision,summary,frames,errors},null,2))
 }
 assert.deepEqual(errors,[])
 assert(frames.length)
 for(const row of frames){
   assert.equal(row.screen.duplicate,false)
   if(row.screen.fixed){
     assert.equal(row.screen.shadows,row.quality!=='low')
     assert(row.screen.playerCast>0)
   }
   if(row.name.startsWith('bank-')&&row.name!=='bank-angle'){
     assert(row.bank?.visible&&row.bank.faces>250&&row.bank.click,row.name)
     assert.equal(row.bank.fade,row.name==='bank-back',row.name)
   }
   if(row.name==='wardens')assert(row.screen.worldBars>0)
   if(['briar','ledger'].includes(row.name)){
     assert(row.gateHits.length,row.name)
     assert(!row.gateHits.some(h=>row.head.x>h.l&&row.head.x<h.r&&row.head.y>h.t&&row.head.y<h.b),row.name)
   }
 }
}finally{await browser.close()}
