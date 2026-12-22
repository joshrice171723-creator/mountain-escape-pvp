import {spawn} from 'node:child_process'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import WebSocket from 'ws'
import './sync-delta.js'

const dir=await mkdtemp(join(tmpdir(),'realm-bench-'))
const port=String(20000+Math.floor(Math.random()*30000))
const origin='http://127.0.0.1:'+port
const child=spawn(process.execPath,['server.mjs'],{cwd:new URL('.',import.meta.url),
  env:{...process.env,RIFTMARCH_PORT:port,RIFTMARCH_PUBLIC_ORIGIN:'',RIFTMARCH_DATA:dir,RIFTMARCH_REVIEW:'off'},
  stdio:['ignore','pipe','inherit']})
const exited=once(child,'exit')
const signal=AbortSignal.timeout(30000)
const headers={origin,'Content-Type':'application/json'}
async function post(path,data){
  return fetch(origin+path,{method:'POST',headers,body:JSON.stringify(data),signal})
}
const sockets=[]
try{
  for await(const line of child.stdout.iterator({destroyOnReturn:false})){
    if(line.toString().includes('Riftmarch ready'))break
  }
  const joined=await post('/join',{mapRevision:'09.12A.15'})
  assert.equal(joined.status,200)
  headers.cookie=joined.headers.get('set-cookie').split(';')[0]
  const {controller}=await joined.json()
  let seq=0
  const methods={http:async data=>{
    const res=await post('/sync',data)
    const body=await res.text()
    return [res.status,JSON.parse(body),Buffer.byteLength(body)]
  }}
  for(const mode of ['socket','delta']){
    const ws=new WebSocket(origin.replace('http','ws')+'/sync'+(mode==='socket'?'?delta=0':''),{headers,handshakeTimeout:3000})
    sockets.push(ws)
    await once(ws,'open',{signal})
    const decode=mode==='delta'?globalThis.SyncDelta.decoder():x=>x
    methods[mode]=async data=>{
      const response=once(ws,'message',{signal})
      ws.send(JSON.stringify(data))
      const [bytes]=await response
      const [status,,packet]=JSON.parse(bytes)
      return [status,status===200?decode(packet):packet,bytes.length]
    }
  }
  for(const request of Object.values(methods)){
    assert.equal((await request({controller,seq:1,actions:Array(33).fill([])}))[0],400)
    assert.equal((await request({controller:'stale',seq:1,actions:[]}))[0],409)
  }
  const samples={http:[],socket:[],delta:[]}
  // Interleave requests for the same stationary player in one live realm.
  for(let i=0;i<110;i++){
    const names=Object.keys(methods)
    for(let j=0;j<3;j++){
      const name=names[(i+j)%3]
      const start=performance.now()
      const [status,state,bytes]=await methods[name]({controller,seq:++seq,actions:[],chatSeen:0})
      const ms=performance.now()-start
      assert.equal(status,200)
      assert.ok(Number.isFinite(state.simAt))
      if(i>=10)samples[name].push({ms,bytes})
    }
  }
  for(const [name,list] of Object.entries(samples)){
    list.sort((a,b)=>a.ms-b.ms)
    console.log(JSON.stringify({name,count:list.length,p50ms:list[49].ms,p95ms:list[94].ms,
      meanUncompressedResponseBytes:list.reduce((sum,x)=>sum+x.bytes,0)/list.length}))
  }
}finally{
  for(const ws of sockets)ws.terminate()
  child.kill()
  await exited
  await rm(dir,{recursive:true,force:true})
}
