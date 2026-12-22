import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const baseline=process.argv.includes('baseline')
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const page=await browser.newPage({viewport:{width:880,height:540}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(/Shader Error|VALIDATE_STATUS|GL_INVALID|WebGLProgram|failed to compile/i.test(m.text()))errors.push(m.text().slice(-700))})
 await page.goto(new URL(baseline?'../pre-landscape.html#test':'../../outputs/Riftmarch.html#test',import.meta.url).href,{timeout:90000})
 await page.waitForFunction(()=>window.testGame!=null)
 const cases=[['gate',0,2,.36,'low'],['bridge',-7,-24,.45,'high'],['moor',-91,-392,.34,'medium'],['snow',-118,-964,.34,'low'],['sky',325,-95,.42,'high'],['mine',500,-21,.35,'low'],['rift',700,-21,.37,'high'],['town',0,28,.39,'ultra']]
 for(const [name,x,z,pitch,q] of cases){
 const stats=await page.evaluate(async({x,z,pitch,q})=>{
 const {game,view}=testGame;Object.assign(game.hero,{x,z,immortal:true});view.setQuality(q);view.resetCamera();
 if(x===0&&z===2){
   view.setQuality('ultra');view.setQuality('high')
   view.update(.016,[])
   if(!view.scene.children.some(m=>m.userData.classicTree&&m.visible))throw Error('Missing town trees on High')
   view.setQuality(q)
 }view.zoom=.65;view.pitch=pitch
 game.rivals.length=0;game.weather='Clear'
 for(let n=0;n<5;n++)await new Promise(requestAnimationFrame)
 const {calls,triangles}=view.renderer.info.render
 return {calls,triangles}
 },{x,z,pitch,q})
 console.log(name,stats)
 if(!baseline&&name==='bridge'){
   await page.evaluate(()=>{
     const {game,view}=testGame, {x,z}=game.hero
     view.regularStrike({style:'magic',x,z,spell:'Spark',type:'hit'},game.hero,{x:x+2,z:z-4})
     view.sigils.update(.22,'high')
     view.renderer.render(view.scene,view.camera)
   })
   await page.screenshot({path:'../land-spell.png'})
 }
 if(!baseline)await page.screenshot({path:'../land-'+name+'.png'})
 }
 assert.deepEqual([...new Set(errors)],[])
}finally{await browser.close()}
