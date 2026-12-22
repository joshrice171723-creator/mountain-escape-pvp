import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const [stage,out,kind='town']=process.argv.slice(2)
const revision=readFileSync(stage+'/private-build.txt','utf8').trim()
const html=readFileSync(stage+'/Solo.html','utf8')
assert(html.includes(revision))
mkdirSync(out,{recursive:true})
const tablet=kind==='tablet'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--mute-audio','--disable-dev-shm-usage']})
const errors=[],frames=[]
try{
 const p=await browser.newPage(tablet?{viewport:{width:1180,height:820},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPad; CPU OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1'}:{viewport:{width:1250,height:760}})
 p.on('pageerror',e=>{errors.push(e.message);console.log('page error',e.message.slice(0,240))})
 await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.fulfill({status:204}))
 await p.goto('http://127.0.0.1:43734/play?profile=normal#test',{waitUntil:'domcontentloaded',timeout:90000})
 await p.waitForFunction(()=>window.testGame?.view?.renderer.info.render.calls>0,null,{timeout:145000})
 console.log('ready',revision)
 p.setDefaultTimeout(65000)
 const shot=async (name)=>{
   const data=await p.evaluate(()=>{
     const {view:v,panels}=testGame,doc=document.documentElement
     const rect=e=>{if(!e)return;const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(Math.round)}
     const box=s=>rect(document.querySelector(s))
     const buttons=[...document.querySelectorAll('#touch-layout .tl-left button,#touch-layout .tl-right button,#touch-layout .tl-quick button')]
     const misses=buttons.filter(b=>{
       const [x,y,w,h]=rect(b)
       return w*h&&!b.contains(document.elementFromPoint(x+w/2,y+h/2))
     }).map(e=>e.title)
     const over=[...document.querySelectorAll('dialog.skill-volume[open] .skill-page,dialog.skill-volume[open] .skill-tools,dialog.skill-volume[open] .skill-toolbar,#dock-content')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth])
     return {w:innerWidth,h:innerHeight,touch:doc.classList.contains('touch-play'),mobile:doc.classList.contains('mobile-device'),
       dock:panels.tab,fold:panels.folded,classes:doc.className,book:box('.skill-volume[open]'),items:box('#field-dock'),map:box('#miniMap'),world:box('#world canvas'),rails:box('.tl-right'),misses,over,gl:v.renderer.getContext().getError()}
   })
   await p.screenshot({path:out+'/'+name+'.jpg',quality:93,timeout:155000})
   frames.push({name,...data})
   writeFileSync(out+'/results.json',JSON.stringify({revision,frames,errors},null,2))
   console.log(name,JSON.stringify(data))
   assert.equal(data.gl,0)
   assert.equal(data.touch,tablet||data.w<1024||data.h<600)
   assert.equal(data.mobile,tablet)
   assert.equal(data.rails[2]>0,data.touch)
   if(!data.book&&!name.includes('compare')&&!name.includes('mastery'))assert.deepEqual(data.misses,[])
 }
 const resize=async(width,height)=>{
   await p.setViewportSize({width,height})
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
 }
 const openSkill=async id=>{
   if(await p.evaluate(()=>testGame.panels.folded||testGame.panels.tab!=='skills')){
     if(await p.evaluate(()=>document.documentElement.classList.contains('touch-play')))await p.locator('.tl-right button[aria-label="skills"]').click()
     else await p.locator('#menus button[data-tip="Skills"]').click()
   }
   if(!id)return
   await p.locator('.skill-matrix button[data-value="'+id+'"]').click()
   await p.locator('dialog.skill-volume[open]').waitFor()
   assert.equal(await p.locator('#skill-book-title').count(),1)
 }
 await p.evaluate(()=>{
   const {game:g,view:v}=testGame
   if(g.online||g.testImmortal)throw Error('Isolated solo only')
   if(v.quality!=='low')v.setQuality('low')
   const m=g.townMerchants.find(a=>a.id==='merchant')||g.merchant
   Object.assign(g.hero,{x:m.x,z:m.z})
   g.claimKit()
   Object.assign(g.hero,{x:.5,z:2.5})
   v.resetCamera();v.yaw=Math.PI;v.setZoom(1.35)
 })
 if(tablet){
   await openSkill()
   await shot('tablet-grid')
   await openSkill('magic')
   await shot('tablet-book')
   await p.locator('button[data-close]').filter({visible:true}).first().click()
   await resize(820,1180)
   await shot('tablet-portrait')
 }else{
   await openSkill()
   await shot('skills')
   await openSkill('smith')
   const search=p.getByRole('searchbox',{name:'Search requirements'})
   await search.fill('iron')
   await shot('smith')
   await resize(844,390)
   assert.equal(await search.inputValue(),'iron')
   await shot('landscape-book')
   await p.keyboard.press('Escape')
   await shot('landscape')
   await resize(390,844)
   await shot('phone')
   await openSkill('attack')
   await search.fill('sword')
   await shot('phone-book')
   await p.locator('.skill-tabs button[data-page="left"]').click()
   await shot('phone-xp')
   await p.locator('.skill-volume [data-return]').click()
   await p.locator('.tl-right button[aria-label="inventory"]').click()
   await shot('phone-pack')
   await resize(1024,600)
   await shot('desktop-return')
   await resize(1250,760)
   await p.keyboard.press('i')
   const axe=p.locator('#field-dock .fp-cell[data-item^="hatchet"] .fp-slot').first()
   if(await axe.count()){
     await axe.hover()
     if(await p.locator('.fp-stats .gear-delta').count())await shot('compare')
   }
   await p.mouse.move(300,400)
   await p.keyboard.press('k')
   await p.locator('#field-dock [data-utility="masteries"]').click()
   await shot('mastery')
   await p.keyboard.press('Escape')
   const activate=async (selector)=>p.locator(selector).first().click()
   const beltButtons='#belt button[data-belt-slot]'
   const verifyBelt=async()=>{
     assert.equal(await p.locator(beltButtons).count(),14)
     await p.evaluate(()=>{
       const strip=document.querySelector('#combatStrip')
       const box=strip.getBoundingClientRect()
       const belt=document.querySelector('#belt').getBoundingClientRect()
       const keys=[...document.querySelectorAll('#belt>button:not([hidden]),#edit-belt')]
       const missing=keys.filter(b=>{
         const r=b.getBoundingClientRect()
         return r.width*r.height===0||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
       })
       if(missing.length||box.bottom>belt.y+1)throw Error('Blocked belt controls '+JSON.stringify([missing.map(b=>b.title),box,belt]))
       const meter=document.getElementById('weapon-ready')
       if(!meter.textContent||parseFloat(getComputedStyle(meter).fontSize)<11)throw Error('Weapon time unavailable')
     })
   }
   await verifyBelt()
   await activate('#edit-belt')
   await shot('action-editor')
   await p.keyboard.press('Escape')
   await activate('#belt [data-action-kind=empty]')
   await p.locator('#belt-setup select').last().selectOption('run')
   await activate('#belt-setup button[type=button]')
   assert.equal(await p.locator('#belt [data-belt-slot="0"]').getAttribute('data-action-kind'),'run')
   await activate('#belt .set-switch')
   assert.equal((await p.locator('#belt .set-switch small').textContent()),'2/2')
   await activate('#belt .set-switch')
   await verifyBelt()
   await shot('belt')
   await activate('#graphics')
   await shot('settings')
   await p.keyboard.press('Escape')
   await p.evaluate(()=>testGame.panels.open('skills'))
   await activate('#field-dock [data-action=pvpPoints]')
   const pt=await p.evaluate(()=>testGame.game.points)
   assert.ok(pt>0)
   await activate('#field-dock [data-action=train][data-value=attack]')
   assert.equal(await p.evaluate(()=>testGame.game.points),pt-1)
   await shot('points')
   await activate('#field-dock [data-action=allSkills]')
   await activate('#field-dock .skill-matrix [data-action=fieldTraps]')
   await shot('traps')
   await p.keyboard.press('Escape')
   await p.evaluate(()=>{
     const {panels,game:g}=testGame
     Object.assign(g.hero,{x:g.vault.x-1.6,z:g.vault.z})
     if(!g.atBank)throw Error('Not at vault')
     panels.open('inventory')
     panels.open('bank')
   })
   await shot('bank')
   const counts=()=>p.evaluate(()=>{
     const g=testGame.game
     return [g.bag,g.stash].map(a=>a.filter(k=>k==='food').length)
   })
   const before=await counts()
   assert.ok(before[0]>0)
   await activate('#field-panels .fp-cell[data-item="food"] [data-action=deposit]')
   const banked=await counts()
   assert.ok(banked[1]>before[1]&&banked[0]<before[0])
   await activate('#field-panels [data-action=banktab][data-value=withdraw]')
   await activate('#field-panels .fp-cell[data-item="food"] [data-action=withdraw]')
   assert.deepEqual(await counts(),before)
   await p.evaluate(()=>{
     const {panels,game:g}=testGame
     panels.close()
     const m=g.townMerchants.find(a=>a.id==='merchant')||g.merchant
     Object.assign(g.hero,{x:m.x,z:m.z})
     panels.open('shop')
   })
   await shot('shop')
   await p.evaluate(()=>testGame.panels.close())
   await p.keyboard.press('m')
   await p.locator('#field-panels[data-panel=map] canvas').first().waitFor()
   await shot('atlas')
   await p.keyboard.press('Escape')
   assert.notEqual(await p.evaluate(()=>testGame.panels.current),'map')
 }
 assert.deepEqual(errors,[])
 assert.deepEqual(frames.flatMap(f=>f.over),[])
}finally{await browser.close()}