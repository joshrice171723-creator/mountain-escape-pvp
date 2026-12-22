import {dungeonTraining} from './dungeon-test-player.mjs'
import {chromium} from 'playwright-core'
import {DUNGEONS} from './dungeons.js'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {createServer} from 'node:http'
const output=resolve(process.env.RIFT_TEST_OUTPUT??'../outputs')
const folder=mkdtempSync(join(tmpdir(),'mep-browser-'))
const child=spawn(process.execPath,['server.mjs'],{stdio:['ignore','pipe','inherit'],
 env:{...process.env,RIFTMARCH_DATA:folder,RIFTMARCH_PORT:'43598',RIFT_TEST_OUTPUT:output,RIFTMARCH_PRACTICE:'off',RIFTMARCH_PUBLIC_ORIGIN:'',RIFTMARCH_REVIEW:'off'}})
const solo=createServer((req,res)=>{
  if(req.url.startsWith('/play')){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(readFileSync(join(output,'Solo.html')))}
  else {res.writeHead(204);res.end()}
})
solo.listen(43599,'127.0.0.1')
let browser
try{
  await once(child.stdout,'data',{signal:AbortSignal.timeout(20000)})
  console.log('Build',readFileSync(join(output,'private-build.txt'),'utf8').trim())
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH??'/usr/bin/chromium',headless:true,
    args:['--enable-unsafe-swiftshader','--mute-audio','--disable-dev-shm-usage']})
  const failures=[]
  for(const [mode,url] of [['Realm','http://127.0.0.1:43598/play#test'],['Solo','http://127.0.0.1:43599/play?profile=normal#test']]){
    const page=await browser.newPage({viewport:{width:960,height:600}})
    const errors=[]
    page.on('response',r=>{if(r.status()>=400)console.log(mode,r.status(),new URL(r.url()).pathname)})
    page.on('pageerror',err=>{if(errors.length<4)errors.push(err.stack?.slice(0,550)??err.message)})
    page.on('console',m=>{if(m.type()==='error'&&errors.length<4&&!m.text().includes('favicon'))errors.push(m.text().slice(0,250)+' '+m.location().url.slice(0,90))})
    try{
      await page.goto(url,{waitUntil:'domcontentloaded',timeout:180000})
      await page.waitForFunction(online=>window.testGame?.view?.renderer?.info?.render?.calls>0&&(!online||testGame.game.connected),mode==='Realm',{timeout:180000})
      const status=await page.evaluate(()=>({online:!!testGame.game.online,hp:testGame.game.hero.hp,calls:testGame.view.renderer.info.render.calls}))
      assert.equal(status.online,mode==='Realm')
      assert(status.hp>0&&status.calls>0)
      console.log(mode,status)
      if(mode==='Solo'){
        await page.evaluate(({p,training})=>{
          const {game:g}=testGame
          Object.assign(g,training)
          g.stats()
          Object.assign(g.hero,{x:p.x,z:p.z})
          g.enterGate(p.id)
        },{p:DUNGEONS[7].gates[0],training:dungeonTraining(DUNGEONS[7].minCombat)})
        await page.waitForFunction(()=>testGame.game.run?.d.index===7&&document.querySelector('[aria-label="Party loot and recovery"]'),null,{timeout:180000})
        console.log('Rendered Vault',await page.evaluate(()=>[testGame.game.rivals.length,document.querySelector('[aria-label="Party loot and recovery"]').innerText]))
      }
    }catch(error){errors.push(error.message.slice(0,300));console.log('DOM',await page.evaluate(()=>({text:document.body.innerText.slice(0,400),index:window.testGame?.game?.run?.d?.index,pane:!!document.querySelector('[aria-label="Party loot and recovery"]')})).catch(()=>'unavailable'))}
    if(errors.length)failures.push({mode,errors})
    await page.close()
  }
  assert.deepEqual(failures,[])
}finally{
  solo.close()
  await browser?.close()
  if(child.exitCode===null&&child.signalCode===null){const done=once(child,'exit');child.kill();await done}
  rmSync(folder,{recursive:true,force:true})
}
