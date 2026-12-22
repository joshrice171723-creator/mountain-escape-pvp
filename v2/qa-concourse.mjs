import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir=await mkdtemp('../qa-party-')
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,RIFTMARCH_DATA:dir,RIFTMARCH_PORT:'43249'},stdio:['ignore','pipe','inherit']})
let browser
try{
  await once(server.stdout,'data')
  browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--mute-audio']})
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  page.setDefaultTimeout(65000)
  const errors=[]
  page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  await page.goto('http://127.0.0.1:43249/#test')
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
  await groundClick(0,14)
  await groundClick(1,21)
  await groundClick(2,39,true)
  await groundClick(-24,28)
  await groundClick(-24,49)
  await page.evaluate(()=>location.hash='v2')
  await page.waitForFunction(()=>window.testGame.view.trial)
  await groundClick(-24,67)
  await groundClick(0,67)
  await groundClick(24,67)
  await groundClick(24,40)
  await groundClick(24,22)
  await groundClick(0,18)
  await groundClick(0,12)
  assert.deepEqual(errors,[])
  console.log('Ground clicks through the gate, full promenade, rejection of sand and V2 link passed.')
}catch(e){
  const p=browser?.contexts()[0]?.pages()[0]
  if(p){console.log(await p.evaluate(()=>{const {x,z}=window.testGame.game.hero;return [x,z,window.testGame.view.goal]}));await p.screenshot({path:'../walk-error.png'})}
  throw e
}finally{await browser?.close();server.kill()}
