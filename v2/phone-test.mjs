import {chromium} from 'playwright-core'
import {Realm} from './realm.js'
import {fileURLToPath} from 'node:url'
import {existsSync} from 'node:fs'
import {mkdir,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const dir='../v2-screens'
await mkdir(dir,{recursive:true})
const output=process.env.RIFT_TEST_OUTPUT||(existsSync('node_modules/esbuild')?'../outputs':'../../outputs')
const html=await readFile(output+'/Riftmarch.html','utf8')
const executablePath=process.env.CHROME_PATH||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'/usr/bin/google-chrome')
const browser=await chromium.launch({headless:true,executablePath,args:['--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:.45})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const realm=new Realm()
const me=realm.join('p1','Traveler 1')
Object.assign(me.hero,{x:me.merchant.x,z:me.merchant.z})
me.claimKit()
me.home()
me.bag.push('dagger1','legs1','boots1','gloves1','fullHelm2','plate1','greatSword1')
const friend=realm.join('p2','Traveler 2')
friend.hero.x=-1.55
const snapshot=()=>({...realm.snapshot('p1'),population:2,market:{}})
const actions=[]
await page.route('**/*',async route=>{
  const url=new URL(route.request().url())
  if(url.pathname==='/')return route.fulfill({body:html,contentType:'text/html'})
  if(url.pathname==='/join')return route.fulfill({json:{controller:'test',state:snapshot()}})
  if(url.pathname==='/sync'){
    const pending=route.request().postDataJSON().actions
    actions.push(...pending)
    for(const [op,x,z] of pending){
      if(op==='respawn'){await new Promise(r=>setTimeout(r,220));me.respawn()}
      if(op==='walk'&&me.hero.hp>0){me.walk(x,z);me.tick(.05,false)}
    }
    return route.fulfill({json:snapshot()})
  }
  return route.abort()
})
const shot=name=>page.screenshot({path:dir+'/phone-'+name+'.png',scale:'css'})
const tab=id=>page.locator('#menus button').nth(id)
const dock=page.locator('#field-dock section')
try{
  await page.goto('http://phone.test/')
  await dock.waitFor()
  await page.evaluate(()=>document.fonts.ready)
  const body=page.locator('#dock-content')
  const expanded=await dock.boundingBox()
  const initialWorld=await page.locator('#world').boundingBox()
  await shot('inventory')
  await page.locator('[data-action=fold]').tap()
  await body.waitFor({state:'hidden'})
  await tab(1).tap()
  await body.waitFor({state:'visible'})
  const cdp=await page.context().newCDPSession(page)
  async function hold(label){
    const tag=page.locator('#world span').filter({hasText:label}).first()
    await tag.waitFor()
    const box=await tag.boundingBox()
    const touchPoints=[{x:box.x+box.width/2,y:box.y+box.height/2}]
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints})
    await page.waitForTimeout(575)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  await hold(/^Traveler 2$/)
  await page.locator('.playerMenu:not([hidden])').waitFor({timeout:5000})
  await page.locator('.playerMenu').getByText('Trade',{exact:true}).tap()
  await page.waitForResponse(r=>r.url().endsWith('/sync')&&actions.some(a=>a[0]==='trade'&&a[1]==='p2'))
  realm.sim.loot.push({id:'mobile',ownerId:'p1',x:1.2,z:-.5,items:['food'],gold:0,ttl:60})
  await hold(/Loot/)
  await page.waitForResponse(r=>r.url().endsWith('/sync')&&actions.some(a=>a[0]==='takeAll'&&a[1]==='mobile'))
  realm.sim.loot.length=0
  console.log('Touch holds opened the player menu and requested bulk pickup')
  for(let i=0;i<4;i++){
    const pos=await tab(i).boundingBox()
    const touchPoints=[{x:pos.x+pos.width/2,y:pos.y+pos.height/2}]
    for(let tap=0;tap<2;tap++){
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints})
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }
    await body.waitFor({state:'hidden',timeout:4000})
    assert.ok((await page.locator('#world').boundingBox()).height>initialWorld.height)
    if(i===0)await shot('collapsed')
    await tab(i).tap()
    await body.waitFor({state:'visible'})
    assert.deepEqual(await dock.boundingBox(),expanded)
  }
  await page.locator('.realmChat input').tap()
  await shot('chat')
  await page.keyboard.press('Escape')
  realm.social.command(me,['invite','p2'])
  realm.social.command(friend,['acceptParty','p1'])
  await page.locator('.member').first().waitFor()
  for(const [width,height] of [[390,844],[320,640],[844,390],[667,375],[1280,800]]){
    await page.setViewportSize({width,height})
    await page.waitForFunction(w=>innerWidth===w,width)
    await shot(String(width))
    for(const el of await page.locator('#menus button').all()){
      const b=await el.boundingBox()
      assert.ok(b.height>=44&&b.x>=0&&b.x+b.width<=width+1&&b.y+b.height<=height)
      assert.ok(await el.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}))
    }
  }
  await tab(0).dblclick()
  await body.waitFor({state:'hidden'})
  await tab(1).click()
  await body.waitFor({state:'visible'})
  assert.match(await page.locator('.life').textContent(),/\d+ \/ \d+/)
  assert.equal(await page.locator('#opponent,.enemyLife').count(),0)
  for(const bar of await page.locator('#world .rival-life,.member .health').all())assert.doesNotMatch(await bar.textContent(),/\d/)
  for(let i=0;i<2;i++){
    Object.assign(me.hero,{hp:0,dead:1,z:-4})
    await page.locator('[data-action=respawn]').click({timeout:8000})
    await page.locator('[data-action=respawn]').waitFor({state:'hidden',timeout:8000})
    assert.ok(me.hero.hp>0&&me.inTown)
    const before=actions.filter(a=>a[0]==='walk').length
    await page.locator('#miniWalk').click({position:{x:50,y:32}})
    await page.waitForResponse(r=>r.url().endsWith('/sync')&&actions.filter(a=>a[0]==='walk').length>before,{timeout:6000})
    assert.ok(me.hero.x!==0||me.hero.z!==2.7)
  }
  console.log('Two delayed respawns unlocked movement in town')
  assert.deepEqual(errors,[])
  console.log('Four touch tabs, desktop double-click, phone layouts and bar-only health passed')
}catch(e){await shot('failure');console.error(errors);throw e}
finally{await browser.close()}
