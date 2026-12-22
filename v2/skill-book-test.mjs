import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {join} from 'node:path'

const systemBrowsers=process.platform==='win32'
  ?[process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA]
    .filter(Boolean).map(dir=>join(dir,'Google','Chrome','Application','chrome.exe'))
  :['/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome','/usr/bin/google-chrome-stable']
const executablePath=process.env.CHROME_PATH||systemBrowsers.find(path=>existsSync(path))||chromium.executablePath()
assert.ok(existsSync(executablePath),'Set CHROME_PATH to an installed Chrome or Chromium executable.')
const fixture=await build({stdin:{contents:`
  import {Game} from './game.js'
  import {mountEnamel} from './field-emblems.js'
  mountEnamel()
  import {xpForLevel,earnedPoints} from './progression.js'
  import {createPanels} from './panels.js'
  import {woodlandState} from './woodland.js'
  import {miningState} from './mining.js'
  const g=new Game({server:true,shared:true})
  g.woodland=woodlandState(g)
  g.mining=miningState(g)
  g.xp=xpForLevel(2)
  g.points=earnedPoints(g.xp)
  g.rates={fish:[{name:'Cast success',detail:'64% chance to land a catch.'},{name:'Rare encounter',detail:'9% per successful catch.'}]}
  const panels=createPanels(g,{})
  panels.open('skills')
  window.skillsGame=g
  window.skillsPanel=panels
`,resolveDir:process.cwd()},bundle:true,write:false,outdir:'unused',format:'iife'})
const browser=await chromium.launch({headless:true,executablePath})
try{
 const page=await browser.newPage()
 page.setDefaultTimeout(4000)
 page.on('pageerror',e=>{throw e})
 await page.setContent('<style>body{background:#473821}:root{--map-size:120px;--map-top:0px;--map-right:10px;--brass:linear-gradient(#fa0,#a60)}</style><nav id="menus"></nav><div id="belt"></div>')
 for(const f of fixture.outputFiles)if(f.path.endsWith('.css'))await page.addStyleTag({content:f.text})
 for(const f of fixture.outputFiles)if(f.path.endsWith('.js'))await page.addScriptTag({content:f.text})
 for(const width of [1280,390]){
   await page.setViewportSize({width,height:800})
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
     window.skillsPanel.open('skills')
     done()
   }))))
   const result=await page.evaluate(()=>{
     const panel=document.getElementById('dock-content')
     const dialog=document.querySelector('dialog.skill-volume')
     const buttons=()=>[...panel.querySelectorAll('.skill-matrix [data-action=skillBook]')]
     if(panel.querySelectorAll('.skill-matrix button').length!==24)throw Error('Skills or action cells missing')
     const rows=[]
     for(const key of buttons().map(b=>b.dataset.value)){
       buttons().find(b=>b.dataset.value===key).click()
       const book=dialog.querySelector('.skill-binding')
       if(!dialog.open||panel.contains(dialog))throw Error('Guide must open above play')
       if(key==='magic'||key==='prayer')assertGate()
       function assertGate(){
         const light=[...book.querySelectorAll('li')].find(row=>row.innerText.includes('Eternal Light'))
         if(!light?.textContent.includes('Magic 1/140 + Prayer 1/145'))throw Error('Missing equipment gate on '+key)
       }
       const levels=[...book.querySelectorAll('tbody tr')].map(tr=>Number(tr.cells[0].textContent))
       const first=key==='hitpoints'?10:1
       if(levels.length!==100-first||levels.some((v,i)=>v!==i+first))throw Error('Level gap in '+key)
       rows.push({key,overflow:Math.max(...Array.from(dialog.querySelectorAll(".skill-pages,.skill-page"),el=>el.scrollWidth-el.clientWidth)),levels:book.querySelectorAll('tbody tr').length,invalid:/undefined|NaN|\uFFFD/.test(book.textContent)})
       dialog.querySelector('[data-return]').click()
     }
     return rows
   })
   await page.locator('.skill-matrix [data-action=pvpPoints]').click()
   assert.equal(await page.locator('.point-spend [data-action=train]').count(),7)
   await page.locator('[data-action=allSkills]').click()
   await page.locator('.skill-matrix [data-action=fieldTraps]').click()
   await page.getByRole('dialog',{name:'Field traps'}).getByRole('button',{name:'Close'}).click()
   console.log(width,result.length,result.filter(r=>r.overflow>1||r.invalid||r.levels!==(r.key==='hitpoints'?90:99)))
   await page.locator('.skill-matrix [data-value="fish"]').click()
   const bounds=await page.locator('dialog.skill-volume').boundingBox()
   assert(Math.abs(bounds.x*2+bounds.width-width)<2)
   assert(Math.abs(bounds.y*2+bounds.height-800)<2)
   assert.equal(await page.locator('.skill-odds dt').count(),2)
   if(process.env.SKILL_SHOT)await page.screenshot({path:process.env.SKILL_SHOT+width+'.png'})
   await page.evaluate(()=>{window.skillsGame.rates.fish[0].detail='72%';window.skillsPanel.update()})
   assert.equal(await page.locator('.skill-odds dd').first().textContent(),'72%')
   await page.locator('[data-chapter]').selectOption('smith')
   const search=page.getByRole('searchbox',{name:'Search requirements'})
   await search.fill('mithril sword')
   const matches=page.locator('.skill-right li:visible')
   assert.equal(await matches.count(),1)
   assert.match(await matches.innerText(),/2 × Mithril bar \(0 in pack\)/)
   assert.match(await matches.innerText(),/Equip · Attack 20/)
   await page.locator('[data-show=available]').click()
   assert.equal(await matches.count(),0)
   await page.locator('[data-reset]').click()
   await page.locator('[data-show=locked]').click()
   await search.fill('sword')
   await page.evaluate(()=>{
     const g=window.skillsGame
     g.bag.push('mithrilBar')
     window.skillsPanel.update()
   })
   assert.equal(await search.inputValue(),'sword')
   assert.equal(await search.evaluate(el=>el===document.activeElement),true)
   assert.equal(await page.locator('[data-show=locked]').getAttribute('aria-pressed'),'true')
   assert.match(await matches.allTextContents().then(rows=>rows.join(' ')),/Mithril bar \(1 in pack\)/)
   await page.locator('[data-step="1"]').click()
   assert.equal(await search.inputValue(),'')
   await page.locator('[data-chapter]').selectOption('prayer')
   await search.fill('renew')
   assert.match(await matches.innerText(),/Prayer 20/)
   await page.locator('[data-chapter]').selectOption('attack')
   await search.fill('iron long sword')
   assert.match(await matches.innerText(),/Smithing 1 · 2 × Iron bar/)
   await page.locator('[data-chapter]').selectOption('ranged')
   await search.fill('mithril longbow')
   assert.match(await matches.innerText(),/Fletching 45 · Tool Box.*mithril bar/)
   await page.evaluate(()=>{window.skillsGame.hero.bag=[]})
   await page.keyboard.press('Escape')
   assert(!await page.locator('dialog.skill-volume').isVisible())
   assert.equal(result.length,22)
   assert(result.every(r=>r.overflow<=1&&!r.invalid&&r.levels===(r.key==='hitpoints'?90:99)))
 }
 await page.locator('.skill-matrix [data-value="smith"]').click()
 assert(await page.locator('.skill-page li.locked').count()>0)
 assert(await page.locator('.skill-right').innerText().then(t=>t.includes('Iron bar')))
 await page.locator('.skill-volume button').first().click()
 await page.locator('.skill-matrix [data-value="attack"]').click()
 await page.locator('.skill-tabs [data-page="left"]').click()
 await page.locator('.skill-page [data-action="train"]').click()
 assert.equal(await page.evaluate(()=>window.skillsGame.points),1)
 await page.keyboard.press('Escape')
 await page.evaluate(()=>{
   const g=window.skillsGame
   Object.assign(g.hero.equipped,{weapon:'eternalLight',shield:'bookDivineRevelation'})
   window.skillsPanel.openMasteries()
 })
 const menu=page.locator('dialog.mastery-atlas')
 const search=menu.getByRole('searchbox')
 for(const [name,expected] of [['Greater heal',['Greater heal']],['Revive',['Return','Revive']]]){
   await search.fill(name)
   const result=menu.locator('.mastery-gear details:visible')
   assert.equal(await result.count(),expected.length)
   assert.deepEqual(await result.locator('[data-ability]:visible strong').allTextContents(),expected)
   assert.equal(await result.locator('button').count(),0)
   assert.equal(await menu.locator('.mastery-empty').count(),0)
 }
 await menu.getByRole('button',{name:'Unlocked',exact:true}).click()
 assert.equal(await menu.locator('.mastery-gear details:visible').count(),0)
 console.log('Skills panel, skill books, lock states and training passed')
}finally{await browser.close()}
