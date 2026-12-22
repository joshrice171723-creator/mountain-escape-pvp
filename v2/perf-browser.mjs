import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {build} from 'esbuild'
const b=await chromium.launch({executablePath:process.env.BENCH_BROWSER??(process.platform==='linux'?'/usr/bin/chromium':'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe')})
try{
const p=await b.newPage()
const code=readFileSync('perf-hud-net.mjs','utf8')
const fixture=code.slice(code.indexOf('function hud('),code.indexOf('function network(')).replace(/function \$\(id\)[\s\S]*?const game=/,`const root=document.createElement('div')
root.innerHTML=html
document.body.append(root)
function $(id){
 queries++
 if(nodes[id])return nodes[id]
 const e=root.querySelector(id)??document.createElement('button')
 if(!e.firstElementChild)e.innerHTML='<span></span><span></span>'
 return nodes[id]=e
}
const game=`)
const old=execFileSync('python',['-c',"import zipfile;print(zipfile.ZipFile('performance-baseline.zip').read('main.js').decode('utf8'))"],{env:{...process.env,PYTHONUTF8:'1'}}).toString()
console.log(await p.evaluate(({fixture,html,sources})=>{
 const make=Function('html',fixture+';return hud')(html)
 const cases=sources.map(make),times=[[],[]]
 for(let pass=0;pass<10;pass++)for(const k of [pass%2,1-pass%2]){
 const t=performance.now()
 for(let i=0;i<2000;i++)cases[k].step(i)
 if(pass)times[k].push(performance.now()-t)
 }
 return times.map(t=>t.sort((a,b)=>a-b)[4])
},{fixture,html:readFileSync('index.html','utf8').split('<body').pop().replace(/^[^>]*>/,''),sources:[old,readFileSync('main.js','utf8')]}))
const bundle=await build({stdin:{resolveDir:process.cwd(),contents:"import {terrainCache,terrainIndices} from './terrain-cache.mjs'; window.test={terrainCache,terrainIndices}"},bundle:true,write:false,minify:true})
await p.addScriptTag({content:bundle.outputFiles[0].text})
console.log(await p.evaluate(async()=>{
 const times=[]
 for(let i=0;i<7;i++){
 const cache=test.terrainCache({length:425},{length:480},()=>1)
 const a=performance.now();test.terrainIndices(425,480);const b=performance.now();const job=cache.prepare();const c=performance.now();await job;times.push([b-a,c-b,performance.now()-b])
 }
 return [0,1,2].map(i=>times.map(row=>row[i]).sort((a,b)=>a-b)[3])
}))
}finally{await b.close()}
