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
 await page.goto('http://127.0.0.1:43295/#suits')
 await page.getByLabel('Armor material').selectOption('2')
 await page.getByLabel('Chest',{exact:true}).selectOption('chain')
 await page.waitForTimeout(1800)
 await page.screenshot({path:'../mail-preview.png'})
 await page.getByLabel('Chest',{exact:true}).selectOption('plate')
 await page.waitForTimeout(500)
 await page.screenshot({path:'../plate-preview.png'})
 for(const name of ['Abyssal','Infernal','Ancient','Celestial','Dragonsteel']){
   await page.locator('#roster button').filter({has:page.getByText(name,{exact:true})}).first().click({timeout:4500}).catch(()=>page.goto('http://127.0.0.1:43295/#set-'+name.toLowerCase()))
   await page.getByRole('heading',{name,exact:true}).waitFor({timeout:16000})
   await page.waitForTimeout(500)
   await page.screenshot({path:'../legend-'+name+'.png',clip:{x:470,y:150,width:340,height:400}})
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
