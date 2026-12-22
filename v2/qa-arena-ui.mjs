// Isolated browser test. No accounts, storage writes, or live challenges.
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir=process.env.RIFT_TEST_OUTPUT
if(!dir)throw Error('Set RIFT_TEST_OUTPUT to a temporary folder')
await mkdir(dir,{recursive:true})
const {outputFiles}=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    import '@fontsource/cinzel/latin-700.css'
    import '@fontsource/barlow-condensed/latin-600.css'
    import '@fontsource/barlow-condensed/latin-700.css'
    import './hud.css'
    import {createJournal} from './journal.js'
    import {createPanels} from './panels.js'
    import {ITEMS} from './game.js'
    import {icon} from './icons.js'
    for(const item of Object.values(ITEMS))if(!icon(item.icon))throw Error(item.name+' has no icon')
    const peer={id:'rival',name:'Corin',style:'ranged'}
    const game=window.game={hero:{hp:50,name:'Thalia',quiver:{id:'arrow',n:20},boosts:{},inactive:[]},
      social:{duelCandidates:[peer]},area:'arena',gold:2250,
      equipped:{weapon:'sword1',armor:'armor1',shield:'shield1',helm:'helm1'},
      bag:['bow1','staff1','food','food','food',...Array(30).fill('arrow'),...Array(12).fill('rune'),'fireRune','voidRune','bones'],
      levels:{magic:1},skillXP:{},stash:[],usedSlots:()=>11,socialAction:(...args)=>window.command=args}
    const journal=window.journal=createJournal(game,{close(){}})
    window.start=()=>journal.open('arena')
    window.invite=(id)=>{game.social.duel={id,peer,status:'incoming',mine:{arrow:10},theirs:{bow1:1,food:2},stake:45,style:'any',fixed:false,food:false,unarmored:false,until:Date.now()+30000};journal.update()}
    window.showBag=()=>{document.querySelector('#journal').close();createPanels(game,{})}
    start()
  `},loader:{'.woff2':'dataurl','.woff':'dataurl'},outfile:'fixture.js',bundle:true,write:false
})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
try{
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  page.setDefaultTimeout(4500)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.setContent('<!doctype html><html lang="en"><body><nav id="menus"></nav></body></html>')
  await page.addStyleTag({content:outputFiles.find(f=>f.path.endsWith('.css')).text})
  await page.addScriptTag({content:outputFiles.find(f=>f.path.endsWith('.js')).text})
  await page.evaluate(()=>document.fonts.ready)
  const click=name=>page.getByRole('button',{name,exact:true}).click()
  const snap=async name=>{
    const overflow=await page.evaluate(()=>[...document.querySelectorAll('.arena,.arena-board,.arena-grid,#journal>nav,.journal-body')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.className||el.tagName))
    assert.deepEqual(overflow,[])
    await page.screenshot({path:dir+'/'+name+'.png'})
  }
  if(errors.length)throw Error(errors.join(' · '))
  await click('No movement')
  await click('×10')
  await click('Add Arrow to stake')
  await click('Add Arrow to stake')
  await click('Remove Arrow from stake')
  await page.locator('[name=stake]').fill('4500')
  assert(await page.getByRole('button',{name:'Review terms'}).isDisabled())
  await page.locator('[name=stake]').fill('45')
  await snap('stake-draft')
  await click('Review terms')
  await click('Confirm challenge')
  assert.deepEqual(await page.evaluate(()=>window.command),['duel','rival',{stake:45,style:'any',food:false,fixed:true,unarmored:false,items:{arrow:10}}])
  await page.evaluate(()=>invite(57))
  await page.keyboard.press('Escape')
  await click('Review challenge from Corin')
  await snap('stake-incoming')
  await click('Review terms')
  await page.evaluate(()=>invite(58))
  assert.equal(await page.getByRole('button',{name:'Accept · 45 gold'}).count(),0)
  await click('Edit item stake')
  await click('Add Air rune to stake')
  await snap('stake-counter')
  for(const [width,height] of [[390,844],[320,640],[844,390]]){
    await page.setViewportSize({width,height})
    await snap('stake-'+width)
  }
  await click('Review counteroffer')
  assert.match(await page.locator('.arena-stakes').first().innerText(),/Air rune/)
  await click('Send counteroffer')
  assert.deepEqual(await page.evaluate(()=>window.command),['duelCounter','rival',58,{items:{arrow:10,rune:1}}])
  await page.evaluate(()=>invite(59))
  await click('Review terms')
  await click('Accept · 45 gold')
  assert.deepEqual(await page.evaluate(()=>window.command),['acceptDuel','rival',59])
  await page.evaluate(()=>{game.social.duel=null;journal.update()})
  await page.setViewportSize({width:1280,height:800})
  await page.evaluate(()=>showBag())
  await snap('inventory')
  await page.setViewportSize({width:390,height:844})
  await snap('inventory-phone')
  assert.deepEqual(errors,[])
  console.log('All item icons, stake edits, overdraw, revision reset, counteroffer, acceptance and responsive layouts passed.')
}finally{await browser.close()}
