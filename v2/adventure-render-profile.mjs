import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const [stage,out]=process.argv.slice(2)
const html=readFileSync(stage+'/Solo.html','utf8')
const rev=readFileSync(stage+'/private-build.txt','utf8').trim()
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--mute-audio','--disable-dev-shm-usage']})
const errors=[]
try{
 const p=await browser.newPage({viewport:{width:1100,height:700}})
 p.setDefaultTimeout(180000)
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,180))})
 await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.fulfill({status:204}))
 // Capture the normal renderer lists, including draws culled before submission.
 await p.addInitScript(()=>{
   const initial=performance.now()
   window.stats88=[]
   const raf=requestAnimationFrame
   window.requestAnimationFrame=function next(fn){
    return raf.call(window,function(t){
      const a=performance.now()
      fn(t)
      const v=window.testGame?.view,r=v?.renderer,frames=window.stats88
      if(!r?.info.render.calls||frames.length>=3||frames.at(-1)?.id===r.info.render.frame)return
      const list=r.renderLists.get(v.scene,0)
      const draws=[...list.opaque,...list.transparent,...list.transmissive]
      const rows=draws.map(({object:o,geometry:g,material:m,group})=>{
         const n=Math.min(g.index?.count??g.attributes.position?.count??0,g.drawRange.count,group?.count??Infinity)
         const mesh=o.name||o.parent?.name||o.parent?.parent?.name||''
         let size=g.boundingSphere?.radius
         return {mesh,type:o.type,inst:o.count??1,m:m.name||m.type,k:Object.keys(o.userData).join(',').slice(0,64),
          pos:o.matrixWorld.elements.slice(12,15).map(Math.round),size:Math.round(size||0),tri:Math.floor(n*(o.count??1)/3)}
      }).sort((a,b)=>b.tri-a.tri)
      const gl=r.getContext()
      const frame={id:r.info.render.frame,at:Math.round(a-initial),time:Math.round(performance.now()-a),calls:r.info.render.calls,triangles:r.info.render.triangles,
       quality:v.quality,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],samples:gl.getParameter(gl.SAMPLES),heap:performance.memory?.usedJSHeapSize}
      const rgba=new Uint8Array(4)
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
      frame.applied=Math.round(performance.now()-a)
      frames.push({...frame,rows:frames.length?undefined:rows})
    })
   }
 })
 await p.goto('http://127.0.0.1:43723/play?profile=dev#test',{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.stats88?.length>=3)
 const data=await p.evaluate(()=>window.stats88)
 writeFileSync(out+'/render.json',JSON.stringify({rev,errors,data},null,2))
 console.log(data.map(({rows,...s})=>s),data[0].rows.slice(0,6))
 assert.deepEqual(errors,[])
 assert(data.every(i=>i.triangles>0&&i.calls>0))
}finally{await browser.close()}
