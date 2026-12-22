import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {rulesVersion} from './grid-version.js'

const realm=new Realm()
realm.join('p1','Walker')
let now=0,ws,joins=0,fallback=0
const timers=new Map(),banner={style:{}}
globalThis.document={hidden:false,querySelector:()=>banner}
globalThis.location={protocol:'http:',href:'http://localhost/',hash:''}
globalThis.performance={now:()=>now,timeOrigin:0}
globalThis.setTimeout=(fn,ms)=>{timers.set(fn,now+ms);return fn}
globalThis.clearTimeout=id=>timers.delete(id)
function fire(){
  const [fn,at]=[...timers].sort((a,b)=>a[1]-b[1])[0]
  timers.delete(fn)
  now=Math.max(now,at)
  return fn()
}
const snapshot=seq=>({...structuredClone(realm.snapshot('p1')),rulesVersion,worldTick:Math.floor(now/600),simAt:now,acceptedSeq:seq})
globalThis.fetch=async(path,{body})=>{
  if(path==='/join')joins++
  else fallback++
  return {ok:true,json:async()=>path==='/join'?{controller:'controller'+joins,playerId:'p1',state:snapshot(0)}:snapshot(JSON.parse(body).seq)}
}
globalThis.WebSocket=class{
  static OPEN=1
  readyState=1
  constructor(){ws=this}
  send(body){this.packet=JSON.parse(body)}
  close(){this.readyState=3}
  reply(status){this.onmessage({data:JSON.stringify([status,{},snapshot(this.packet.seq)])})}
}
const {connect}=await import('./online.js')
const game=await connect()
// Chromium can run an overdue timer before dispatching an already received reply.
for(let i=1;i<=10;i++){
  const request=fire()
  assert.equal(ws.packet.seq,i)
  now+=7400
  fire()
  assert.equal(ws.readyState,1,'late watchdog discarded a queued reply')
  ws.reply(200)
  await request
  assert.equal(game.acceptedSeq,i)
}
assert.equal(fallback,0)
assert.equal(joins,1)
const stale=fire()
ws.reply(409)
await stale
assert.ok(game.staleTab)
assert.equal(timers.size,0)
assert.equal(joins,1)
console.log('74s delayed dispatch, ordered sync and stale controller passed')

// A genuinely silent socket still falls back once with the same sequence.
for(const late of [false,true]){
  const client=await connect()
  const request=fire()
  const sent=now
  if(late)now+=7400
  fire()
  if(late){
    assert.equal(ws.readyState,1)
    fire()
  }
  await request
  assert.equal(now-sent,late?7650:2000)
  assert.equal(ws.readyState,3)
  assert.equal(client.acceptedSeq,1)
  timers.clear()
}
assert.equal(fallback,2)
const expired=await connect()
const poll=fire()
ws.reply(401)
await poll
assert.equal(expired.connected,false)
const prior=joins
await fire()
assert.equal(joins,prior+1)
assert.ok(expired.connected)
const mismatch=fire()
ws.reply(426)
await mismatch
assert.ok(expired.staleTab)
assert.equal(timers.size,0)
console.log('silent socket deadlines, fallback, expired session and version mismatch passed')

// The HTTP body may also be ready behind an overdue timeout.
const fetchReply=globalThis.fetch
let signal,finish
globalThis.fetch=(path,opts)=>new Promise((resolve,reject)=>{
  signal=opts.signal
  signal.addEventListener('abort',()=>reject(signal.reason),{once:true})
  finish=()=>resolve(fetchReply(path,opts))
})
const joining=connect()
now+=8000
fire()
assert.equal(signal.aborted,false)
finish()
assert.ok((await joining).connected)
timers.clear()
const silent=connect()
fire()
assert.ok(signal.aborted)
assert.equal((await silent).connected,false)
console.log('HTTP delayed reply and hard timeout passed')
