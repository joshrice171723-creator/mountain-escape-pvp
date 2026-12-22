// Replay the same route and equipment on the test client without connecting to a realm.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--mute-audio']})
try{
  const page=await browser.newPage({viewport:{width:1120,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(new URL(process.argv[2]==='before'?'../before-run-15f02f38.html#test':'../../outputs/Riftmarch.html#test',import.meta.url).href,{timeout:90000})
  await page.waitForFunction(()=>window.testGame!=null)
  console.log(await page.evaluate(async()=>{
    const {game,view}=testGame,h=game.hero
    Object.assign(h,{x:21,z:-242,moving:true,yaw:Math.PI,armed:true,armored:true,inactive:[],
      equipped:{helm:'helm8',armor:'plate8',boots:'boots8',gloves:'gloves8',legs:'legs8',cape:'cape8',weapon:'sword8'}})
    game.rivals=game.rivals.filter(a=>Math.abs(a.x-21)<46&&Math.abs(a.z+275)<78)
    game.running=true
    game.update=()=>{h.moving=true}
    view.setQuality('ultra');view.alderwatch=true;view.zoom=.78
    const gl=view.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
    const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'
    const parts={}
    for(const [obj,k,key] of [[view.world,'update','world'],[view.renderer,'render','render'],[view,'grass'],[view,'updateCanopy'],[view,'ranges'],[view,'labels'],[view,'update']]){
      const fn=obj[k].bind(obj)
      obj[k]=(...args)=>{const start=performance.now();fn(...args);const cost=performance.now()-start
        const a=parts[key||k]??=[];a.push(cost)}
    }
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    for(let i=0;i<35;i++)await frame()
    for(const key in parts)parts[key]=[]
    const start=await frame(),gaps=[]
    let now=start,tris=0,calls=0
    while(now-start<10500){
      h.z=-242-(now-start)*.006
      h.x=21+Math.sin((now-start)*.0004)*4
      const next=await frame()
      gaps.push(next-now);now=next
      tris+=view.renderer.info.render.triangles;calls+=view.renderer.info.render.calls
    }
    const summary=a=>{a.sort((a,b)=>a-b);return [a.reduce((x,y)=>x+y,0)/a.length,a[Math.floor(a.length*.95)],a.at(-1)].map(n=>+n.toFixed(2))}
    return {gpu,fps:+(1000*gaps.length/(now-start)).toFixed(1),ms:summary(gaps),costs:Object.fromEntries(Object.entries(parts).map(([k,a])=>[k,summary(a)])),triangles:Math.round(tris/gaps.length),calls:Math.round(calls/gaps.length),pixels:gl.drawingBufferWidth*gl.drawingBufferHeight,shadows:view.renderer.shadowMap.enabled}
  }))
  assert.deepEqual(errors,[])
}finally{await browser.close()}
