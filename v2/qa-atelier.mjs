import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:960,height:670}})
 const errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e)})
 await page.goto(pathToFileURL(process.argv[2]||'../../outputs/Riftmarch-Atelier.html').href)
 const buttons=page.locator('nav button')
 for(let i=0;i<await buttons.count();i++){
  const b=buttons.nth(i)
  await b.click()
  await page.waitForFunction(label=>document.querySelector('h1').textContent===label,await b.textContent())
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#file').click()])
  const key=download.suggestedFilename()
  assert.ok((await readFile(await download.path())).equals(await readFile((key.startsWith('studio-')?'studio/':'../samples/')+key)))
  await page.screenshot({path:'../atelier-'+i+'.png'})
 }
 await page.locator('#spin').click()
 await page.waitForTimeout(200)
 await page.locator('#spin').click()
 await page.locator('#reset').click()
 await page.setViewportSize({width:390,height:844})
 await buttons.nth(0).click()
 await page.waitForTimeout(350)
 await page.screenshot({path:'../atelier-phone.png'})
 assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
 assert.equal(errors.length,0)
 console.log('All viewer checks passed')
}finally{await browser.close()}
