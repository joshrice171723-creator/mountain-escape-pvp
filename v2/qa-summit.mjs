import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const page=await browser.newPage({viewport:{width:1060,height:680}})
 const errors=[]
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 await page.goto(new URL('../../outputs/Riftmarch.html#test',import.meta.url).href,{timeout:90000})
 await page.waitForFunction(()=>window.testGame!=null)
 for(const z of [-4,-48,-93,-115]){
 await page.evaluate(z=>{const {view,game}=testGame; Object.assign(game.hero,{x:z===-115?340:325,z});view.resetCamera();view.zoom=z===-4?.32:z===-115?1:.74;view.pitch=.55},z)
 await page.waitForTimeout(1200)
 await page.screenshot({path:'../crest'+z+'.png'})
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
