import {chromium} from '../v2/node_modules/playwright-core/index.mjs'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {rmSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createServer} from 'node:net'
import {createServer as http} from 'node:http'
const local=http((req,res)=>{if(req.url.startsWith('/Solo.html')){res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'});res.end(readFileSync(stage+'/Solo.html'))}else{res.writeHead(204);res.end()}})
const parent=resolve('../game-lab/results'),stage=resolve(process.env.LAB_STAGE||'../outputs')
const rev=readFileSync(stage+'/private-build.txt','utf8').trim()
let child,browser,dir
const out={rev,errors:[],visits:[]}
const write=()=>writeFileSync(parent+'/browser.json',JSON.stringify(out,null,2))
try{
 browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--mute-audio','--disable-dev-shm-usage']})
 local.listen(0,'127.0.0.1');await once(local,'listening');const solo='http://127.0.0.1:'+local.address().port+'/Solo.html'
 async function fresh(base,tag){
  const p=await browser.newPage({viewport:{width:1060,height:705}})
  p.setDefaultTimeout(105000)
  p.on('pageerror',e=>{out.errors.push([tag,e.message.slice(0,230)]);console.log(out.errors.at(-1));write()})
  await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
  return p
 }
 async function ready(p,name){
  try{
   await p.waitForFunction(()=>document.querySelector('#world canvas')&&/^(Normal|Realm)/.test(document.querySelector('#saveStatus')?.textContent)&&document.querySelector('.life')?.getAttribute('aria-label')?.startsWith('Health 10 of 10'),null,{timeout:90000})
  }catch(e){console.log('check',await p.evaluate(()=>[document.querySelector('.life')?.outerHTML?.slice(0,540),document.querySelector('#saveStatus')?.textContent,document.body.innerText.slice(0,180)]));throw e}
  const row=await p.evaluate(()=>({life:document.querySelector('.life').textContent.trim(),level:document.querySelector('#combatLvl b').textContent,status:document.querySelector('#saveStatus').textContent.trim(),draw:document.querySelector('#world canvas').width,normal:location.search.includes('normal'),online:window.testGame?.game?.online,connected:window.testGame?.game?.connected}))
  console.log(name,JSON.stringify(row));out.visits.push({name,...row});write()
  assert(row.draw>400)
 }
 if(process.argv[2]!=='realm'){
 const p=await fresh(solo.split('/Solo')[0]+'/','Solo')
 await p.goto(solo+'?profile=normal#test',{waitUntil:'domcontentloaded'})
 await ready(p,'Solo Normal')
 await p.waitForFunction(()=>window.testGame?.game?.woodland?.trees.length>0)
 await p.screenshot({path:parent+'/solo.png',timeout:90000})
 out.profile=await p.evaluate(()=>{
    const {game:g}=window.testGame
    const log=g.woodland
    return {x:g.hero.x,z:g.hero.z,hp:g.hero.hp,craft:typeof g.woodcraft,available:log.trees.length,kit:g.kitClaimed}
 })
 assert.equal(out.profile.craft,'function')
 assert.equal(out.profile.kit,false)
 await p.evaluate(()=>testGame.game.woodcraft('axe'))
 await p.waitForFunction(()=>window.testGame.game.woodland?.axe==='Iron hatchet')
 await p.evaluate(()=>testGame.game.save())
 await p.screenshot({path:parent+'/axe.png',timeout:90000})
 await p.reload({waitUntil:'domcontentloaded'})
 await ready(p,'Solo reload')
 await p.waitForFunction(()=>window.testGame?.game?.woodland?.axe==='Iron hatchet')
 const position=await p.evaluate(()=>[testGame.game.hero.x,testGame.game.hero.z])
 assert.deepEqual(position,[out.profile.x,out.profile.z])
 out.hatchetSaved=true;out.positionSaved=true;write()
 await p.close()
 }
 if(process.argv[2]!=='solo'){
 const test=createServer();test.listen(0,'127.0.0.1');await once(test,'listening')
 const port=test.address().port,origin='http://127.0.0.1:'+port
 await new Promise(r=>test.close(r))
 dir=mkdtempSync('/tmp/mep-game-lab-')
 child=spawn(process.execPath,['server.mjs'],{stdio:['ignore','pipe','inherit'],env:{PATH:process.env.PATH,HOME:process.env.HOME,RIFT_TEST_OUTPUT:stage,RIFTMARCH_PORT:String(port),RIFTMARCH_DATA:dir,RIFTMARCH_PRACTICE:'off',RIFTMARCH_REVIEW:'off',RIFTMARCH_DEMO_SHOP:'off'}})
 assert.match(String((await once(child.stdout,'data',{signal:AbortSignal.timeout(16000)}))[0]),/Riftmarch ready/)
 const clients=[]
 for(let i=0;i<2;i++){
  const p=await fresh(origin+'/','realm')
  await p.goto(origin+'/play#test',{waitUntil:'domcontentloaded'})
  await ready(p,'Realm '+(i+1))
  if(!i)await p.screenshot({path:parent+'/realm.png',timeout:90000})
  clients.push(p)
 }
 const ids=await Promise.all(clients.map(p=>p.evaluate(()=>testGame.game.packOwner)))
 assert(ids[0]&&ids[1]&&ids[0]!==ids[1])
 for(const [i,p] of clients.entries())await p.waitForFunction(peer=>testGame.game.actors.some(hero=>hero.id===peer&&hero.player&&hero.hp===100&&hero.maxHp===100),ids[1-i],{timeout:35000})
 out.bothPeersVisible=true;out.peersFullPercent=100;write()
 await clients[0].reload({waitUntil:'domcontentloaded'})
 await ready(clients[0],'Realm reload')
 assert.equal(await clients[0].evaluate(()=>testGame.game.packOwner),ids[0])
 out.distinct=true;out.sameOnReload=true
 }
 assert(!out.errors.length);out.ok=true;write()
}finally{
 if(child&&child.exitCode===null&&child.signalCode===null){const done=once(child,'exit');child.kill();await done}
 local.close();await browser?.close()
 if(dir?.startsWith('/tmp/mep-game-lab-'))rmSync(dir,{recursive:true,force:true})
}

