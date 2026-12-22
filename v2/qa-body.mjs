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
 await page.goto('http://127.0.0.1:43295/#basebody',{timeout:90000})
 await page.locator('#stage.baseBody').waitFor({timeout:30000})
 await page.waitForTimeout(800)
 await page.screenshot({path:'../body-final.png'})
 await page.getByLabel('Character model',{exact:true}).selectOption('both')
 for(let k=0;k<12;k++){
   await page.getByLabel('Armor set',{exact:true}).selectOption(String(k))
   const weapon=page.locator('#tierPicker select').first(),shield=page.locator('#tierPicker select').last()
   assert.equal(await page.locator('#pairLabels').isVisible(),true)
   const tier=[1,2,4,5,6,3,7,8,9,10,11,12][k]
   assert.ok(await weapon.locator('option[value="sword'+tier+'"]').count())
   if(k===1){
     await weapon.selectOption('greatSword2')
     assert.ok(await shield.isDisabled())
     await page.locator('#tierPicker select').first().selectOption('hatchet2')
     await page.locator('#tierPicker select').last().selectOption('roundShield2')
   }
   if(k===0||k===4||k===8)await page.locator('#pose').click()
   if(k===11||k===10||k===7)await page.locator('#swing').click()
   await page.waitForTimeout(240)
   if([0,1,7,10,11].includes(k))await page.screenshot({path:'../fit'+k+'.png'})
 }
 await page.getByLabel('Character model',{exact:true}).selectOption('compact')
 await page.waitForTimeout(350)
 await page.getByLabel('Character model',{exact:true}).selectOption('alder')
 await page.waitForTimeout(350)
 assert.equal(await page.locator('#roster button').count(),12)
 await page.locator('#fitSlots button').first().click()
 await page.locator('#roster button').first().click()
 assert.equal(await page.locator('#fitSlots button').first().getAttribute('aria-pressed'),'false')
 for(const key of ['helm','armor','shield','gloves','legs','boots','studio','sets']){
   await page.locator('#armorCategory').selectOption(key)
   assert.ok(await page.locator('#roster button').count())
 }
 console.log('Alderwatch preview',errors)
 assert.equal(errors.length,0)
}finally{await browser.close()}
