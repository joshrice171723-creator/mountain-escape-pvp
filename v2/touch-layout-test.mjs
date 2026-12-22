// Isolated UI only. Run via flock /tmp/mep-visual.lock node touch-layout-test.mjs
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const cwd=new URL('./',import.meta.url)
const read=file=>readFile(new URL(file,cwd),'utf8')
const styles=['phone-controls','touch-layout','hud','training-cues','expedition-loot','panels','skill-book','mastery-book','social-ui','hud-finish','equipment-polish','enamel','social-polish','world-hud','energy','bag','field-frame']
const css=(await read("node_modules/@fontsource/barlow-condensed/latin-700.css")).replaceAll("./files/","/node_modules/@fontsource/barlow-condensed/files/")+(await Promise.all(styles.map(s=>read(s+'.css')))).join('\n')
const template=(await read('index.html')).split('<script>')[0].replace('<!--CSS-->','<style>'+css+'</style><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>')
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox','--mute-audio']})
try{
 const errors=[]
 async function setup(page,preview=false){
 page.setDefaultTimeout(3500)
 page.on('requestfailed',r=>console.warn('failed',r.url().slice(0,100)))
 page.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,130))})
 page.on('pageerror',e=>errors.push(e.message.slice(0,130)))
 await page.route('**/*',async route=>{
   const path=new URL(route.request().url()).pathname.slice(1)
   if(!path)return route.fulfill({body:template,contentType:'text/html'})
   if(/^node_modules\/@fontsource\/barlow-condensed\/files\/[\w-]+\.woff2$/.test(path))return route.fulfill({body:await readFile(new URL(path,cwd)),contentType:'font/woff2'})
   if(!/^[\w./-]+\.(m?js|json)$/.test(path)||path.includes('..'))return route.abort()
   if(path.endsWith('.json'))return route.fulfill({body:await read(path),contentType:'application/json'})
   const body=(await read(path)).replace(/^import\s+['"][^'"]+\.css['"];?/gm,'')
   return route.fulfill({body,contentType:'text/javascript'})
 })
 await page.goto('https://fixture.invalid/'+(preview?'#touch-preview':''))
 await page.evaluate(async()=>{
   const {mountTouchLayout}=await import('./touch-layout.js')
   const {mountStick}=await import('./phone-controls.js')
   const {createPanels}=await import('./panels.js')
   const {Game,ITEMS}=await import('./game.js')
   const {mountEnamel}=await import('./field-emblems.js')
   const {createSocialUI}=await import('./social-ui.js')
   const {createMap}=await import('./map.js')
   mountEnamel()
   const game=new Game({server:true}),view={}
   game.hero.bag=['sword5','bow5','staff5','helm5','boots5',...Array(30).fill('food')]
   game.hero.hp=95
   game.hero.maxHp=145
   game.hero.style='melee'
   const dock=createPanels(game,view)
   createSocialUI(game,()=>{})
   const stick=mountStick()
   createMap(game,view,()=>{})
   const find=s=>document.querySelector(s)
   find('#world').style.background='linear-gradient(120deg,#476540,#718653,#423824)'
   find('#miniWalk').style.background='radial-gradient(circle,#e2ba64,#49663c 40%,#314531)'
   find('#zone h1').textContent='Lost Highlands'
   find('#zone small b').textContent='WILD LEVEL 23 · Rain'
   find('#range').textContent='Fire · Fight Lv 2 to 48'
   find('#combatArea').textContent='⚔ MULTI COMBAT'
   const execute=id=>{
     if(['inventory','equipment','prayer','skills','spells'].includes(id))dock.open(id)
     if(['melee','ranged','magic'].includes(id))game.hero.style=id
     if(id==='run')game.running=!game.running
   }
   const tick=mountTouchLayout(game,dock,execute,ITEMS,100)
   window.fixture={dock,stick,game,tick}
   tick()
 })
 }
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 await setup(page,true)
 const step=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{window.fixture.tick();resolve()}))))
 async function resize(width,height){
   await page.setViewportSize({width,height})
   await step()
 }
 async function panel(tab){
   await page.evaluate(id=>window.fixture.dock.open(id),tab)
   await step()
 }
 const shot=async label=>{if(process.env.TL_SHOT)await page.screenshot({path:process.env.TL_SHOT+'-'+label+'.jpg',quality:85})}
 await resize(844,390)
 await panel('inventory')
 for(const [w,h] of [[844,390],[390,844],[740,360],[1023,768],[320,568],[568,320],[640,360],[768,1024],[375,667],[430,932],[932,430]]){
   await resize(w,h)
   const result=await page.evaluate(()=>{
     const rect=el=>{let {x,y,width,height}=el.getBoundingClientRect();return [x,y,width,height].map(Math.round)}
     const find=s=>document.querySelector(s)
     const all=s=>[...document.querySelectorAll(s)]
     const cells=all('.field-pack>*')
     const boxes=Object.fromEntries(['#miniMap','#zone','.tl-vitals','.tl-left','.tl-right','.tl-quick','#field-dock section','#dock-content'].map(sel=>[sel,rect(find(sel))]))
     const misses=cells.filter(el=>{const [x,y,w,h]=rect(el);return !el.contains(document.elementFromPoint(x+w/2,y+h/2))})
     const hidden=all('#touch-layout button').filter(el=>{
       const [x,y,w,h]=rect(el)
       return w&&!el.contains(document.elementFromPoint(x+w/2,y+h/2))
     }).map(el=>el.title)
     const overlaps=[]
     const entries=Object.entries(boxes).filter(([k])=>k!=='#dock-content')
     for(const [i,[a,[x,y,w,h]]] of entries.entries()){
       for(const [b,[u,v,r,s]] of entries.slice(i+1))if(x<u+r-1&&u<x+w-1&&y<v+s-1&&v<y+h-1)overlaps.push([a,b])
     }
     return {count:cells.length,misses:misses.length,hidden,overlaps}
   })
   assert.deepEqual(result,{count:35,misses:0,hidden:[],overlaps:[]},w+' × '+h+' '+JSON.stringify(result))
   if([844,390,320,568,1023].includes(w))await shot(w)
 }
 for(const [w,h] of [[844,390],[390,844],[768,1024]]){
   await resize(w,h)
   await panel('skills')
   await shot('skill'+w)
   await panel('equipment')
   await shot('gear'+w)
   await panel('prayer')
   await shot('prayer'+w)
   await panel('spells')
   await shot('spell'+w)
   const spell=await page.locator('.rune-sheet main button').first().boundingBox()
   assert(spell?.width>=40&&spell.height>=40,'Spells must stay tappable')
 }
 const active=()=>page.evaluate(()=>document.documentElement.classList.contains('touch-play'))
 const tab=async id=>{
   await page.locator('#touch-layout button[aria-label="'+id+'"]').click()
   await step()
 }
 await resize(844,390)
 await tab('skills')
 const skills=page.locator('#touch-layout button[aria-label="skills"]')
 for(const [w,h,touch] of [[390,844,true],[1023,600,true],[1024,600,true],[1240,599,true],[1280,720,true],[568,320,true]]){
   await resize(w,h)
   assert.equal(await active(),touch)
   assert(await page.evaluate(()=>window.fixture.dock.tab==='skills'&&!window.fixture.dock.folded))
   if(touch)assert.equal(await skills.getAttribute('aria-pressed'),'true')
 }
 await tab('skills')
 assert(await page.evaluate(()=>window.fixture.dock.folded))
 await tab('inventory')
 await tab('More')
 await shot('options')
 await tab('Stick')
 const pad=page.locator('#walkStick')
 const box=await pad.boundingBox()
 assert(box)
 await page.mouse.move(box.x+box.width*.85,box.y+box.height*.5)
 await page.mouse.down()
 assert(await page.evaluate(()=>window.fixture.stick.x>.8))
 await resize(390,844)
 await page.mouse.up()
 assert(await page.evaluate(()=>!window.fixture.stick.x&&!window.fixture.stick.z))
 await tab('ranged')
 assert.equal(await page.locator('#touch-layout button[aria-label="ranged"]').getAttribute('aria-pressed'),'true')
 await tab('Log')
 assert(await page.locator('.realmChat:not(.collapsed)').isVisible())
 assert(await page.evaluate(()=>[...document.querySelectorAll('.chatTabs button')].every(el=>{
   const r=el.getBoundingClientRect()
   return !r.width||el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
 })))
 await shot('chat')
 await tab('Log')
 await panel('inventory')
 await page.locator('#field-dock [data-action=fold]').click()
 await step()
 assert(await page.evaluate(()=>window.fixture.dock.folded))
 const desktop=await browser.newPage()
 await setup(desktop)
 for(const [width,height] of [[1280,720],[860,880],[844,390]]){
   await desktop.setViewportSize({width,height})
   assert(!await desktop.evaluate(()=>document.documentElement.classList.contains('touch-play')))
   assert(!await desktop.locator('#touch-layout').isVisible())
 }
 await desktop.close()
 const tablet=await browser.newPage({viewport:{width:1366,height:1024},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPad; CPU OS 17_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'})
 await setup(tablet)
 assert(await tablet.evaluate(()=>document.documentElement.matches('html.touch-play.mobile-device')))
 await tablet.locator('#touch-layout [aria-label="inventory"]').tap()
 assert(await tablet.locator('.field-pack').isVisible())
 for(const [width,height] of [[844,390],[390,844]]){
   await tablet.setViewportSize({width,height})
   await tablet.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
   assert(await tablet.evaluate(()=>[...document.querySelectorAll('.field-pack>*,#touch-layout button')].every(el=>{
     const r=el.getBoundingClientRect()
     return !r.width||el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   })))
 }
 await tablet.locator('#touch-layout [aria-label="skills"]').tap()
 assert(await tablet.locator('#field-dock[data-panel="skills"] section').isVisible())
 assert.deepEqual(errors,[])
 console.log('Reachable 35-slot pack and unobstructed controls, desktop breakpoints, tab persistence, stick rotation reset, selected states and tablet taps passed.')
}finally{await browser.close()}
