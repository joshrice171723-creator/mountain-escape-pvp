import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const page=await browser.newPage({viewport:{width:1060,height:680}})
 const errors=[]
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('Using local monster'))errors.push(m.text().slice(-200))})
 // Use the offline simulation on an intercepted origin, without contacting a saved realm.
 const html=await readFile(resolve(process.env.RIFT_TEST_OUTPUT||'../../outputs','Riftmarch.html'),'utf8')
 const offline=html.replace('location.protocol==="file:"&&["#test"','true&&["#test"')
 assert.notEqual(offline.length,html.length)
 await page.route('**/*',r=>{
  const path=new URL(r.request().url()).pathname
  if(path==='/')return r.fulfill({contentType:'text/html',body:offline})
  if(/^\/studio\/studio-[a-z]+\.glb$/.test(path))return r.fulfill({contentType:'model/gltf-binary',path:resolve('.'+path)})
  return r.abort()
 })
 await page.goto('http://127.0.0.1:43295/#test')
 await page.waitForFunction(()=>window.testGame?.view!=null)
 const frame=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
 await page.evaluate(()=>{window.testGame.game.update=()=>{}})
 const loaded=new Set()
 page.on('response',r=>{if(r.ok()&&r.url().endsWith('.glb'))loaded.add(r.url().split('/').pop())})
 for(const [weapon,tier,angle,quality] of [['sword',3,0,'ultra'],['bow',5,0,'high'],['greataxe',8,0,'ultra'],['sword',11,Math.PI,'ultra']]){
  await page.evaluate(([weapon,tier,angle,quality])=>{
   const {game,view}=window.testGame
   const h=game.hero
   view.setQuality(quality)
   Object.assign(h,{x:9,z:19,yaw:angle,armed:true,armored:true,tier,style:weapon==='bow'?'ranged':'melee',inactive:[],equipped:{weapon:weapon+tier,helm:'helm'+tier,armor:'plate'+tier,cape:'cape'+tier,...(weapon==='sword'?{shield:'shield'+tier}:{})}})
   Object.assign(view,{pitch:.32,yaw:0,zoom:2.1})
  },[weapon,tier,angle,quality])
  await frame();await frame();await frame()
  console.log(weapon,await page.evaluate(()=>{const {game,view}=testGame;return view.models.get(game.hero.id).root.children.filter(c=>c.isSkinnedMesh).map(m=>m.skeleton.bones.map(b=>b.userData.model).filter(Boolean))}))
  await page.screenshot({path:'../wear-'+tier+'.png',clip:{x:328,y:120,width:404,height:500}})
 }
 console.log([...loaded])
 assert.deepEqual(errors,[])
}finally{await browser.close()}
