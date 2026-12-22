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
const url='http://127.0.0.1:43225/'
const dir=await mkdtemp(join(tmpdir(),'riftmarch-check-'))
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,RIFTMARCH_PRACTICE:'off',RIFTMARCH_DATA:dir,RIFTMARCH_PORT:'43225'},stdio:['ignore','pipe','inherit']})
let browser
try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Server stopped')})])
  await mkdir('../v2-screens',{recursive:true})
  const executablePath=process.env.CHROME_PATH||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'/usr/bin/google-chrome')
  browser=await chromium.launch({headless:true,executablePath,args:['--enable-unsafe-swiftshader','--mute-audio']})
  const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:Number(process.env.RIFT_TEST_SCALE||1)})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
  page.setDefaultTimeout(14000)
  const g=new Game({server:true})
  Object.assign(g.hero,{x:g.merchant.x,z:g.merchant.z})
  g.claimKit()
  Object.assign(g.hero,{hp:1,skull:90,x:-1.5,z:-3.4})
  g.gold=91
  await page.route('**/join',route=>route.continue({postData:JSON.stringify({legacy:g.character()})}))
  await page.goto(url+'#test')
  await page.locator('[data-action=respawn]').waitFor()
  for(let i=0;i<2;i++){
    await page.locator('[data-action=respawn]').click()
    await page.locator('#field-panels').waitFor({state:'hidden'})
    await page.locator('#zone h1').getByText('Alderwatch').or(page.getByText('Alderwatch',{exact:true})).first().waitFor()
    await page.keyboard.press('b')
    await page.locator('[data-action=banktab]').first().waitFor()
    await page.keyboard.press('Escape')
    await page.keyboard.down('a')
    await page.waitForFunction(()=>window.testGame?.view?.yaw!==0)
    await page.keyboard.up('a')
    console.log('Death, return to town, bank walk and camera passed',i+1)
    if(i===0){
      await page.reload()
      await page.locator('#miniMap').waitFor()
      await page.evaluate(()=>window.testGame.game.walk(-1.5,-3.4))
      await page.locator('[data-action=respawn]').waitFor({timeout:75000})
    }
  }
  assert.deepEqual(errors,[])
}finally{await browser?.close();server.kill()}
