import {chromium} from 'playwright-core'
import {build} from 'esbuild'
const b=await chromium.launch({executablePath:process.env.BENCH_BROWSER??(process.platform==='linux'?'/usr/bin/chromium':'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'),args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage()
 const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
 import * as T from "three"
 import {CombatPaintPool} from "./combat-paint.js"
 window.trial=async warm=>{
 const r=new T.WebGLRenderer({antialias:true}),s=new T.Scene(),c=new T.PerspectiveCamera(47,1,.15,620)
 r.setSize(128,128);c.position.z=4;s.fog=new T.Fog(0xcccccc,10,100)
 const geo=new T.OctahedronGeometry(1),pool=new CombatPaintPool(),gl=r.getContext()
 const px=new Uint8Array(128*128*4)
 const draw=()=>{r.render(s,c);gl.readPixels(0,0,128,128,gl.RGBA,gl.UNSIGNED_BYTE,px)}
 draw()
 const t=performance.now()
 if(warm){pool.warm(r,c,s,geo);while(!pool.free.length){if(performance.now()-t>8000)throw Error('warm timeout');await new Promise(f=>setTimeout(f,5))}}
 const pre=r.info.programs.length
 const start=performance.now()
 s.add(new T.Mesh(geo,pool.take(0xff3322)));draw()
 const ms=performance.now()-start,programs=r.info.programs.length-pre,hash=px.reduce((a,x)=>Math.imul(a^x,16777619)>>>0,1)
 r.dispose();r.forceContextLoss()
 return {ms,programs,hash}
 }`},bundle:true,write:false})
 await p.addScriptTag({content:bundle.outputFiles[0].text})
 for(const warm of [false,true,true,false,false,true,true,false,false,true])console.log(warm,await p.evaluate(w=>window.trial(w),warm))
}finally{await b.close()}
