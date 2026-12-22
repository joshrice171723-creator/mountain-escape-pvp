import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const fixture=await build({stdin:{contents:`
  import {View} from './view.js'
  import * as T from 'three'
  window.checkCamera=()=>{
    const camera=new T.PerspectiveCamera(47,1,.15,620)
    const view=Object.assign(Object.create(View.prototype),{camera,game:{rivals:[]},scene:new T.Scene(),sun:new T.DirectionalLight(),keys:new Set(),climbs:[],h:720,zoom:1,pitch:.3,yaw:0})
    const h={x:4,z:8,hp:100,towerY:12}
    view.setZoom(4);view.cameraStep(.016,h)
    const first=view.firstPerson&&camera.position.distanceTo(new T.Vector3(4,13.62,8))<.0001
    view.orbit(.5,-.6);view.cameraStep(.016,h)
    const up=camera.rotation.x>0&&camera.rotation.y===.5
    view.zoomBy(-1);view.cameraStep(.016,h)
    return first&&up&&!view.firstPerson&&camera.position.z>9
  }
  import {Game} from './game.js'
  import {createPanels} from './panels.js'
  import {woodlandState} from './woodland.js'
  import {miningState} from './mining.js'
  const g=new Game({server:true,shared:true})
  g.woodland=woodlandState(g)
  g.mining=miningState(g)
  g.points=2
  g.rates={fish:[{name:'Cast success',detail:'64% chance to land a catch.'},{name:'Rare encounter',detail:'9% per successful catch.'}]}
  const panels=createPanels(g,{})
  g.hero.equipped.weapon='hatchet1'
  g.hero.x=11.46;g.hero.z=-10.52
  g.woodland=woodlandState(g)
  import {clickWoodland,updateWoodland} from './woodland-ui.js'
  import {woodlandCommand,tickWoodland} from './woodland.js'
  const view={game:g,renderer:{domElement:document.body}}
  const tree=g.woodland.trees.find(t=>t.id==='P1W2')
  window.treeClick=right=>clickWoodland(view,{tree},{x:100,y:100},right)
  import {clickMining} from './mining-ui.js'
  import {clickFish} from './fishing-ui.js'
  import {fishingState} from './angling.js'
  import {fishingSpots} from './fishing.js'
  window.calls=[]
  g.fish=(...args)=>window.calls.push(args)
  g.mine=(...args)=>window.calls.push(args)
  window.clickFire=()=>clickWoodland(view,{site:g.woodland.fires[0]},{x:20,y:20},false)
  window.mineRock=()=>{
    const site=g.mining.nodes.find(n=>n.id==='east')
    g.hero.x=site.x;g.hero.z=site.z
    clickMining(view,{site},{x:90,y:90})
  }
  window.castLine=()=>{
    const site=fishingSpots[0]
    g.hero.x=site.x;g.hero.z=site.z;g.fishing=fishingState(g)
    clickFish(view,{site},{x:90,y:90})
  }
  g.woodcraft=(action,id,log)=>{
    window.calls.push(log?[action,id,log]:[action,id])
    if(!woodlandCommand(g,action,id,log))throw Error('Action failed '+action)
    if(action==='cut')tickWoodland(g,2.5,()=>0)
    g.woodland=woodlandState(g)
    panels.update()
  }
  panels.open('inventory')
  window.skillsGame=g
  window.skillsPanel=panels
`,resolveDir:process.cwd()},bundle:true,write:false,outdir:'unused',format:'iife'})
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'})
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.error(e.message))
 await page.setContent('<style>body{background:#473821}:root{--map-size:120px;--map-top:0px;--map-right:10px;--brass:linear-gradient(#fa0,#a60)}</style><nav id="menus"></nav>')
 for(const f of fixture.outputFiles)if(f.path.endsWith('.css'))await page.addStyleTag({content:f.text})
 for(const f of fixture.outputFiles)if(f.path.endsWith('.js'))await page.addScriptTag({content:f.text})

 page.setDefaultTimeout(4000)
 assert(await page.evaluate(()=>window.checkCamera()))
 console.log('Eye height, look up and zoom out passed')
 await page.evaluate(()=>window.treeClick(false))
 assert.deepEqual(await page.evaluate(()=>window.calls),[['cut','P1W2']])
 assert.equal(await page.locator(':popover-open').count(),0)
 await page.evaluate(()=>window.treeClick(true))
 await page.getByRole('button',{name:'Cut Willow'}).waitFor()
 await page.keyboard.press('Escape')
 assert.deepEqual(await page.evaluate(()=>window.skillsGame.bag),['logs'])
 await page.locator('[data-action=tinder]').click()
 assert.equal(await page.locator('[data-action=tinder]').getAttribute('aria-pressed'),'true')
 await page.locator('[data-item=logs] [data-action=use]').click()
 assert.deepEqual(await page.evaluate(()=>window.calls),[['cut','P1W2'],['light','logs']])
 assert.equal(await page.evaluate(()=>window.skillsGame.bag.length),0)
 assert.equal(await page.evaluate(()=>window.skillsGame.woodland.fires.length),1)
 await page.evaluate(()=>{skillsGame.bag.push('rawFish1','deepMeat1');skillsPanel.update()})
 await page.locator('[data-item=rawFish1] [data-action=use]').click()
 assert.equal(await page.locator('.food-selected').count(),1)
 await page.evaluate(()=>window.clickFire())
 assert.deepEqual(await page.evaluate(()=>window.calls.at(-1)),['cook','rawFish1',11.46,-10.52])
 await page.evaluate(()=>window.mineRock())
 await page.getByRole('button',{name:/Mine Iron/i}).click()
 assert.deepEqual(await page.evaluate(()=>window.calls.at(-1)),['mine','east'])
 await page.evaluate(()=>window.castLine())
 await page.getByRole('button',{name:/Fish ·/}).click()
 assert.deepEqual(await page.evaluate(()=>window.calls.at(-1)),['start','fish-P1','reed','worm'])
 await page.waitForTimeout(1050) // Firemaking and fletching share a one-second cooldown.
 await page.evaluate(()=>{skillsGame.bag.push('logs','logs5');skillsPanel.update()})
 await page.locator('[data-action=knife]').click()
 await page.locator('[data-item=logs5] [data-action=use]').click()
 await page.getByRole('button',{name:/12 arrows/}).click()
 assert.deepEqual(await page.evaluate(()=>window.calls.at(-1)),['fletch','arrow','logs5'])
 assert(await page.evaluate(()=>skillsGame.bag.includes('logs')&&!skillsGame.bag.includes('logs5')))
 console.log('Fishing, cooking, mining and selected-log fletching passed')
 console.log('Right-click cut, bag log, tinderbox selection, fire passed')
}finally{await browser.close()}

