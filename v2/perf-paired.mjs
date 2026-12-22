import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const [file,out]=process.argv.slice(2)
const browser=await chromium.launch({executablePath:process.env.BENCH_BROWSER??(process.platform==='linux'?'/usr/bin/chromium':'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'),args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
const p=await browser.newPage({viewport:{width:800,height:450},deviceScaleFactor:1})
p.on("console",m=>{if(m.type()==="error")console.error(m.text().slice(0,350))});p.on('pageerror',e=>console.error(e.message.slice(0,200)))
await p.addInitScript(()=>{Date.now=()=>1800000000000;let seed=741;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>{if(fn.toString().includes('staleTab')){window.stepGame=fn;return 0}return raf(fn)}})
await p.goto(pathToFileURL(file).href+'#test',{timeout:180000,waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.testGame,{},{timeout:120000})
console.log(await p.evaluate(()=>{const {game,view}=testGame;view.underLoad=false;view.adaptQuality=()=>{};view.setQuality('ultra');return [game.hero.x,game.hero.z,view.quality,typeof window.stepGame,view.renderer.domElement.width]}))
const results=[]
for(const [name,yaw] of [['town',0],['turn',1.57],['reverse',3.14]]){
const data=await p.evaluate(async yaw=>{const {view}=testGame;view.yaw=yaw
const r=view.renderer,g=r.getContext(),px=new Uint8Array(4),times=[]
for(let i=0;i<32;i++){await new Promise(requestAnimationFrame);const start=performance.now();view.update(1/60,[]);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);times.push(+(performance.now()-start).toFixed(2))}
return {times,calls:r.info.render.calls,triangles:r.info.render.triangles,programs:r.info.programs.length,width:r.domElement.width}},yaw)
console.log(name,data);results.push({name,...data});fs.writeFileSync(out+'.json',JSON.stringify(results));await p.screenshot({path:out+name+'.png',timeout:60000})
}
}finally{await browser.close()}


