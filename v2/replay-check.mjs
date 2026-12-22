import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const code=readFileSync('online.js','utf8')
const transport=code.slice(code.indexOf('function syncTransport('),code.indexOf('async function post('))
const applied=new Set(),attempts=[]
let active
function apply(data){
 attempts.push(data.seq)
 applied.add(data.seq)
 return {seq:data.seq}
}
class Socket{
 static OPEN=1
 readyState=1
 constructor(){active=this}
 send(raw){apply(JSON.parse(raw))}
 close(){}
}
const factory=new Function('WebSocket','post','location','sampleSync',transport+';return syncTransport')(
 Socket,async(_,data)=>apply(data),{href:'http://localhost/',protocol:'http:'},()=>{})
globalThis.SyncDelta={decoder:()=>p=>p}
const send=factory(),p={seq:1},urgent={seq:2}
const first=send(p)
assert(send.advance(urgent))
assert(!send.advance({seq:3}))
active.onclose()
assert.equal((await first).seq,1)
assert.equal((await send(urgent)).seq,2)
assert.deepEqual(attempts,[1,2,1,2])
assert.equal(applied.size,2)
console.log('In-flight replay preserves original sequence numbers')
