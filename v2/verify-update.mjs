import {chromium} from 'playwright-core'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {existsSync} from 'node:fs'
import {mkdir,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const output=process.env.RIFT_TEST_OUTPUT||(existsSync('node_modules/esbuild')?'../outputs':'../../outputs')
const file=output+'/Riftmarch.html'
const html=await readFile(file,'utf8')
assert.ok(html===await readFile(output+'/Riftmarch-v2.html','utf8'),'The main game tab points at an old build')
for(const name of ['three','@fontsource/cinzel','@fontsource/barlow-condensed'])
  assert.ok(html.includes('\n'+name+'\n'),'Missing license '+name)
const dir='../v2-screens'
await mkdir(dir,{recursive:true})
const executablePath=process.env.CHROME_PATH || (process.platform==='win32'
  ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  : process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome')
const browser=await chromium.launch({headless:true,executablePath,args:['--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:Number(process.env.RIFT_TEST_SCALE||1),hasTouch:true,offline:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
page.setDefaultTimeout(35000)
const evaluate=s=>page.evaluate('(({game:g,view:v,panels:q})=>('+s+'))(window.testGame)')
const wait=s=>page.waitForFunction('(({game:g,view:v,panels:q})=>('+s+'))(window.testGame)',null,{timeout:25000})
const shot=async name=>{await page.screenshot({path:dir+'/'+name+'.png'});console.log(name)}
const click=selector=>page.locator(selector).first().click()
const key=k=>page.keyboard.press(k)
async function close(){
  if(await evaluate('!!q.current')) await key('Escape')
  await wait('!q.current')
}
async function ready(){
  await page.waitForFunction(()=>window.testGame?.view?.hits?.length)
  await page.evaluate(()=>document.fonts.ready)
}
async function steer(k,prop){
  const before=await evaluate('v.'+prop)
  await page.keyboard.down(k)
  try {await wait('Math.abs(v.'+prop+'-('+before+'))>.002')}
  finally {await page.keyboard.up(k)}
}
async function walkMap(selector,offset){
  const box=await page.locator(selector).first().boundingBox()
  assert.ok(box)
  await page.mouse.click(box.x+box.width*.5,box.y+box.height*(.5-offset))
  await wait('!q.current && (g.goal || g.hero.moving || Math.abs(g.hero.z-2.7)>.5)')
}
async function clickActor(id,button='left'){
  const expr='v.hits.find(h=>h.id==='+JSON.stringify(id)+')'
  await wait(expr)
  const hit=await evaluate(expr)
  await page.mouse.click((hit.l+hit.r)/2,(hit.t+hit.b)/2,{button})
}
try {
  await page.goto(pathToFileURL(file).href+'#test')
  await ready()
  await evaluate('(g.bot=()=>{},g.rivals=[],g.hero.bag=["attackPotion","shortSword2","defencePotion","plate2"],g.use(0),g.use(0),g.use(0),g.use(0),g.hero.bag=Array(20).fill("food"),g.tickActor(g.hero,301))')
  await key('g')
  await wait('q.tab==="equipment"')
  await page.locator('#field-dock .gear-disabled').first().waitFor()
  assert.equal(await page.locator('#field-dock .gear-disabled').count(),2)
  await shot('expired')
  await evaluate('(g.gainSkill("strength",116*12),g.points=5,q.open("skills"))')
  const combatLevel=await evaluate('g.hero.level')
  for(let i=0;i<5;i++)await click('[data-action=train][data-value=strength]')
  await wait('g.skillLabel("strength")==="10 + 5"')
  await page.locator('#field-dock em').filter({hasText:'10 + 5'}).waitFor()
  assert.equal(await evaluate('g.hero.level'),combatLevel)
  await shot('split-levels')
  await key('g')
  await evaluate('(Object.assign(g.hero,{x:g.merchant.x,z:g.merchant.z}),q.open("shop"))')
  const sell='[data-action=shopMode][data-value=sell][aria-pressed=true]'
  await page.locator(sell).waitFor()
  await page.locator('[data-action=kit]').waitFor()
  await click('[data-action=shopMode][data-value=buy]')
  await close()
  await evaluate('(Object.assign(g.hero,{x:g.traveler.x,z:g.traveler.z}),g.traveler.pause=60,q.open("shop"))')
  await page.locator(sell).waitFor()
  await page.locator('[data-action=sell][data-value=food]').first().waitFor()
  await shot('merchant-sell')
  await close()
  await evaluate('(g.hero.bag=["staff1","rune","rune","rune"],g.use(0),g.hero.hp=12,g.hero.z=-2)')
  await click('#belt button:nth-child(3)')
  await click('#magic-picker [data-cast=spark]')
  await wait('g.hero.autocast===true')
  await key('3')
  await click('#magic-picker [data-cast=balm]')
  await wait('g.hero.hp===22&&g.hero.autocast')
  await shot('heal')
  await click('#belt button:first-child')
  await wait('q.tab==="equipment"&&g.hero.autocast')
  await click('#melee-picker [data-style=aggressive]')
  await wait('q.tab==="equipment"&&!g.hero.autocast&&g.hero.stance==="aggressive"')
  await evaluate('g.kitClaimed=true')
  for(const [id,x,z,to,exit] of [['mine-in',-9,-16,500,'mine-out'],['rift-1',32,-15,700,'rift-out']]){
    await evaluate('(g.combatTimer=0,g.rivals=[],g.hero.x='+x+',g.hero.z='+z+',v.resetCamera())')
    await clickActor('gate.'+id)
    await wait('g.hero.x==='+to)
    await shot(id)
    await evaluate('v.yaw=Math.PI')
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
    await clickActor('gate.'+exit)
    await wait('g.hero.x<200')
  }
  assert.deepEqual(errors,[])
  console.log('Offline browser checks passed')
} catch(e) {
  console.error(e,errors,await evaluate('[g.hero.x,g.hero.z,g.goal?.id,q.current,g.bag.length,g.bankGold,g.gold]').catch(()=>null))
  await shot('failure').catch(()=>{})
  process.exitCode=1
} finally {await browser.close()}
