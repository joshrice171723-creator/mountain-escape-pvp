import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,rm} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir=await mkdtemp('../appearance-test-')
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,RIFTMARCH_PORT:'43251',RIFTMARCH_DATA:dir,RIFTMARCH_PRACTICE:'off'},stdio:['ignore','pipe','inherit']})
let browser
try{
 await once(server.stdout,'data')
 browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--mute-audio']})
 const page=await browser.newPage({viewport:{width:800,height:640}})
 page.setDefaultTimeout(60000)
 page.on('pageerror',e=>console.error(e.message))
 await page.goto('http://127.0.0.1:43251/#appearance',{timeout:90000})
 await page.waitForSelector('#face-editor canvas')
 await page.getByText('Female',{exact:true}).click()
 await page.getByLabel('Hair style',{exact:true}).fill('4')
 await page.getByLabel('Skin tone',{exact:true}).fill('3')
 await page.locator('#face-editor').screenshot({path:'../face-preview.png'})
 await page.getByText('Apply look',{exact:true}).click()
 await page.waitForFunction(()=>!document.querySelector('#face-editor').open)
 await page.evaluate(()=>localStorage.removeItem('riftmarch.face.hero'))
 await page.reload({timeout:90000})
 await page.waitForSelector('#face-editor canvas')
 assert.equal(await page.getByLabel('Hair style',{exact:true}).inputValue(),'4')
 await page.getByLabel('Hair style',{exact:true}).fill('1')
 await page.locator('#face-editor footer button').nth(1).click()
 await page.locator('#portrait').click({timeout:10000})
 assert.equal(await page.getByLabel('Hair style',{exact:true}).inputValue(),'4')
 console.log('Preview, server persistence, Cancel and portrait passed')
}finally{await browser?.close();server.kill();await once(server,'exit');await rm(dir,{recursive:true,force:true})}
