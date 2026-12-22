// Isolated UI only. Run via flock /tmp/mep-visual.lock node touch-layout-test.mjs
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync,existsSync} from 'node:fs'
const out=process.argv[2]||'../audit/v88/painted'
mkdirSync(out,{recursive:true})
const cwd=new URL('./',import.meta.url)
const read=file=>readFile(new URL(file,cwd),'utf8')
const styles=['phone-controls','touch-layout','hud','training-cues','expedition-loot','panels','skill-book','mastery-book','social-ui','hud-finish','equipment-polish','enamel','social-polish','world-hud','energy','bag','field-frame','hud-paint',...['paint-chat','paint-map','paint-spells','paint-windows','paint-combat'].filter(n=>existsSync(n+'.css'))]
const css=(await read("node_modules/@fontsource/barlow-condensed/latin-700.css")).replaceAll("./files/","/node_modules/@fontsource/barlow-condensed/files/")+(await Promise.all(styles.map(s=>read(s+'.css')))).join('\n')
const template=(await read('index.html')).split('<script>')[0].replace('<!--CSS-->','<style>'+css+'</style><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>')
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox','--mute-audio']})
try{
 const errors=[]
 async function setup(page){
 page.setDefaultTimeout(3500)
 page.on('requestfailed',r=>console.warn('failed',r.url().slice(0,100)))
 page.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,130))})
 page.on('pageerror',e=>errors.push(e.message.slice(0,130)))
 await page.route('**/*',async route=>{
   const path=new URL(route.request().url()).pathname.slice(1)
   if(/^hud-art\/[a-z0-9-]+\.webp$/.test(path))return route.fulfill({body:await readFile(new URL(path,cwd)),contentType:'image/webp'})
   if(!path)return route.fulfill({body:template,contentType:'text/html'})
   if(/^node_modules\/@fontsource\/barlow-condensed\/files\/[\w-]+\.woff2$/.test(path))return route.fulfill({body:await readFile(new URL(path,cwd)),contentType:'font/woff2'})
   if(!/^[\w./-]+\.(m?js|json)$/.test(path)||path.includes('..'))return route.abort()
   if(path.endsWith('.json'))return route.fulfill({body:await read(path),contentType:'application/json'})
   const body=(await read(path)).replace(/^import\s+['"][^'"]+\.css['"];?/gm,'')
   return route.fulfill({body,contentType:'text/javascript'})
 })
 await page.goto('https://fixture.invalid/')
 await page.evaluate(async()=>{
   const {mountTouchLayout}=await import('./touch-layout.js')
   const {mountStick}=await import('./phone-controls.js')
   const {createPanels}=await import('./panels.js')
   const {Game,ITEMS}=await import('./game.js')
   const {mountEnamel,emblem}=await import('./field-emblems.js')
   const {createSocialUI}=await import('./social-ui.js')
   const {createMap}=await import('./map.js')
   const {mountPackArt,mountControlArt,controlArt}=await import('./painted-items.js')
   const {icon}=await import('./icons.js')
   const {craftState}=await import('./craft.js')
   mountPackArt('/hud-art/kit.webp')
   mountControlArt('/hud-art/nav.webp')
   mountEnamel()
   const game=new Game({server:true}),view={}
   Object.assign(game,craftState(game,true))
   game.hero.bag=['toolBox','hatchet1','bow1','staff1','food','food','food',...Array(20).fill('arrow'),...Array(16).fill('rune'),'helm1','shield1','sword1','gloves1','boots1','armor1','logs','ironOre','ironBar','sickle','attackPotion','bones','shortSword1','dagger1','legs1','cape1']
   game.gold=129
   game.hero.hp=95
   game.hero.maxHp=145
   game.hero.style='melee'
   const dock=createPanels(game,view)
   const section=document.querySelector('#field-dock section'),nav=document.getElementById('menus')
   section.prepend(nav)
   nav.replaceChildren()
   for(const id of ['skills','armor','bag','prayer','spells']){
     const b=document.createElement('button')
     b.className='rim menuBtn'+(id==='bag'?' selected':'')
     b.innerHTML=(controlArt(id)||emblem(id,icon))+'<kbd></kbd><b></b>'
     nav.append(b)
   }
   const foot=document.createElement('nav')
   foot.className='pack-nav';section.append(foot)
   for(const id of ['friends','realm','logout','masteries','guide']){
     const b=document.createElement('button')
     b.innerHTML=controlArt(id)||emblem(id,icon);foot.append(b)
   }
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
   window.fixture={dock,stick,game,tick,ITEMS}
   tick()
 })
 }
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 await setup(page)
 const step=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{window.fixture.tick();resolve()}))))
 async function resize(width,height){
   await page.setViewportSize({width,height})
   await step()
 }
 const take=async(label,locator='#field-dock section')=>{
   await step()
   const m=await page.locator(locator).first().evaluate(s=>{
     const rect=e=>e.getBoundingClientRect()
     const slots=Array.from(s.querySelectorAll('.field-pack :is(.fp-slot,.fp-vacant)'))
     const defeated=slots.filter(el=>{const r=rect(el),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !s.contains(hit)||el.matches('button')&&!el.contains(hit)})
     const container=s.querySelector('#dock-content')||s
     return {width:rect(s).width,height:rect(s).height,slots:slots.length,covered:defeated.length,details:defeated.map(el=>{const b=rect(el);return [el.ariaLabel,document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.outerHTML.slice(0,152)]}),over:container.scrollWidth-container.clientWidth,images:s.querySelectorAll('svg.painted-item').length}
   })
   console.log(label,JSON.stringify(m))
   if(label.startsWith('pack')){assert.equal(m.slots,35);assert(m.images>=20);if(m.covered)errors.push(JSON.stringify(m.details))}
   if(locator==='body')await page.screenshot({path:out+'/'+label+'.jpg',quality:94})
   else await page.locator(locator).first().screenshot({path:out+'/'+label+'.jpg',quality:96})
   return m
 }
 const open=id=>page.evaluate(k=>{
   window.fixture.dock.open(k)
   const tabs=['skills','equipment','inventory','prayer','spells']
   document.querySelectorAll('#menus .menuBtn').forEach((b,i)=>b.classList.toggle('selected',k===tabs[i]))
 },id)
 if(process.env.BELT_ONLY){
   const {checkBar}=await import('./belt-layout-check.mjs')
   await checkBar(page,resize,out)
 }else{
 await resize(1366,768)
 await open('inventory')
 await page.evaluate(()=>document.fonts.ready)
 await take('pack1366')
 await open('skills')
 await take('grid1366')
 await page.locator('.skill-matrix [data-action=pvpPoints]').click()
 await take('points1366')
 await page.locator('[data-action=allSkills]').click()
 await page.locator('.skill-matrix [data-value="smith"]').click()
 await page.getByRole('searchbox',{name:'Search requirements'}).fill('sword')
 await take('metal','.skill-volume')
 await page.keyboard.press('Escape')
 await open('equipment')
 await take('worn')
 await open('spells')
 await take('runes')
 await open('prayer')
 await take('ward')
 for(const [w,h] of [[1024,600],[844,390],[390,844],[320,640],[1180,820]]){
   await resize(w,h);await open('inventory')
   await take('pack'+w)
   if(w===844)await take('pose844','body')
   if(w===390||w===844){
     await open('skills');await take('skill'+w)
   }
 }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
