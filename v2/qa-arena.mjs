import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=await mkdtemp(join(tmpdir(),'rift-arena-'))
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,RIFTMARCH_DATA:dir,RIFTMARCH_PORT:'43229'},stdio:['ignore','pipe','inherit']})
let browser
try{
  await once(server.stdout,'data')
  browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--mute-audio']})
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  page.setDefaultTimeout(65000)
  const errors=[]
  page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  await page.goto('http://127.0.0.1:43229/#test')
  await page.waitForFunction(()=>window.testGame?.game.social?.selfId)
  await page.waitForTimeout(650)
  await page.screenshot({path:(process.env.RIFT_TEST_OUTPUT||'..')+'/new-town.png'})
  const tab=async id=>{
    if(!await page.locator('#journal').isVisible())await page.keyboard.press('j')
    await page.locator('#journal [data-tab='+id+']').click()
  }
  const click=label=>page.getByRole('button',{name:label,exact:true}).first().click()
  await page.locator('#retaliate').click()
  await page.waitForFunction(()=>window.testGame.game.hero.autoRetaliate)
  await page.evaluate(()=>{window.testGame.view.yaw=Math.PI})
  await page.waitForTimeout(600)
  await page.screenshot({path:(process.env.RIFT_TEST_OUTPUT||'..')+'/venue-gate.png'})
  await tab('exchange')
  await click('Walk to Grand Exchange')
  await page.waitForFunction(()=>window.testGame.game.atExchange && document.getElementById('journal').open)
  await page.screenshot({path:(process.env.RIFT_TEST_OUTPUT||'..')+'/market-open.png'})
  await page.keyboard.press('Escape')
  await page.evaluate(()=>{window.testGame.view.setTrial(true);window.testGame.view.yaw=Math.PI-.43;window.testGame.view.zoom=.83})
  await page.waitForTimeout(450)
  await page.screenshot({path:(process.env.RIFT_TEST_OUTPUT||'..')+'/market-square.png'})
  await tab('arena')
  await click('Walk to duel arena')
  await page.waitForFunction(()=>window.testGame.game.area==='arena'&&document.getElementById('journal').open)
  await page.keyboard.press('Escape')
  await page.evaluate(()=>{window.testGame.view.yaw=Math.PI;window.testGame.view.zoom=1})
  await page.waitForTimeout(650)
  await page.screenshot({path:(process.env.RIFT_TEST_OUTPUT||'..')+'/venue-lobby.png'})
  await tab('arena')
  await page.locator('select[name=peer]').waitFor()
  const opt=page.locator('select[name=peer]')
  await opt.selectOption(await opt.locator('option:enabled').first().getAttribute('value'))
  await page.screenshot({path:(process.env.RIFT_TEST_OUTPUT||'..')+'/venue-rules.png'})
  await page.locator('.arena-gear').waitFor()
  await click('Review terms')
  await click('Confirm practice')
  await page.waitForFunction(()=>window.testGame.game.social.duel?.status==='active')
  await page.waitForFunction(()=>!document.getElementById('journal').open)
  await page.screenshot({path:(process.env.RIFT_TEST_OUTPUT||'..')+'/venue-combat.png'})
  await page.waitForFunction(()=>window.testGame.game.hero.hp<window.testGame.game.hero.maxHp||window.testGame.game.hero.attack>0)
  await tab('arena')
  await click('Forfeit duel')
  await click('Confirm forfeit')
  await page.waitForFunction(()=>!window.testGame.game.social.duel)
  await page.keyboard.press('Escape')
  await tab('travel')
  await page.locator('#journal article').filter({hasText:'Dueling Grounds'}).getByRole('button',{name:'Walk to sign'}).click()
  await page.waitForFunction(()=>Math.hypot(window.testGame.game.hero.x+2,window.testGame.game.hero.z-43)<1.4)
  await tab('travel')
  await click('Set home at Dueling Grounds')
  await page.waitForFunction(()=>window.testGame.game.hero.boundHome==='arena')
  await page.reload()
  await page.waitForFunction(()=>window.testGame?.game.hero.boundHome==='arena'&&window.testGame.game.hero.autoRetaliate)
  assert.deepEqual(errors,[])
  console.log('Live Chrome scores, home binding, ring walk, practice duel, forfeit, recall and reload passed.')
}catch(e){
  const p=browser?.contexts()[0]?.pages()[0]
  if(p)await p.screenshot({path:(process.env.RIFT_TEST_OUTPUT||'..')+'/arena-error.png'})
  throw e
}finally{
  await browser?.close()
  if(server.exitCode===null&&server.signalCode===null){
    const exited=once(server,'exit')
    server.kill()
    await exited
  }
  await rm(dir,{recursive:true,force:true,maxRetries:3})
}
