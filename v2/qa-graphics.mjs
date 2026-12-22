import {studioAssets} from './studio-assets.js'
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir=await mkdtemp('../qa-tester-')
await writeFile(dir+'/test-player.txt','p1')
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,RIFTMARCH_DATA:dir,RIFTMARCH_PORT:'43245'},stdio:['ignore','pipe','inherit']})
let browser
try{
  await once(server.stdout,'data')
  browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--mute-audio']})
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  page.setDefaultTimeout(60000)
  const errors=[]
  page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(-600));errors.push(m.text().slice(-300))}})
  page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  await page.goto('http://127.0.0.1:43245/#test')
  await page.locator('#test-shop-open').waitFor()
  await page.waitForFunction(()=>window.testGame?.game.connected)
  const viewFlag=(key,value)=>page.waitForFunction(([key,value])=>window.testGame.view[key]===value,[key,value])
  const style=async name=>{await page.locator('[name=graphics-quality][value='+(name==='ultra'?'ultra':'high')+']').click();await viewFlag('trial',name==='ultra')}
  await viewFlag('trial',false)
  await page.evaluate(()=>{const {game}=window.testGame;game.testLevels(true);for(const id of ['fullHelm3','plate3','legs3','boots3','gloves3','shield3','sword3'])game.testItem(id,1)})
  await page.waitForFunction(()=>window.testGame.game.bag.length===7)
  await page.evaluate(()=>{const {game}=window.testGame;for(let i=6;i>=0;i--)game.use(i)})
  await page.waitForFunction(()=>window.testGame.game.bag.length===0)
  await page.evaluate(()=>{const v=window.testGame.view;v.yaw=-1.75;v.pitch=.31;v.zoom=1.15})
  await page.waitForTimeout(600)
  await page.screenshot({path:'../graphics-classic.png'})
  const button=page.locator('#graphics')
  await button.click()
  await style('ultra')
  for(const name of ['low','medium','high','ultra']){
    await page.locator('[name=graphics-quality][value='+name+']').click()
    await viewFlag('quality',name)
  }
  await page.locator('#front-light').click();await viewFlag('portraitLight',false)
  await page.locator('#front-light').click();await viewFlag('portraitLight',true)
  await page.screenshot({path:'../graphics-panel.png'})
  await button.click()
  await page.waitForTimeout(600)
  await page.screenshot({path:'../graphics-v2.png'})
  await button.click();await page.locator('#view-outfit').click()
  await page.waitForTimeout(600)
  await page.screenshot({path:'../graphics-outfit.png'})
  await page.keyboard.press('Escape')
  await viewFlag('outfitCamera',null)
  for(const sample of ['knight','mage']){
    await button.click()
    await page.locator('[data-sample='+sample+']').click()
    await page.waitForFunction(name=>window.testGame.view.models.get('hero')?.root.userData.outfit===name,sample)
    await page.screenshot({path:'../sample-'+sample+'.png'})
    await page.keyboard.press('Escape')
    await viewFlag('outfitCamera',null)
  }
  for(const entry of studioAssets.filter(a=>a.character)){
    await button.click()
    assert.equal(await page.locator('.sample-looks a').getAttribute('href'),'/atelier')
    await page.locator('[data-studio='+entry.id+']').click()
    await page.waitForFunction(key=>window.testGame.view.models.get('hero')?.root.userData.outfit===key,entry.id)
    await page.waitForTimeout(350)
    await page.screenshot({path:'../'+entry.id+'.png'})
    await page.keyboard.press('Escape')
    await viewFlag('outfitCamera',null)
    await page.waitForFunction(key=>window.testGame.view.models.get('hero')?.root.userData.outfit!==key,entry.id)
  }
  await page.reload()
  await page.waitForFunction(()=>window.testGame?.view?.trial===true)
  await page.setViewportSize({width:390,height:844})
  await button.click()
  await style('classic')
  await page.screenshot({path:'../graphics-phone.png'})
  await style('ultra')
  assert.deepEqual(errors,[])
  console.log('High, Ultra, four presets, light, outfit, phone and reload passed')
}catch(e){const p=browser?.contexts()[0]?.pages()[0];if(p)await p.screenshot({path:'../graphics-error.png'});throw e}finally{await browser?.close();server.kill()}
