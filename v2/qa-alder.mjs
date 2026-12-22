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
  const check=()=>page.waitForFunction(()=>window.testGame?.view.models.get('hero')?.root.name==='Alderwatch',null,{timeout:12000})
  await page.locator('#graphics').click()
  await page.locator('#alderwatch-model').check()
  await check()
  await page.reload()
  await check()
  for(const tier of [1,8,10,11,12]){
    await page.evaluate(t=>{
      const {game,view}=window.testGame
      const e={armor:'plate'+t,helm:'helm'+t,legs:'legs'+t,boots:'boots'+t,gloves:'gloves'+t,cape:'cape'+t,weapon:({10:'warhammer',11:'bow',12:'staff'}[t]||'sword')+t}
      if(t===1)e.shield='roundShield1'
      const model=view.models.get('hero')
      const h=game.hero
      const old=h.equipped
      h.equipped=e
      h.attack=.6
      view.update(.02)
      const root=view.models.get('hero').root
      if(root.name!=='Alderwatch'||!root.getObjectByName('Alderwatch weapon'))throw Error('Missing weapon '+t)
      if(!root.visible)throw Error('Invisible model')

      h.equipped=old
    },tier)
  }
  await page.locator('#graphics').click()
  await page.locator('#alderwatch-model').uncheck()
  await page.waitForFunction(()=>window.testGame?.view.models.get('hero')?.root.name!=='Alderwatch')
  assert.deepEqual(errors,[])
  console.log('Model switch, reload, restore passed.')
}catch(e){const p=browser?.contexts()[0]?.pages()[0];if(p)await p.screenshot({path:'../tester-error.png'});throw e}finally{await browser?.close();server.kill()}
