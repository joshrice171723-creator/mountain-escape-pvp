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
   if(g.online||g.testImmortal)throw Error('requires isolated normal Solo')
   return {pos:[g.hero.x,g.hero.z],quality:v.quality,kit:g.claimKit(),near:g.rivals.filter(r=>r.hp>0&&!r.npc&&Math.abs(r.x)<40&&Math.abs(r.z)<56).map(r=>[r.name,r.x,r.z,r.level]).slice(0,6)}
 })
 console.log('initial',summary)
 const poses=(kind==='compare'?[['terrace',209.5,-66.5,Math.PI,.91,.51],['cut',207.5,-55.5,1.05,1.32,.87],['from-clearing',213.5,-55.5,1.13,.95,.35],['approach',210.5,-56.5,1.03,1.03,.44]]:[
  ['low-crest',209.5,-66.5,Math.PI,.91,.51],['low-cut',207.5,-55.5,1.05,1.32,.87],
  ['ultra-supplies',.5,2.5,Math.PI,.91,.35,'ultra'],
  ['ultra-gate',.5,2.5,0,1,.443],
  ['ultra-iron',-6.5,-.5,0,1,.443],
  ['ultra-hunt',-16.5,-51.5,1.1,.87,.35],
  ['ultra-ridge',182.5,-54.5,1.25,.82,.31]
 ])
 for(const [name,x,z,yaw,zoom,pitch,preset] of poses){
   const data=await p.evaluate(async({x,z,yaw,zoom,pitch,preset})=>{
     const {game:g,view:v}=testGame
     Object.assign(g.hero,{x,z,route:null,root:0})
     v.resetCamera();v.yaw=yaw;v.pitch=pitch;v.setZoom(zoom)
     if(preset)v.setQuality(preset)
     for(let i=0;i<3;i++)await new Promise(resolve=>requestAnimationFrame(resolve))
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
     return {x:g.hero.x,z:g.hero.z,hp:g.hero.hp,calls,triangles,quality:v.quality,cam:v.camera.position.toArray().map(n=>+n.toFixed(1)),gl:v.renderer.getContext().getError(),hits}
   },{x,z,yaw,zoom,pitch,preset})
   assert.equal(data.gl,0);assert(data.calls>0)
   await p.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:94,timeout:165000})
   frames.push({name,...data})
   console.log(name,data.quality,data.triangles,data.cam,data.hp)
   writeFileSync(out+'/results.json',JSON.stringify({revision,summary,frames,errors},null,2))
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
