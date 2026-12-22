import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const dir=await mkdtemp('../qa-outrider-')
await writeFile(dir+'/test-player.txt','p1')
const port='43256'
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,RIFTMARCH_DATA:dir,RIFTMARCH_PORT:port},stdio:['ignore','pipe','inherit']})
let browser
try{
 await once(server.stdout,'data')
 browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--mute-audio']})
 const page=await browser.newPage({viewport:{width:1050,height:710}})
 const errors=[]
 page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(-300))})
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 if(process.argv[2])await page.route('**/studio/studio-outrider.glb',r=>r.fulfill({path:resolve(process.argv[2]),contentType:'model/gltf-binary'}))
 await page.goto('http://127.0.0.1:'+port+'/#test')
 await page.waitForFunction(()=>window.testGame?.game?.connected)
 await page.evaluate(()=>window.testGame.view.setTrial(true))
 await page.waitForFunction(()=>window.testGame.view.models.get('hero')?.custom)
 await page.locator('.life.immortal').waitFor()
 await page.evaluate(()=>{
  const {game,view}=window.testGame
  if(game.panel)game.panel=null
  view.previewOutfit()
  window.mockPose={moving:false,attack:0}
  const m=view.models.get('hero'),original=m.update
  m.update=data=>original({...data,...window.mockPose})
 })
 for(const [key,angle,attack,weapon,shield,moving] of [['front',.06,0],['back',2.97,0],['sword',.31,0,'sword1','shield1'],['slash',1.22,.53,'sword1'],['stride',-.86,0,'bow1',null,true],['staff',.21,0,'staff1']]){
  await page.evaluate(([angle,attack,weapon,shield,moving])=>{
   const {game,view}=window.testGame
   view.yaw=game.hero.yaw+angle
   window.mockPose={attack,moving:!!moving,style:weapon==='bow1'?'ranged':weapon==='staff1'?'magic':'melee',equipped:{weapon,shield},armed:!!weapon}
  },[angle,attack,weapon,shield,moving])
  await page.waitForFunction(expected=>{
   const m=window.testGame.view.models.get('hero')
   return !expected || !!m.root.getObjectByName(expected)?.isMesh
  },weapon?(weapon==='staff1'?'Staff':'Weapon'):null)
  await page.waitForTimeout(240)
  await page.screenshot({path:'../outrider-'+key+'.png'})
 }
 console.log(await page.evaluate(()=>{
  const {view}=window.testGame,m=view.models.get('hero')
  const s=m.root.getObjectByName('Outrider'),w=s.geometry.attributes.skinWeight
  let err=0
  for(let i=0;i<w.count;i++)err=Math.max(err,Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1))
  if(err>.00001)throw Error('Bad skin weights')
  return {triangles:s.geometry.index.count/3,weightError:err,bones:s.skeleton.bones.length}
 }))
 await page.keyboard.press('Escape')
 await page.locator('#graphics').click()
 await page.locator('#outrider').uncheck()
 await page.waitForFunction(()=>!window.testGame.view.models.get('hero').custom)
 await page.locator('#outrider').check()
 await page.waitForFunction(()=>window.testGame.view.models.get('hero').custom)
 await page.reload()
 await page.waitForFunction(()=>window.testGame?.view.models.get('hero')?.custom)
 assert.deepEqual(errors,[])
 console.log('Outrider preview, stance, toggle, rejoin and status passed')
}finally{await browser?.close();server.kill()}
