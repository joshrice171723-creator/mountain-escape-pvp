import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir=await mkdtemp('../qa-party-')
await (await import('node:fs/promises')).writeFile(dir+'/test-player.txt','p1')
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,RIFTMARCH_DATA:dir,RIFTMARCH_PORT:'43251'},stdio:['ignore','pipe','inherit']})
let browser
try{
  await once(server.stdout,'data')
  browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--mute-audio']})
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  page.setDefaultTimeout(65000)
  const errors=[]
  page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  await page.goto('http://127.0.0.1:43251/#test')
  await page.waitForFunction(()=>window.testGame?.game.social?.selfId)
  await page.evaluate(()=>{const {view,game}=window.testGame;view.setQuality('low');view.zoom=.42;view.pitch=.73;game.toggleRun()})
  async function groundClick(x,z,blocked=false){
    await page.evaluate(([x,z])=>{
      const {view:v,game:{hero:h}}=window.testGame
      v.yaw=Math.atan2(h.x-x,h.z-z)
    },[x,z])
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
    const [u,v,hit]=await page.evaluate(([x,z])=>{
      const {view:v}=window.testGame
      const pt=v.camera.position.clone().set(x,0,z).project(v.camera)
      const p={x:v.w*(1+pt.x)/2,y:v.h*(1-pt.y)/2}
      return [p.x,p.y,v.pick(p)?.kind]
    },[x,z])
    assert(!hit,'Occluded by '+hit)
    await page.mouse.click(u,v)
    if(blocked){
      await page.waitForTimeout(900)
      assert(await page.evaluate(()=>window.testGame.game.hero.z<30))
    }else{
      await page.waitForFunction(([x,z])=>{
        const h=window.testGame.game.hero
        return Math.hypot(x-h.x,z-h.z)<.28
      },[x,z],{timeout:25000})
      console.log('Reached',x,z)
    }
  }
  const game=cb=>page.evaluate(cb)
  const click=name=>page.locator('#journal').getByRole('button',{name,exact:true}).click()
  await game(()=>{const {game,view}=window.testGame;view.setTrial(true);game.testItem('sword1',1);game.testItem('food',3);game.visitArena()})
  await page.waitForFunction(()=>window.testGame.game.area==='arena'&&document.querySelector('#journal').open)
  await page.keyboard.press('Escape')
  await groundClick(-21,22)
  await groundClick(-31,22)
  await page.keyboard.press('j')
  await page.locator('#journal [data-tab=exchange]').click()
  await click('Walk to Grand Exchange')
  await page.locator('.ex-live').waitFor()
  await page.screenshot({path:'../exchange-new.png'})
  await page.getByRole('searchbox').fill('Iron blade')
  await page.locator('.ex-row button[aria-label^="Favorite"]').first().click()
  await page.locator('.ex-side button').filter({hasText:'Favorites'}).click()
  assert.equal(await page.locator('.ex-row').count(),1)
  await click('Sell')
  await page.locator('.ex-pack button').filter({hasText:'Iron blade'}).click()
  await page.locator('.ex-footer [aria-label="Gold each"]').fill('55')
  await click('List for sale')
  await page.waitForFunction(()=>window.testGame.game.exchange.rows.some(r=>r.price===55))
  await click('Browse')
  await page.locator('.ex-row button.ex-columns:enabled').first().click()
  await page.screenshot({path:'../exchange-open.png'})
  await page.setViewportSize({width:390,height:844})
  await page.screenshot({path:'../exchange-phone.png'})
  await click('Withdraw')
  await page.waitForFunction(()=>!window.testGame.game.exchange.rows.length)
  await page.setViewportSize({width:1120,height:720})
  await page.locator('#journal [data-tab=arena]').click()
  await click('Walk to duel arena')
  await page.waitForFunction(()=>window.testGame.game.area==='arena'&&document.querySelector('#journal').open)
  assert.deepEqual(errors,[])
  console.log('West passage, live market, search, favorite, listing, mobile withdrawal and arena return passed.')
}catch(e){
  const p=browser?.contexts()[0]?.pages()[0]
  if(p){console.log(await p.evaluate(()=>{const {x,z}=window.testGame.game.hero;return [x,z,window.testGame.view.goal]}));await p.screenshot({path:'../exchange-error.png'})}
  throw e
}finally{await browser?.close();server.kill()}
