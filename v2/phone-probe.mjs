import {chromium} from 'playwright-core'
import {Realm} from './realm.js'
import {fileURLToPath} from 'node:url'
import {existsSync} from 'node:fs'
import {mkdir,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const dir='../v2-screens'
await mkdir(dir,{recursive:true})
const output=process.env.RIFT_TEST_OUTPUT||(existsSync('node_modules/esbuild')?'../outputs':'../../outputs')
const html=await readFile(output+'/Riftmarch.html','utf8')
const executablePath=process.env.CHROME_PATH||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'/usr/bin/google-chrome')
const browser=await chromium.launch({headless:true,executablePath,args:['--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:.45})
const errors=[]
page.on('pageerror',e=>{console.log(e.message.slice(0,200));errors.push(e.message)})
const realm=new Realm()
const me=realm.join('p1','Traveler 1')
Object.assign(me.hero,{x:me.merchant.x,z:me.merchant.z})
me.claimKit()
me.home()
me.bag.push('dagger1','legs1','boots1','gloves1','fullHelm2','plate1','greatSword1')
const friend=realm.join('p2','Traveler 2')
friend.hero.x=-1.55
const snapshot=()=>({...realm.snapshot('p1'),population:2,market:{}})
const actions=[]
await page.route('**/*',async route=>{
  const url=new URL(route.request().url())
  if(url.pathname==='/')return route.fulfill({body:html,contentType:'text/html'})
  if(url.pathname==='/join')return route.fulfill({json:{controller:'test',state:snapshot()}})
  if(url.pathname==='/sync'){
    const pending=route.request().postDataJSON().actions
    actions.push(...pending)
    for(const [op,x,z] of pending){
      if(op==='respawn'){await new Promise(r=>setTimeout(r,220));me.respawn()}
      if(op==='walk'&&me.hero.hp>0){me.walk(x,z);me.tick(.05,false)}
    }
    return route.fulfill({json:snapshot()})
  }
  return route.abort()
})

try{
await page.goto('http://phone.test/#test')
console.log('loaded');await page.waitForSelector('#walkStick',{timeout:90000})
for(const [width,height] of [[844,390],[390,700]]){
 await page.setViewportSize({width,height})
 await page.waitForTimeout(650)
 const pad=await page.locator('#walkStick').boundingBox()
 const cx=pad.x+pad.width/2,cy=pad.y+pad.height/2
 await page.mouse.move(cx,cy);await page.mouse.down();await page.mouse.move(cx+30,cy)
 await page.waitForSelector('#walkStick.held',{timeout:5000})
 await page.mouse.up()
 assert.equal(await page.locator('#walkStick.held').count(),0)
 console.log(await page.evaluate(()=>['#walkStick','#menus','#belt','#actions','#world','.realmChat','#utilities','#zone','#vitals'].map(q=>{const b=document.querySelector(q)?.getBoundingClientRect();return [q,...[b?.x,b?.y,b?.width,b?.height].map(Math.round)]})))
 await page.waitForTimeout(1500)
 console.log(await page.evaluate(()=>{const {view}=window.testGame,m=view.models.get('hero')?.root;let n=0;m?.traverseVisible(c=>{if(c.isMesh)n++});return [n,m?.visible,m?.position.toArray(),m?.rotation.y,view.time,view.camera.position.toArray(),m?.matrixWorld.elements.every(Number.isFinite)]}))
 await page.screenshot({path:process.env.RIFT_TEST_OUTPUT+'/'+width+'.png',scale:'css',timeout:15000})
}
console.log(errors.slice(0,3))
}finally{await browser.close()}

