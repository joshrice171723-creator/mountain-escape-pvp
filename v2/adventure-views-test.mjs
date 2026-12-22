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
 const poses=kind==='tusk'?[
    ['south',205.5,-56.5,Math.PI/2,1,.5],
    ['east',207.5,-55.5,1.05,1.32,.87],
    ['crown',209.5,-66.5,Math.PI,.91,.51],
    ['slope',211.5,-56.5,1.57,.86,1.10],
    ['bank',3.5,2.5,0,1,.443,true],
    ['gate',.5,2.5,0,1,.443,false]
  ]:tablet?[['tablet',.5,2.5,0,1,.443],['iron-tablet',-6.5,-.5,0,1,.443]]:[
   ['west-iron',-6.5,-.5,0,1,.443],
   ['bank-behind',3.5,2.5,0,1,.443,true],
   ['bank-front',3.5,2.5,Math.PI,1,.443,false],
   ['bank-default',.5,2.5,0,1,.443,false],
   ['iron-high',-6.5,-.5,.15,1,.87],
   ['iron-top',-6.5,-.5,0,.85,1.48],
   ['town-return',.5,-5.5,Math.PI,.88,.32],
   ['summit',182.5,-54.5,0,.91,.55],
   ['summit-path',205.5,-56.5,Math.PI/2,1,.5]]
 for(const [name,x,z,yaw,zoom,pitch,fade] of poses){
   const data=await p.evaluate(async({x,z,yaw,zoom,pitch})=>{
     const {game:g,view:v}=testGame
     Object.assign(g.hero,{x,z,route:null,root:0})
     v.resetCamera();v.yaw=yaw;v.pitch=pitch;v.setZoom(zoom)
     for(let i=0;i<3;i++)await new Promise(resolve=>requestAnimationFrame(resolve))
     const {calls,triangles}=v.renderer.info.render,coffer=v.scene.getObjectByName('Alderwatch bank')
     return {x:g.hero.x,z:g.hero.z,hp:g.hero.hp,calls,triangles,touch:document.documentElement.classList.contains('touch-play'),bankLabel:[...v.tags.values()].some(e=>e.textContent==='Bank'),cam:v.camera.position.toArray().map(n=>+n.toFixed(1)),fade:coffer?.material.transparent,gl:v.renderer.getContext().getError()}
   },{x,z,yaw,zoom,pitch})
   assert.equal(data.gl,0);assert(data.calls>0)
   await p.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:93,timeout:95000})
   console.log(name,JSON.stringify(data))
   frames.push({name,expectFade:fade,...data})
 }
 writeFileSync(out+'/results.json',JSON.stringify({revision,summary,frames,errors},null,2))
 assert.deepEqual(errors,[])
 for(const row of frames){
   if(typeof row.expectFade==='boolean')assert.equal(row.fade,row.expectFade,row.name)
   if(row.x>195)assert(!row.bankLabel,row.name+' shows remote bank')
   assert.equal(row.touch,tablet,row.name+' HUD')
 }
}finally{await browser.close()}
