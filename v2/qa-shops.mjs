import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,writeFile,rm,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {SHOP_SITES} from './shop-sites.js'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const output='../qa-newshops'
await mkdir(output,{recursive:true})
const data=await mkdtemp('../qa-shops-')
await writeFile(data+'/test-player.txt','p1')
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,RIFTMARCH_DATA:data,RIFTMARCH_PORT:'43268'},stdio:['ignore','pipe','inherit']})
let browser,page
try{
  await once(server.stdout,'data',{signal:AbortSignal.timeout(15000)})
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--mute-audio']})
  page=await browser.newPage({viewport:{width:1100,height:720}})
  page.setDefaultTimeout(45000)
  const errors=[]
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-300))})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://127.0.0.1:43268/#test')
  await page.waitForFunction(()=>window.testGame?.game.connected)
  assert(!await page.evaluate(()=>window.testGame.view.trial))
  const samples={Supplies:'food',Magic:'rune',Weapons:'sword1',Armor:'plate4',Ranged:'arrow'}
  const stock=()=>page.locator('#field-panels .fp-stock [data-item]').evaluateAll(rows=>rows.map(r=>r.dataset.item))
  const shot=name=>page.screenshot({path:output+'/'+name+'.png'})
  const click=selector=>page.locator(selector).first().click()
  const seen=new Set()
  for(const label of Object.keys(samples)){
    const site=SHOP_SITES.find(a=>a.shopLabel===label)
    const start=await page.evaluate(()=>{const {x,z}=window.testGame.game.hero;return {x,z}})
    if(label==='Supplies')await click('#visitShop')
    else await page.selectOption('#fp-walk-shop',site.id)
    await page.waitForFunction(({x,z},)=>{const g=window.testGame.game;return g.inTown&&Math.hypot(g.hero.x-x,g.hero.z-z)>0.3&&!g.atShop},start)
    await page.locator('#field-panels h2').filter({hasText:site.name+' · '+label}).waitFor()
    assert.equal(await page.evaluate(()=>window.testGame.game.townShop?.id),site.id)
    const ids=await stock()
    for(const [shop,id] of Object.entries(samples))assert.equal(ids.includes(id),label===shop)
    for(const id of ids){assert(!seen.has(id));seen.add(id)}
    await shot(label)
    if(label==='Supplies'){
      await click('[data-action=kit]')
      await page.waitForFunction(()=>window.testGame.game.kitClaimed)
    }
    const tabs=page.locator('#field-panels [data-action=category]')
    const count=await tabs.count()
    assert(count>1)
    const filtered=[]
    for(let i=1;i<count;i++){
      await tabs.nth(i).click()
      const items=await stock()
      assert(items.length>0&&items.length<ids.length)
      filtered.push(...items)
    }
    assert.deepEqual(filtered.sort(),ids.sort())
    await tabs.first().click()
    assert.deepEqual((await stock()).sort(),ids)
    if(label==='Armor'){
      await page.setViewportSize({width:390,height:844})
      await shot('Armor-phone')
      await page.setViewportSize({width:1100,height:720})
    }
    console.log(label,ids.length,'items,',count-1,'filters passed')
  }
  await click('#field-dock [data-action=sell][data-value=bow1]')
  await page.waitForFunction(()=>window.testGame.game.market?.bow1?.qty>0)
  await click('[data-action=shopMode][data-value=buyResale]')
  await page.locator('[data-action=buyResale][data-value=bow1]').waitFor()
  await shot('Ranged-resale')
  assert.deepEqual(errors,[])
  console.log(seen.size,'unique items. Walking, filters, starter kit and resale passed.')
}catch(e){
  if(page){await page.screenshot({path:output+'/error.png'});console.error(await page.evaluate(()=>document.body.innerText.slice(-750)))}
  throw e
}finally{
  await browser?.close()
  if(server.exitCode===null&&server.signalCode===null){server.kill();await once(server,'exit')}
  await rm(data,{recursive:true,force:true})
}
