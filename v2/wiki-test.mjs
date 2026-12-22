import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'})
try{
const page=await browser.newPage()
await page.goto(new URL('../../../ex/work/test15/Riftmarch-Wiki.html',import.meta.url).href)
for(const width of [1280,390]){
 await page.setViewportSize({width,height:820})
 for(const term of ['Prayer','Smithing','bones','zzzmissing']){
 await page.fill('input',term)
 const n=await page.locator('tbody tr:visible').count()
 assert.equal(n>0,term!=='zzzmissing')
 console.log(width,term,n)
 }
 await page.fill('input','')
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.getByRole('button',{name:'Monsters',exact:true}).click()
 assert.equal(await page.locator('section:visible').count(),1)
 await page.getByRole('button',{name:'Everything'}).click()
}
}finally{await browser.close()}
