import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const page=await browser.newPage({viewport:{width:1060,height:680}})
 const errors=[]
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('Using local monster'))errors.push(m.text().slice(-200))})
 // Use the offline simulation on an intercepted origin, without contacting a saved realm.
 const html=await readFile(resolve(process.env.RIFT_TEST_OUTPUT||'../../outputs','Riftmarch.html'),'utf8')
 const offline=html.replace('location.protocol==="file:"&&["#test"','true&&["#test"')
 assert.notEqual(offline.length,html.length)
 await page.route('**/*',r=>{
  const path=new URL(r.request().url()).pathname
  if(path==='/')return r.fulfill({contentType:'text/html',body:offline})
  if(/^\/studio\/studio-[a-z]+\.glb$/.test(path))return r.fulfill({contentType:'model/gltf-binary',path:resolve('.'+path)})
  return r.abort()
 })
 await page.goto('http://127.0.0.1:43295/#test')
 await page.waitForFunction(()=>window.testGame?.view!=null)
 const frame=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
 await page.evaluate(()=>{window.testGame.game.update=()=>{}})
 const selected=process.argv.slice(2)
 for(const [i,set] of ['dragonsteel','abyssal','infernal','celestial','ancient'].entries()){
   if(selected.length&&!selected.includes(set))continue
   const tier=8+i,weapon=['sword','greataxe','warhammer','bow','staff'][i]
   await page.evaluate(({tier,weapon})=>{
     const {game,view}=window.testGame
     view.setQuality('ultra')
     Object.assign(game.hero,{x:9,z:19,yaw:0,armed:true,armored:true,tier,style:weapon==='bow'?'ranged':weapon==='staff'?'magic':'melee',inactive:[],equipped:{weapon:weapon+tier,helm:'helm'+tier,armor:'plate'+tier,cape:'cape'+tier,boots:'boots'+tier,legs:'legs'+tier,gloves:'gloves'+tier}})
     Object.assign(view,{pitch:.26,yaw:0,zoom:1.84})
   },{tier,weapon})
   await page.waitForFunction(set=>{
     const {game,view}=window.testGame
     const root=view.models.get(game.hero.id)?.root
     return ['armor','weapon','cape'].every(s=>{
       let valid=false
       root?.getObjectByName('Ascendant '+set+s)?.traverseVisible(n=>{if(n.isMesh&&n.material.map&&n.geometry.attributes.uv)valid=true})
       return valid
     })
   },set,{timeout:14000})
   for(const [angle,yaw] of [['front',.24],['back',Math.PI]]){
     await page.evaluate(yaw=>testGame.game.hero.yaw=yaw,yaw)
     await frame();await frame()
     await page.screenshot({path:'../'+set+'-'+angle+'.png',clip:{x:322,y:100,width:416,height:460}})
   }
   console.log(set,'OK')
 }
 if(!selected.length||selected.includes('monsters'))for(const name of ['Crypt Mage','Frost Giant']){
   const id=await page.evaluate(name=>{
     const {game,view}=testGame
     for(const enemy of game.rivals)if(enemy.x===9&&enemy.z===18)enemy.x=45
     const a=game.rivals.find(a=>a.name.startsWith(name))
     Object.assign(a,{x:9,z:18,yaw:.2})
     Object.assign(game.hero,{x:10.6,z:20,yaw:3,equipped:{},armed:false,armored:false})
     Object.assign(view,{pitch:.34,yaw:0,zoom:name==='Crypt Mage'?1.9:1.28})
     return a.id
   },name)
   await page.waitForFunction(id=>testGame.view.models.get(id)?.root.userData.sculpt,id)
   await frame()
   await page.screenshot({path:'../'+name.replace(' ','')+'-live.png',clip:{x:75,y:50,width:540,height:490}})
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
