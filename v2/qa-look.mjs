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
  for(const [name,x,z,yaw,pitch,zoom] of [['v2-arena',-4,21,2.45,.31,1.4],['v2-orin',-1,4,1.59,.28,1.35],['v2-spawn',0,3,0,.443,1],['v2-climb',2,-349,0,.4,.71],['v2-summit',2,-360,0,.37,.83],['v2-grand',0,-10,0,.47,.36],['v2-trail',0,-10,.13,.37,.81],['v2-new',0,3,-1.75,.31,1.15],['river-town',0,6,1.8,.28,.83]]){
    await page.evaluate(([x,z,yaw,pitch,zoom])=>{
      const {game,view}=window.testGame
      game.update=()=>{}
      Object.assign(game.hero,{x,z,yaw:Math.PI})
      view.setTrial(true)
      Object.assign(view,{yaw,pitch,zoom})
    },[x,z,yaw,pitch,zoom])
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))))
    assert.equal(await page.evaluate(()=>window.testGame.view.localTrial),true)
    await page.screenshot({path:'../'+name+'.png'})
    console.log(name)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}

