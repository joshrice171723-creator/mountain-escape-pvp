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
 for(const key of (process.argv.length>2?process.argv.slice(2):['wolf','baby','twin','hydra','titan','dragon','nyra','selene','kaia'])){
  const id=await page.evaluate(key=>{
   const {game,view}=window.testGame
   const a=game.rivals.find(a=>(a.boss||a.dragonType||a.form)===key&&(key!=='wolf'||a.z< -100))
   const d=key==='dragon'?14:key==='titan'?9:key==='hydra'?8:5
   Object.assign(game.hero,{x:a.x+.9,z:a.z+d,yaw:Math.PI})
   Object.assign(view,{pitch:.48,yaw:0,zoom:1,framing:key==='dragon'?4.45:key==='titan'?2.38:key==='hydra'?1.55:1})
   a.yaw=0;a.attack=.1
   return a.id
  },key)
  if(['baby','twin','hydra','titan','dragon','nyra','kaia','selene','skeleton','giant'].includes(key))await page.waitForFunction(id=>window.testGame.view.models.get(id)?.root.userData.sculpt,id,{timeout:30000})
  await frame()
  if(key==='wolf'){
   const p=await page.evaluate(id=>{
    const {view}=window.testGame,h=view.hits.find(q=>q.id===id)
    if(view.pick({x:h.l-5,y:(h.t+h.b)/2})?.id!==id)throw Error('Edge missed')
    const b=view.renderer.domElement.getBoundingClientRect()
    return [b.left+(h.l+h.r)/2,b.top+(h.t+h.b)/2]
   },id)
   await page.mouse.move(...p);await frame()
   console.log(await page.evaluate(id=>{const {game,view:v}=window.testGame;return [v.renderer.domElement.style.cursor.slice(0,34),v.hover,v.pick(v.hover)?.id,id,game.canFight(game.rivals.find(a=>a.id===id))]},id))
   if(!await page.evaluate(()=>window.testGame.view.renderer.domElement.style.cursor.includes('image/svg')))errors.push('cursor')
  }
  await page.screenshot({path:'../wild-'+key+'.png'})
  console.log(key,'ok')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
