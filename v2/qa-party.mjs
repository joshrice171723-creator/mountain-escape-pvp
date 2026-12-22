import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir=await mkdtemp('../qa-party-')
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,RIFTMARCH_DATA:dir,RIFTMARCH_PORT:'43228'},stdio:['ignore','pipe','inherit']})
let browser
try{
  await once(server.stdout,'data')
  browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--mute-audio']})
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  page.setDefaultTimeout(30000)
  const errors=[]
  page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  await page.goto('http://127.0.0.1:43228/#test')
  await page.waitForFunction(()=>window.testGame?.game.social?.selfId)
  await page.waitForTimeout(650)
  await page.screenshot({path:'../new-town.png'})
  await page.keyboard.press('j')
  await page.locator('#journal [data-tab=party]').click()
  await page.getByText('Recruit',{exact:true}).first().click()
  await page.getByText('Companion packs',{exact:true}).waitFor()
  await page.locator('#journal header button').click()
  await page.locator('#visitShop').click()
  await page.locator('[data-action=kit]').first().click()
  await page.waitForFunction(()=>window.testGame.game.bag.includes('arrow'))
  await page.keyboard.press('Escape')
  await page.keyboard.press('j')
  await page.locator('#journal [data-tab=party]').click()
  await page.locator('.pack-grid button[title*="Arrow"]').first().click()
  await page.waitForFunction(()=>window.testGame.game.social.packs[0]?.n===20)
  await page.screenshot({path:'../new-party.png'})
  await page.locator('.party-board').getByText('Take',{exact:true}).first().click()
  await page.waitForFunction(()=>window.testGame.game.bag.filter(k=>k==='arrow').length===20)
  await page.keyboard.press('Escape')
  await page.setViewportSize({width:390,height:844})
  await page.waitForTimeout(500)
  await page.screenshot({path:'../new-phone.png'})
  assert.deepEqual(errors,[])
  console.log('Live Chrome recruitment and pack stack round trip passed.')
}finally{await browser?.close();server.kill()}
