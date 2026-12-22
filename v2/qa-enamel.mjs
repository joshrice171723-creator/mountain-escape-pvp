import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir=await mkdtemp('../qa-tester-')
await writeFile(dir+'/test-player.txt','p1')
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,RIFTMARCH_DATA:dir,RIFTMARCH_PORT:'43237'},stdio:['ignore','pipe','inherit']})
let browser
try{
  await once(server.stdout,'data')
  browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--mute-audio']})
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  page.setDefaultTimeout(16000)
  const errors=[]
  page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  await page.goto('http://127.0.0.1:43237/#test')
  await page.locator('#test-shop-open').waitFor()
  await page.keyboard.press('y')
  const box=page.locator('#test-shop')
  await box.waitFor()
  await page.screenshot({path:'../enamel.png'})
  await page.keyboard.press('Escape')
  await page.locator('#graphics').click()
  await page.screenshot({path:'../options.png'})
  console.log(errors)
}catch(e){const p=browser?.contexts()[0]?.pages()[0];if(p)await p.screenshot({path:'../tester-error.png'});throw e}finally{await browser?.close();server.kill()}
