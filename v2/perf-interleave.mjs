import {chromium} from 'playwright-core'
import fs from 'node:fs'
const [file,out]=process.argv.slice(2)
const browser=await chromium.launch({executablePath:process.env.BENCH_BROWSER??(process.platform==='linux'?'/usr/bin/chromium':'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'),args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
const failures=[];const pages=[];for(const src of [file,out]){const p=await browser.newPage({viewport:{width:800,height:450},deviceScaleFactor:1})
p.on("console",m=>{if(m.type()==="error")console.error(m.text().slice(0,350))});p.on('pageerror',e=>console.error(e.message.slice(0,200)))
await p.addInitScript(()=>{Date.now=()=>1800000000000;let seed=741;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>{if(fn.toString().includes('staleTab')){window.stepGame=fn;return 0}return raf(fn)}})
// Both builds run an offline World with the real studio models served from the workspace.
const html=fs.readFileSync(src,'utf8').replace('location.protocol==="file:"&&["#test","#offline"]','true&&["#test","#offline"]')
await p.route('http://127.0.0.1:47811/',route=>route.fulfill({contentType:'text/html',body:html}))
await p.route('http://127.0.0.1:47811/studio/*.glb',route=>route.fulfill({path:'.'+new URL(route.request().url()).pathname,contentType:'model/gltf-binary'}))
p.on('requestfailed',r=>failures.push(r.url().slice(0,120)))
await p.goto('http://127.0.0.1:47811/#test',{timeout:180000,waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.testGame,{},{timeout:120000})
console.log(await p.evaluate(()=>{const {game,view}=testGame;view.underLoad=false;view.adaptQuality=()=>{};view.setQuality('ultra');return [game.hero.x,game.hero.z,view.quality,typeof window.stepGame,view.renderer.domElement.width]}))
pages.push(p)}
// Alternate the order to distribute startup and thermal effects. Discard each first frame.
const results=[[],[]];let shot=0
for(const [name,yaw] of [['town',0],['turn',1.57],['reverse',3.14]]){
for(const k of [0,1,1,0]){const p=pages[k];await p.bringToFront();const data=await p.evaluate(async yaw=>{const {view}=testGame;view.yaw=yaw
const r=view.renderer,g=r.getContext(),px=new Uint8Array(4),times=[]
for(let i=0;i<6;i++){const start=performance.now();view.update(1/60,[]);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);times.push(+(performance.now()-start).toFixed(2))}
return {times,calls:r.info.render.calls,triangles:r.info.render.triangles,programs:r.info.programs.length,width:r.domElement.width}},yaw)
if(shot%4<2)await p.screenshot({path:name+k+".png"});shot++;const t=data.times.slice(1)
results[k].push(...t)
console.log(name,k,t.sort((a,b)=>a-b)[2],data.triangles,JSON.stringify(t),data.calls)
}}
for(const a of results){a.sort((a,b)=>a-b);console.log('median p95', (a[14]+a[15])/2,a[28])}
if(failures.length)throw Error(failures.join(', '))
fs.writeFileSync('interleave.json',JSON.stringify(results))
}finally{await browser.close()}
