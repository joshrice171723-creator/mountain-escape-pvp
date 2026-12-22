import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {canAdvance} from './priority.js'
for(const op of ['move','target','walk','use','special','useShortcut']){
 assert(canAdvance({actions:[]},[[op]],op))
 assert(!canAdvance({actions:[['equip']]},[[op]],op))
 assert(!canAdvance({actions:[]},[['equip'],[op]],op))
}
const dir=await mkdtemp(join(tmpdir(),'priority-'))
const port=String(22000+Math.floor(Math.random()*10000))
const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,RIFTMARCH_PORT:port,RIFTMARCH_DATA:dir,RIFTMARCH_PUBLIC_ORIGIN:'',RIFTMARCH_REVIEW:'off'},stdio:['ignore','pipe','inherit']})
const exited=once(child,'exit')
let b
try{
 await once(child.stdout,'data')
 b=await chromium.launch({executablePath:'/usr/bin/chromium'})
 for(const file of ['online-before.js','online.js']){
 const p=await b.newPage()
 p.on('pageerror',e=>console.log(e.message))
 await p.goto('http://127.0.0.1:'+port+'/health')
 await p.evaluate(()=>{
   window.stats={waits:[],seq:[],errors:[],start:0}
   const Native=window.WebSocket
   window.WebSocket=class extends Native{
     set onmessage(fn){super.onmessage=fn?e=>setTimeout(()=>fn(e),100):null}
     send(raw){
       const packet=JSON.parse(raw)
       stats.seq.push(packet.seq)
       if(packet.actions.length){
         stats.waits.push(performance.now()-stats.start)
       }else if(stats.waits.length<15&&window.g){
         setTimeout(()=>{stats.start=performance.now();g.move(stats.waits.length%2?-1:1,0)},15)
       }
       super.send(raw)
     }
   }
 })
 const code=(await build({stdin:{contents:"import {connect} from './"+file+"';connect().then(g=>window.g=g)",resolveDir:process.cwd()},bundle:true,write:false})).outputFiles[0].text
 await p.addScriptTag({content:code})
 await p.waitForFunction(()=>stats.waits.length>=15,null,{timeout:12000})
 const stats=await p.evaluate(()=>({...window.stats,connected:g.connected}))
 assert(stats.connected&&stats.seq.every((x,i)=>x===i+1))
 console.log(file,'15 samples median input-to-send ms, imposed 100ms reply delay',stats.waits.sort((a,b)=>a-b)[7])
 await p.close()
 }
}finally{
 await b?.close();child.kill();await exited;await rm(dir,{recursive:true,force:true})
}
