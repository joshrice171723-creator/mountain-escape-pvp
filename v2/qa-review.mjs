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
 await page.goto('http://127.0.0.1:43295/#'+(process.env.CHEST?'chest':'review'))
 await page.waitForSelector('#roster button',{timeout:12000})
 if(process.env.CHEST){
   await page.getByRole('heading',{name:'Basalt · compare'}).waitFor()
   await page.getByText('New chest',{exact:true}).waitFor()
   await page.waitForTimeout(650)
   await page.screenshot({path:'../base-metal-proof/arena.png'})
   for(const pose of ['Idle','Walk'])await page.getByRole('button',{name:pose,exact:true}).click()
   await page.waitForTimeout(400)
   await page.screenshot({path:'../base-metal-proof/arena-run.png'})
   await page.locator('#flip').click()
   await page.screenshot({path:'../base-metal-proof/arena-back.png'})
   await page.locator('#roster button',{hasText:'Basalt · new chest'}).click()
   await page.locator('#swing').click()
   await page.waitForTimeout(250)
   await page.screenshot({path:'../base-metal-proof/arena-attack.png'})
   assert.deepEqual(errors,[])
   console.log('Verified the Basalt comparison, movement and individual chest preview')
 }else if(process.env.PAIR){
   await page.locator('nav button',{hasText:'Armor'}).click()
   for(const [name,query] of [['versus','Dragonsteel vs Celestial'],['pair','Celestial · compare'],['local','Celestial · local'],['dragon','Dragonsteel · prototype']]){
     await page.locator('#roster button',{hasText:query}).click()
     if(name==='pair')await page.getByText(/Tencent chest, bow, cape/).waitFor({timeout:12000})
     await page.waitForTimeout(450)
     await page.screenshot({path:'../check-'+name+'.png'})
     await page.locator('#flip').click()
     await page.screenshot({path:'../check-'+name+'-back.png'})
     await page.locator('#flip').click()
     await page.locator('#pose').click()
     await page.locator('#pose').click()
     await page.locator('#swing').click()
     await page.screenshot({path:'../check-'+name+'-run.png'})
     await page.locator('#pose').click()
     for(const button of await page.locator('#fitSlots button').all())await button.click()
     await page.screenshot({path:'../check-'+name+'-off.png'})
   }
   await page.setViewportSize({width:390,height:844})
   await page.locator('#roster button',{hasText:'Celestial · compare'}).click()
   await page.screenshot({path:'../check-pair-mobile.png'})
   assert.deepEqual(errors,[])
   console.log('Comparison, equipment removal, rotation, running, attack and phone views passed')
 }else{
 for(const name of ['Enemies','Characters','Armor','Weapons','Capes','Abilities','Movement']){
   await page.locator('nav button',{hasText:name}).click()
   if(name==='Characters'){
     await page.locator('#roster button').nth(1).click()
     await page.locator('#pose').click()
     await page.locator('#pose').click()
     assert.equal(await page.locator('#pose').innerText(),'Run')
     await page.waitForTimeout(380)
     await page.screenshot({path:'../review-Standard.png'})
     await page.locator('#pose').click()
   }
   if(name==='Enemies')await page.locator('#filter').fill('sun giant')
   await page.waitForTimeout(430)
   console.log(name,await page.locator('#roster button').count(),await page.locator('h2').innerText())
   if(name==='Enemies'||name==='Armor')await page.screenshot({path:'../review-'+name+'.png'})
   if(name==='Armor'){
     await page.getByText(/Tencent chest, bow/).waitFor({timeout:10000})
     await page.waitForTimeout(360)
     await page.screenshot({path:'../review-fit.png'})
     if(process.env.FIT_CAPE){
       await page.getByText(/Tencent chest, bow, cape/).waitFor({timeout:8000})
       await page.locator('#flip').click()
       await page.screenshot({path:'../review-cape.png'})
       await page.locator('#flip').click()
     }
     for(const button of await page.locator('#fitSlots button').all())await button.click()
     await page.screenshot({path:'../review-off.png'})
     for(const button of await page.locator('#fitSlots button').all())await button.click()
     await page.locator('#pose').click()
     await page.locator('#swing').click()
     await page.screenshot({path:'../review-swing.png'})
   }
   await page.locator('#next').click()
   await page.locator('#swing').click()
   await page.waitForTimeout(140)
 }
 await page.locator('#scores button').nth(6).click()
 await page.locator('#queue').selectOption('redo')
 assert.equal(await page.locator('#roster button').count(),1)
 await page.locator('#scores button').nth(8).click()
 await page.locator('#queue').selectOption('good')
 assert.equal(await page.locator('#roster button').count(),1)
 await page.reload()
 await page.waitForSelector("#roster button")
 await page.locator('#queue').selectOption('good')
 assert.equal(await page.locator('#roster button').count(),1)
 await page.locator('#queue').selectOption('redo')
 assert.equal(await page.locator('#roster button').count(),0)
 assert.equal(await page.locator('#swing').isDisabled(),true)
 await page.locator('nav button',{hasText:'Enemies'}).click()
 await page.locator('#filter').fill('Vesper')
 await page.setViewportSize({width:390,height:844})
 await page.screenshot({path:'../review-phone.png'})
 assert.deepEqual(errors,[])
 }
}finally{await browser.close()}
