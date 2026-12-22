import {spawn} from 'node:child_process'
import {request} from 'node:http'
import {mkdtempSync,rmSync} from 'node:fs'
import {resolve} from 'node:path'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const dir=mkdtempSync(resolve('../hosting-test-')),port=43581,site='rift.example'
const proc=spawn(process.execPath,['server.mjs'],{env:{...process.env,RIFTMARCH_PORT:String(port),RIFTMARCH_DATA:dir,RIFTMARCH_PUBLIC_ORIGIN:'https://'+site},stdio:['ignore','pipe','inherit']})
function join(host=site,origin='https://'+site){
 return new Promise((ok,fail)=>{
 const req=request({hostname:'127.0.0.1',port,path:'/join',method:'POST',headers:{host,origin,'content-type':'application/json'}},res=>{
 let s='';res.on('data',c=>s+=c);res.on('end',()=>ok({code:res.statusCode,cookie:res.headers['set-cookie']?.[0],data:JSON.parse(s)}))
 });req.on('error',fail);req.end('{}')
 })
}
try{
 await once(proc.stdout,'data',{signal:AbortSignal.timeout(60000)})
 assert.equal((await join('wrong.example')).code,403)
 assert.equal((await join(site,'https://wrong.example')).code,403)
 const a=await join(),b=await join()
 assert.equal(a.code,200);assert.equal(b.code,200);assert.match(a.cookie,/; Secure/)
 assert.notEqual(a.cookie,b.cookie);assert(!a.data.state.testShop)
 assert(b.data.state.rivals.some(r=>r.name===a.data.state.hero.name))
 console.log('Two guests shared a realm. Secure cookies, correct origin and host checks passed.')
}finally{proc.kill();await once(proc,'exit');rmSync(dir,{recursive:true,force:true,maxRetries:3})}
