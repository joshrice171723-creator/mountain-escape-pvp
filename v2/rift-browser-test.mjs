import {Game} from './game.js'
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {mkdtemp,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const url='http://127.0.0.1:43229/'
const dir=await mkdtemp(join(tmpdir(),'riftmarch-check-'))
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,RIFTMARCH_DATA:dir,RIFTMARCH_PORT:'43229'},stdio:['ignore','pipe','inherit']})
let browser
try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Server stopped')})])
  await mkdir('../v2-screens',{recursive:true})
  const executablePath=process.env.CHROME_PATH||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'/usr/bin/google-chrome')
  browser=await chromium.launch({headless:true,executablePath,args:['--enable-unsafe-swiftshader','--mute-audio']})
  const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:Number(process.env.RIFT_TEST_SCALE||1)})
  const errors=[]
  page.on('pageerror',e=>{console.log(e.message);console.log(e.stack);errors.push(e.message)})
  page.setDefaultTimeout(45000)
  const shot=name=>page.screenshot({path:'../v2-screens/realm-'+name+'.png'})
  const click=s=>page.locator(s).first().click()
  const wait=s=>page.locator(s).first().waitFor({state:'visible'})

  const g=new Game({server:true})
  Object.assign(g.hero,{x:32,z:-15})
  g.kitClaimed=true
  await page.goto(url+'#transfer='+encodeURIComponent(JSON.stringify(g.character())))
  const gate=page.locator('#world div').filter({hasText:/^◇ Rift Isles/}).last()
  await gate.waitFor({timeout:12000})
  await click('#belt button:first-child')
  await wait('#melee-picker button')
  assert.equal(await page.locator('#melee-picker button').count(),4)
  assert.equal((await page.locator('#melee-picker svg').first().boundingBox()).width,26)
  await shot('stances')
  await click('#melee-picker [data-style=aggressive]')
  await page.locator('#stance').filter({hasText:/aggressive/i}).waitFor()
  await page.keyboard.press('1')
  await click('#melee-picker [data-style=defensive]')
  await page.locator('#stance').filter({hasText:/defensive/i}).waitFor()
  assert.match(await page.locator('.life').innerText(),/50 \/ 50/)
  await click('#belt button:nth-child(3)')
  await wait('#magic-picker select')
  assert.equal(await page.locator('#magic-picker select').count(),3)
  await page.locator('#magic-picker select').nth(2).selectOption('frost')
  await wait('#magic-picker [data-cast=frost]')
  assert.equal((await page.locator('#magic-picker svg').first().boundingBox()).width,26)
  await shot('quick')
  await page.keyboard.press('Escape')
  await page.mouse.move(570,312)
  for(let i=0;i<9;i++)await page.mouse.wheel(0,130)
  await page.waitForTimeout(450)
  const box=await gate.boundingBox()
  await page.mouse.click(box.x+box.width/2,box.y+box.height/2,{button:'right'})
  await page.getByRole('button',{name:'Enter',exact:true}).click()
  await page.waitForTimeout(3500)
  await shot('enter')
  assert.equal(await page.locator('#visitBank').isVisible(),false)
  await click('.chatTabs button:nth-child(4)')
  await click('.chatTabs button:last-child')
  assert.equal(await page.locator('.realmChat form').isVisible(),false)
  await click('.chatTabs button:last-child')
  await click('.chatTabs button:first-child')
  assert.match(await page.locator('#zone').innerText(),/Rift Isles/i)
  console.log(await page.locator('#zone').innerText(),errors)
  await page.keyboard.down('ArrowUp')
  await page.waitForTimeout(1200)
  await page.keyboard.up('ArrowUp')
  await shot('walk')
  await page.reload()
  await wait('#miniMap')
  await page.waitForTimeout(1300)
  await page.keyboard.press('3')
  await wait('#magic-picker [data-cast=frost]')
  await shot('refresh')
  assert.match(await page.locator('#zone').innerText(),/Rift Isles/i)
  console.log(await page.locator('#zone').innerText(),errors)
  assert.deepEqual(errors,[])
}finally{await browser?.close();server.kill()}
