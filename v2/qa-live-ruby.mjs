import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const baseline=process.argv.includes('baseline')
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const page=await browser.newPage({viewport:{width:880,height:540}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(/Shader Error|VALIDATE_STATUS|GL_INVALID|WebGLProgram|failed to compile/i.test(m.text()))errors.push(m.text().slice(-700))})
 await page.goto(new URL(baseline?'../pre-landscape.html#test':'../../outputs/Riftmarch.html#test',import.meta.url).href,{timeout:90000})
 await page.waitForFunction(()=>window.testGame!=null)
 const cases=[['alder',true],['compact',false],['mixed',true],['bare',true]]
 for(const [name,alder] of cases){
   const result=await page.evaluate(({alder,name})=>{
     const {game,view}=testGame,h=game.hero
     const equipped={helm:'helm8',armor:'plate8',boots:'boots8',gloves:'gloves8',legs:'legs8',cape:'cape8',weapon:'sword8'}
     if(name==='mixed'){equipped.boots='boots2';equipped.weapon='sword3'}
     Object.assign(h,{x:-7,z:-24,equipped:name==='bare'?{}:equipped,armed:true,armored:true,inactive:[],immortal:true,yaw:0})
     game.rivals.length=0
     view.alderwatch=alder;view.zoom=2.5;view.pitch=.225
     view.setQuality(name==='mixed'?'low':'ultra')
     view.update(.016,[])
     const root=view.models.get('hero').root
     const flame=root.getObjectByName('Armor aura')
     if(alder&&!!root.userData.ruby!==(name!=='bare'))throw Error('wrong live gear')
     if(!!flame?.visible!==['alder','compact'].includes(name))throw Error('aura eligibility')
     let solid=0
     root.traverse(o=>{if(o.material?.customProgramCacheKey?.()==='alderwatch-ruby-2')solid++})
     if(name!=='bare'&&!solid)throw Error('Ruby material not loaded')
     return {name,solid,aura:!!flame?.visible}
   },{alder,name})
   console.log(result)
   await page.screenshot({path:'../live-'+name+'.png'})
 }
 assert.deepEqual([...new Set(errors)],[])
}finally{await browser.close()}
