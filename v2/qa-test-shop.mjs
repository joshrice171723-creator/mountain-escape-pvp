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
  await box.locator('input[type=checkbox]').click()
  await page.waitForFunction(()=>window.testGame.game.testUnlock)
  await box.locator('input[type=search]').fill('ancient')
  await box.locator('[data-id=sword12] button[value="1"]').click()
  await page.waitForFunction(()=>window.testGame.game.bag.includes('sword12'))
  await box.locator('[data-id=sword12] summary').click()
  await page.screenshot({path:'../tester.png'})
  await page.keyboard.press('Escape')
  await page.evaluate(()=>window.testGame.game.use(0))
  await page.waitForFunction(()=>window.testGame.game.hero.armed)
  await page.locator('#special').waitFor()
  await page.keyboard.press('x')
  await page.waitForFunction(()=>window.testGame.game.hero.specialQueued)
  await page.screenshot({path:'../special-game.png'})
  await page.locator('#test-shop-open').click()
  await box.locator('input[type=checkbox]').click()
  await page.waitForFunction(()=>!window.testGame.game.hero.armed&&!window.testGame.game.testUnlock)
  assert.deepEqual(errors,[])
  console.log('Chrome test shop search, free grant, equip, special hotkey and level checks passed')
}catch(e){const p=browser?.contexts()[0]?.pages()[0];if(p)await p.screenshot({path:'../tester-error.png'});throw e}finally{await browser?.close();server.kill()}
