import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {once} from 'node:events'
import assert from 'node:assert/strict'

const cwd=resolve(process.argv[2]||'.')
const stage=resolve(process.argv[3]||join(cwd,'stage'))
const output=resolve(process.argv[4]||'../audit/v88/client')
const revision=readFileSync(join(stage,'private-build.txt'),'utf8').trim()
mkdirSync(output,{recursive:true})
const data=mkdtempSync(join(tmpdir(),'adventure-client-'))
const env={...Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^RIFT(MARCH)?_/i.test(k))),RIFT_TEST_OUTPUT:stage,RIFTMARCH_ADVENTURE:'on',RIFTMARCH_DATA:data,RIFTMARCH_PORT:'43781'}
const origin='http://127.0.0.1:43781'
const proc=spawn(process.execPath,['server.mjs'],{env,cwd,stdio:['ignore','pipe','inherit']})
const exit=once(proc,'exit')
let browser,a,b,track=0
const faults=[],stats={revision}
function watch(p,name){
 p.setDefaultTimeout(240000)
 p.on('domcontentloaded',()=>console.log(name,p.url().split('/').at(-1),'DOM',new Date().toISOString()))
 p.on('response',r=>{if(r.url().endsWith('/adventure/join'))console.log(name,'join',r.status(),new Date().toISOString())})
 p.on('pageerror',error=>{faults.push(error.message);console.log(name,'error',error.message.slice(0,160))})
 p.on('response',r=>{if(r.status()>=400&&r.status()!==410)console.log(name,r.url().slice(0,80),r.status())})
 p.on('websocket',s=>s.on('framereceived',()=>track++))
}
const click=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'}).first().click()
const shot=(p,name)=>p.screenshot({path:join(output,name+'.jpg'),quality:86,timeout:90000})
async function ready(p,name,start,mobile=false){
 await p.waitForURL('**/adventure/play')
 await p.waitForSelector('#world canvas',{state:'attached'})
 await p.waitForSelector('.adventure-loading',{state:'detached'})
 console.log('First frame',name,Date.now()-start)
 await p.waitForSelector('#graphics-panel .folio',{state:'attached'})
 await p.waitForFunction(()=>!document.querySelector('#connection')?.textContent,undefined,{polling:350})
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r())))
 const result=await p.evaluate(()=>{
   const box=s=>{const q=document.querySelector(s);if(!q)return null;const {x,y,width,height}=q.getBoundingClientRect();return [x,y,width,height].map(Math.round)}
   const root=document.documentElement
   return {mobile:root.classList.contains('mobile-device'),classes:root.className,testHook:!!window.testGame,
    version:document.querySelector('.clientVersion')?.textContent,world:box('#world canvas'),map:box('#miniMap'),graphics:box('#graphics'),touch:box('.tl-left'),badText:/Ã|â€|Â·/.test(document.body.innerText)}
 })
 stats[name]={...result,startupMs:Date.now()-start}
 console.log(name,JSON.stringify(stats[name]))
 await shot(p,name)
 assert.equal(result.mobile,mobile)
 if(!mobile)assert(result.version.includes(revision.slice(0,8))&&result.version.endsWith('Adventure'))
 assert(!result.testHook&&result.world[2]>0&&result.map[2]>0&&!result.badText)
 if(mobile)assert(result.touch[2]>0)
 else assert(!result.touch?.[2])
}
try{
 await Promise.race([once(proc.stdout,'data',{signal:AbortSignal.timeout(20000)}),exit.then(()=>{throw Error('server stopped')})])
 browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--mute-audio','--disable-dev-shm-usage']})
 a=await browser.newPage({viewport:{width:1366,height:768}})
 watch(a,'host')
 await a.goto(origin+'/adventure')
 await a.getByLabel('Character name').waitFor()
 await a.evaluate(()=>document.fonts.ready)
 await shot(a,'lobby')
 await a.getByLabel('Character name').fill('Marten')
 await click(a,'Customize appearance')
 await a.locator('select[name=hair]').selectOption({label:'High knot'})
 await a.locator('select[name=hairColor]').selectOption({label:'Silver'})
 await a.locator('select[name=skin]').selectOption({label:'Chestnut'})
 await shot(a,'appearance')
 await click(a,'Done')
 assert.equal(await a.getByLabel('Character name').inputValue(),'Marten')
 await click(a,'Create character')
 await click(a,/Host a world/i)
 await a.getByLabel('World name').fill('Thorn Pass')
 let start=Date.now()
 await click(a,'Start hosting')
 await ready(a,'host',start)
 await a.keyboard.press('F10')
 await a.waitForFunction(()=>document.documentElement.classList.contains('hide-game-ui'),null,{timeout:20000})
 for(const id of ['#hud','#field-dock','#miniMap'])assert(!await a.locator(id).isVisible(),id)
 await a.waitForFunction(()=>document.querySelector('#world canvas').getBoundingClientRect().height>=innerHeight-1,null,{timeout:25000})
 await shot(a,'clean')
 await a.keyboard.press('Escape')
 await a.locator('#miniMap').waitFor({state:'visible',timeout:20000})
 console.log('PASS clean capture and Escape restore')
 await a.keyboard.down('ArrowUp');await a.waitForTimeout(1350);await a.keyboard.up('ArrowUp')
 await a.locator('#graphics').click()
 assert.equal(await a.locator('#visitShop,.experience,#fight-tools').count(),0)
 assert.equal(await a.locator('#weather-effects').isChecked(),false)
 assert.equal(await a.locator('#fog-effects').isChecked(),false)
 await shot(a,'settings')
 await click(a,'World controls')
 const d=a.locator('.adventure-settings')
 assert.equal(await d.locator('select').count(),0)
 await click(d,'Close')
 if(await a.locator('#graphics-panel').isVisible())await a.locator('#graphics').click()
 b=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,
   userAgent:'Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 Chrome/134.0.0.0 Mobile Safari/537.36'})
 watch(b,'guest')
 await b.goto(origin+'/adventure')
 await b.getByLabel('Character name').fill('Pike')
 await click(b,'Create character')
 await click(b,/Join a world/i)
 await shot(b,'join')
 start=Date.now()
 await click(b,/Thorn Pass/)
 await ready(b,'guest',start,true)
 await a.bringToFront()
 const status=async p=>p.evaluate(()=>fetch('/adventure/status',{method:'POST',headers:{'content-type':'application/json'},body:'{}'}).then(r=>r.json()))
 assert.equal((await status(a)).current.count,2)
 assert.equal((await status(b)).current.owner,false)
 assert((await b.locator('body').innerText()).includes('Marten'),'Guest cannot see the host name')
 await shot(a,'together')
 if(!await a.locator('#graphics-panel').isVisible())await a.locator('#graphics').click()
 await click(a,'World controls')
 await click(d,'End session')
 await click(d,'End session')
 await a.waitForURL('**/adventure')
 await b.bringToFront()
 await b.getByText('Return to lobby',{exact:true}).waitFor()
 await b.getByText('Return to lobby',{exact:true}).click()
 await b.waitForURL('**/adventure')
 const guest=await status(b)
 assert.equal(guest.player.name,'Pike')
 assert.equal(guest.current,null)
 const saved=await status(a)
 assert.equal(saved.player.name,'Marten')
 const hero=saved.characters[0]
 assert.deepEqual(hero.hosted.appearance,{sex:0,hair:3,hairColor:4,skin:4,eyes:0,beard:1})
 assert.equal(hero.solo.savedAt,null)
 console.log('PASS custom appearance saved on hosted character')
 assert(track>4)
 assert.deepEqual(faults,[])
 stats.frames=track
 writeFileSync(join(output,'result.json'),JSON.stringify(stats,null,2))
 console.log('PASS desktop and phone, late join, host shutdown and saves',track)
}catch(e){
 console.error(String(e).slice(0,500))
 for(const [p,name] of [[a,'host-failed'],[b,'guest-failed']])if(p&&!p.isClosed()){
   console.log(name,await p.evaluate(()=>document.body.innerText.slice(-325)).catch(()=>'-'))
   await shot(p,name).catch(()=>{})
 }
 throw e
}finally{
 await browser?.close()
 if(proc.exitCode==null)proc.kill('SIGTERM')
 await exit
 rmSync(data,{recursive:true,force:true})
}
