import {chromium} from '../../v2/node_modules/playwright-core/index.mjs'
import {createServer} from 'node:http'
import {readFileSync,writeFileSync} from 'node:fs'
import {once} from 'node:events'
const A=process.env.A,out={},save=()=>writeFileSync(A+'/visual.json',JSON.stringify(out,null,1))
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--mute-audio','--disable-dev-shm-usage']})
let stage
const web=createServer((req,res)=>{if(req.url.startsWith('/Solo.html')){res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'});res.end(readFileSync(stage+'/Solo.html'))}else{res.writeHead(204);res.end()}})
web.listen(0,'127.0.0.1');await once(web,'listening');const base='http://127.0.0.1:'+web.address().port+'/'
async function play(v,mobile){
 stage=v===91?'../graphics/stage-v91-b':'../graphics/stage-lab92'
 let tag='v'+v+(mobile?'-phone':'-pc')
 let row=out[tag]={revision:readFileSync(stage+'/private-build.txt','utf8').trim(),errors:[],screens:[]}
 let p=await browser.newPage(mobile?{viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'}:{viewport:{width:1060,height:705}})
 const capture=async(label)=>{
   const pic=tag+'-'+label+'.jpg'
   await p.waitForTimeout(550)
   const data=await p.evaluate(()=>{
    const {game:g,panels}=testGame
    const box=e=>e?['x','y','width','height'].map(k=>Math.round(e.getBoundingClientRect()[k])):null
    const controls=[...document.querySelectorAll('button')].filter(b=>{const r=b.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(b).visibility!=='hidden'})
    return {touch:document.documentElement.classList.contains('touch-play'),hp:g.hero.hp,position:[g.hero.x,g.hero.z],tab:panels.tab,dialog:box(document.querySelector('dialog[open]')),bank:g.atBank,bag:g.bag,stash:g.stash,buttons:controls.length,bookRows:document.querySelectorAll('dialog[open] .skill-entry').length,skillBtns:document.querySelectorAll('[data-action="skillBook"]').length,offscreen:controls.filter(b=>{let r=b.getBoundingClientRect();return r.top<0||r.bottom>innerHeight||r.left<0||r.right>innerWidth}).slice(0,7).map(b=>[b.title||b.ariaLabel||b.dataset.action,box(b)])}
   })
   await p.screenshot({path:A+'/'+pic,type:'jpeg',quality:90,timeout:60000})
   row.screens.push({pic,...data});save();console.log(pic,data.touch,data.position,data.bank,data.bookRows,data.bag,data.stash)
 }
 p.setDefaultTimeout(30000)
 p.on('pageerror',e=>{row.errors.push(e.message.slice(0,120));save()})
 await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
 try{
  await p.goto(base+'Solo.html?profile=normal#test',{waitUntil:'domcontentloaded',timeout:80000})
  await p.waitForFunction(()=>window.testGame?.game?.woodland?.trees.length&&document.querySelector('#world canvas')&&document.querySelector('#saveStatus')?.textContent?.startsWith('Normal'),null,{timeout:110000})
  await capture('start')
  const click=async(sel)=>{let b=p.locator(sel).first(); if(mobile)await b.tap();else await b.click()}
  if(!mobile&&v===92){await p.setViewportSize({width:854,height:530});await capture('narrow');await p.setViewportSize({width:1060,height:705})}
  if(v===91)return
  try{
   await click(mobile?'#touch-layout button[aria-label="skills"]':'button.menuBtn[title="Skills"]')
   await p.locator('[data-action="skillBook"]').first().waitFor({state:'visible',timeout:14000})
   await capture('skills')
   const choose=await p.evaluate(()=>[...document.querySelectorAll('[data-action="skillBook"]')].map(b=>b.dataset.value).find(s=>s.includes('min'))||'attack')
   await click('[data-action="skillBook"][data-value="'+choose+'"]')
   await p.waitForSelector('dialog[open] .skill-entry',{timeout:15000})
   await capture('book')
   await p.keyboard.press('Escape')
  }catch(e){row.errors.push('skill probe '+e.message.slice(0,210));save();await capture('skillcheck');await p.keyboard.press('Escape')}
  if(!mobile){
   await p.keyboard.press('i');await p.keyboard.press('b')
   try{
    await p.waitForSelector('[data-action="banktab"]',{timeout:80000})
    await capture('bank')
    await click('[data-action="deposit"]')
    await p.waitForFunction(()=>testGame.game.stash.length===1,null,{timeout:12000})
    row.deposited=await p.evaluate(()=>[...testGame.game.stash])
    await click('[data-action="banktab"][data-value="withdraw"]')
    await click('[data-action="withdraw"]')
    await p.waitForFunction(()=>testGame.game.stash.length===0&&testGame.game.bag.length===1,null,{timeout:12000})
    row.withdrawn=await p.evaluate(()=>[...testGame.game.bag]);save()
   } catch(e){row.errors.push('bank probe '+e.message.slice(0,200));await capture('bankcheck')}
  }
 }catch(e){row.errors.push(e.message.slice(0,180));console.log(tag,row.errors)}
 finally{save();await p.close()}
}
try{await play(92,false);await play(92,true);await play(91,false)}finally{await browser.close();web.close();save()}
