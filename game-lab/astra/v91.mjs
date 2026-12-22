import {chromium} from '../../v2/node_modules/playwright-core/index.mjs'
import {createServer} from 'node:http'
import {readFileSync,writeFileSync} from 'node:fs'
import {once} from 'node:events'
const A=process.env.A,out={},save=()=>writeFileSync(A+'/live-check.json',JSON.stringify(out,null,1))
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
  await p.waitForFunction(()=>window.testGame?.game?.hero?.hp>0&&document.querySelector('#world canvas'),null,{timeout:110000})
  const probe=async(w,h,label,shot=false)=>{
   await p.setViewportSize({width:w,height:h})
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   const details=await p.evaluate(()=>{
     const status=q=>{
       const b=document.querySelector(q)
       if(!b)return {found:false}
       const s=getComputedStyle(b),r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,o=document.elementFromPoint(x,y)
       return {box:[r.x,r.y,r.width,r.height].map(Math.round),shown:b.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}),hit:!!o&&b.contains(o),cover:o?.closest('button,aside,#hud,canvas,dialog')?.id||o?.tagName}
     }
     return {touch:document.documentElement.classList.contains('touch-play'),hp:status('.life'),map:status('#miniWalk'),belt:status('#belt [data-belt-slot="0"]'),zone:status('#zone h1'),skills:status('button.menuBtn[title="Skills"]'),chat:status('.realmChat'),slots:[...document.querySelectorAll('[data-belt-slot]')].filter(e=>e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})).length}
   })
   row.screens.push({label,w,h,...details});save()
   console.log(tag,label,'hp map slot hit',details.hp.shown,details.map.shown,details.belt.shown,details.belt.hit,details.slots)
   if(shot)await p.screenshot({path:A+'/'+tag+'-'+label+'.jpg',type:'jpeg',quality:90,timeout:60000})
  }
  row.fresh=await p.evaluate(()=>{const {game:g}=testGame;return {woodcraft:typeof g.woodcraft,trees:g.woodland?.trees?.length??0,kit:g.kitClaimed,hp:g.hero.hp,combat:g.hero.level,skills:g.levels,inventory:g.bag,status:document.querySelector('#saveStatus')?.textContent?.trim(),eligible:g.rivals.filter(a=>a.hp>0&&!a.dormant&&!a.mineSlot&&!a.boss&&a.species&&a.z<0&&a.level<=4&&Math.hypot(a.x-.5,a.z+2.5)<=29).length}})
  await probe(1060,705,'large',true)
  await probe(854,530,'small',true)

  await probe(1060,705,'restore')
  await probe(854,530,'again')


  if(v===92){
   await p.locator('button.menuBtn[title="Skills"]').click()
   const last=p.locator('.skill-matrix [data-action=skillBook]').last()
   await last.scrollIntoViewIfNeeded()
   row.last=await last.getAttribute('data-value');await last.click()
   row.bookTitle=await p.locator('dialog[open]').first().innerText({timeout:18000}).then(t=>t.slice(0,110))
   await p.keyboard.press('Escape')
   await p.locator('.skill-matrix [data-value=mining]').first().click({timeout:14000})
   const entry=p.locator('dialog[open] .skill-entry').last()
   await entry.scrollIntoViewIfNeeded({timeout:15000})
   row.entry=await entry.innerText()
   row.entryShown=await entry.evaluate(e=>{const q=e.getBoundingClientRect();return q.top>0&&q.bottom<=innerHeight})
  }
 }catch(e){row.errors.push(e.message.slice(0,220));console.log(tag,row.errors)}
 finally{save();await p.close()}
}
try{await play(91,false)}finally{await browser.close();web.close();save()}
