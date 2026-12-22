import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir=await mkdtemp('../qa-tester-')

const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,RIFTMARCH_DATA:dir,RIFTMARCH_PORT:'43237'},stdio:['ignore','pipe','inherit']})
let browser
try{
  await once(server.stdout,'data')
  browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--mute-audio']})
  const page=await browser.newPage({viewport:{width:920,height:660}})
  page.setDefaultTimeout(60000)
  const errors=[]
  page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  await page.goto('http://127.0.0.1:43237/#test')
  await page.locator('#test-shop-open').waitFor()
  const chat=page.getByLabel('Chat message',{exact:true})
  await chat.fill('Hello'.repeat(20))
  assert.equal((await chat.inputValue()).length,93)
  await chat.press('Enter')
  await page.waitForFunction(()=>window.testGame.game.speech?.has('hero'),null,{timeout:12000})
  await page.locator('div').getByText('Hello'.repeat(18)+'Hel',{exact:true}).first().waitFor({timeout:8000})
  await page.keyboard.press('j')
  const journal=page.locator('#journal')
  await journal.waitFor()
  for(const name of ['party','territories','bounties','travel','arena','logs','renown','exchange']){
    await journal.locator('[data-tab='+name+']').click()
    await journal.locator('.journal-body').waitFor()
    assert(await journal.locator('nav').isHidden())
    assert((await journal.locator('.journal-body').innerText()).trim().length>0,name)
    await journal.locator('.realm-back').click()
  }
  await page.keyboard.press('Escape')
  await page.keyboard.press('y')
  await page.locator('#test-shop').waitFor()
  await page.keyboard.press('Escape')
  await page.evaluate(()=>window.testGame.game.target('innkeeper'))
  await page.waitForFunction(()=>document.querySelector('#journal')?.dataset.page==='travel'&&document.querySelector('#journal').open)
  await page.keyboard.press('Escape')
  await page.screenshot({path:'../town-check.png'})
  await page.goto('http://127.0.0.1:43237/arena#basebody')
  await page.waitForSelector('.baseBody')
  await page.waitForTimeout(1100)
  await page.screenshot({path:'../body-check.png'})
  assert.deepEqual(errors,[])
  console.log('Demo shop, 8 realm pages, inn and character preview passed.')
}catch(e){const p=browser?.contexts()[0]?.pages()[0];if(p)await p.screenshot({path:'../tester-error.png'});throw e}finally{await browser?.close();server.kill()}
