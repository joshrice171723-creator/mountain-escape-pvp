import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  const errors=[]
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-280))})
  page.on('pageerror',e=>{console.log(e.message,e.stack?.slice(0,240));errors.push(e.message)})
  await page.goto(pathToFileURL(resolve(process.env.RIFT_TEST_OUTPUT||'../../outputs','Riftmarch.html')).href+'#test')
  await page.waitForFunction(()=>window.testGame?.view!=null)
  for(const [name,x,z,yaw,pitch,zoom] of [['new-square',0,27,0,.94,.44],['new-garden',40,19,-1.57,.48,.96],['new-arena',0,43,3.14,.65,.58],['new-fountain',0,16,0,.48,.94],['clear-supplies',16,10,0,.57,.9],['new-inn',-8.5,8,0,.45,1]]){
    await page.evaluate(([x,z,yaw,pitch,zoom])=>{
      const {game,view}=window.testGame
      game.update=()=>{}
      Object.assign(game.hero,{x,z,yaw:Math.PI})
      view.setQuality(x===16?'high':'ultra')
      Object.assign(view,{yaw,pitch,zoom})
    },[x,z,yaw,pitch,zoom])
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))))
    assert.equal(await page.evaluate(()=>window.testGame.view.localTrial),x!==16)
    await page.screenshot({path:'../'+name+'.png'})
    console.log(name)
  }
  await page.keyboard.press('g')
  for(const [width,height] of [[1536,864],[390,844],[844,390]]){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(400)
    await page.screenshot({path:'../hud-'+width+'.png'})
    console.log(width,await page.evaluate(()=>['#field-dock','#belt','#utilities','.realmChat','#miniMap'].map(s=>{
      const el=document.querySelector(s),r=el.getBoundingClientRect()
      return [s,...[r.x,r.y,r.width,r.height].map(Math.round)]
    })))
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}

