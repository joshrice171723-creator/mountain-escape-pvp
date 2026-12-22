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
 await page.route('**/*',r=>{
   const path=new URL(r.request().url()).pathname
   if(path==='/')return r.fulfill({contentType:'text/html',body:html})
   if(path==='/review-fit/list')return r.fulfill({json:['armor','weapon',...(process.env.FIT_CAPE?['cape']:[])]})
   if(path.startsWith('/review-fit/'))return r.fulfill({path:resolve('../tencent/staged/studio-celestial'+path.split('/').pop()),contentType:'model/gltf-binary'})
   if(path==='/review-sun.glb')return r.fulfill({path:resolve('../tencent/staged/studio-sungiant.glb'),contentType:'model/gltf-binary'})
   if(path==='/review-ratings')return r.fulfill({json:[]})
   if(path==='/review-character')return r.fulfill({json:{equipped:{weapon:'sword2',armor:'plate2'},armed:true,armored:true}})
   if(path.startsWith('/studio/')&& !/(dragonsteel|abyssal|infernal|celestial|ancient)/.test(path))return r.fulfill({path:resolve('.'+path),contentType:'model/gltf-binary'})
   return r.fulfill({body:'pending'})
 })
 await page.goto('http://127.0.0.1:43295/#set-dragonsteel-compare')
 await page.getByText('New · Ruby',{exact:true}).waitFor({timeout:12000})
 await page.waitForTimeout(700)
 await page.getByText('Aura \u00b7 On',{exact:true}).click()
 const canvas=page.locator('#stage canvas'),box=await canvas.boundingBox()
 const x=box.x+box.width*.32,y=box.y+box.height*.5
 for(const mode of ['idle','run']){
   if(mode==='run'){
     await page.getByLabel('Movement speed').selectOption('1')
     await page.locator('#pose').click()
     await page.locator('#pose').click()
     await page.waitForTimeout(550)
   }
   await page.getByLabel('Movement speed').selectOption('0')
   await page.mouse.move(x,y)
   await page.mouse.down()
   for(let i=0;i<8;i++){
     await page.mouse.move(x+Math.round(i*Math.PI/.06),y)
     await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
     await page.screenshot({clip:{x:666,y:198,width:342,height:353},path:'../dragon-proof/grade-'+mode+i+'.png'})
   }
   await page.mouse.up()
   await page.mouse.move(x+367,y)
   await page.mouse.down()
   await page.mouse.move(x+419,y)
   await page.mouse.up()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
