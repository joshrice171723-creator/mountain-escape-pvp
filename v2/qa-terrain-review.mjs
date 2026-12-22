import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
  const page=await browser.newPage({viewport:{width:960,height:570}})
  const errors=[]
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-280))})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(resolve(process.env.RIFT_TEST_OUTPUT||'../../outputs','Riftmarch.html')).href+'#test')
  await page.waitForFunction(()=>window.testGame?.view!=null)
  const locations=[['skyreach',-196,-81,0,.4,.46],['summit',-196,-190,0,.46,.46],['ice',-314,-878,.18,.41,.36],['castle',190,-576,0,.46,.32],['bridge',190,-591,0,.32,.64],['court',190,-622,0,.37,.48],['square',0,27,0,.86,.42],['cottages',48,10,-1.57,.46,.76],['west',-41,19,.95,.36,.58],['arena',0,44,Math.PI,.63,.43],['mine',-49,-86,.48,.42,.65]]
  for(let n=0;n<10;n++)for(const sign of [-1,1])locations.push([(sign<0?'west':'east')+n,sign*(n%3===0?319:165),-55-n*112,sign*.42,.49,.46])
  for(const [name,x,z,yaw,pitch,zoom] of locations.filter(([name])=>process.argv.length<3||process.argv.includes(name))){
    await page.evaluate(([x,z,yaw,pitch,zoom])=>{
      const {game,view}=window.testGame
      game.update=()=>{}
      Object.assign(game.hero,{x,z,yaw:Math.PI})
      view.setQuality('ultra');document.querySelector('#hud').style.visibility='hidden'
      Object.assign(view,{yaw,pitch,zoom})
    },[x,z,yaw,pitch,zoom])
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))))
    await page.screenshot({path:'../terrain-review-'+(process.env.REVIEW_TAG||'base')+'-'+name+'.jpg',quality:84})
    console.log(name)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}

