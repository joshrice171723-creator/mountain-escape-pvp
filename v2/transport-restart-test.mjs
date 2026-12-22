import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join,resolve} from 'node:path'
import {createServer} from 'node:net'
import {setTimeout as delay} from 'node:timers/promises'
import {WebSocket} from 'ws'
import {gridVersion,rulesVersion} from './grid-version.js'
import {TICK_MS} from './gameplay-clock.js'
import {gridCenter} from './navigation.js'
import './sync-delta.js'

const host='127.0.0.1',listener=createServer()
listener.listen(0,host)
await once(listener,'listening')
const port=listener.address().port,origin='http://'+host+':'+port
await new Promise(resolve=>listener.close(resolve))
const temp=resolve(tmpdir()),folder=mkdtempSync(join(temp,'mountain-sync-'))
const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^RIFT(MARCH)?_/i.test(key)))
Object.assign(env,{RIFTMARCH_PORT:String(port),RIFTMARCH_DATA:folder,RIFTMARCH_PRACTICE:'off',RIFTMARCH_DEMO_SHOP:'off'})
let server,socket,cookie='',controller,sequence=0
const decode=globalThis.SyncDelta.decoder()
async function start(){
  server=spawn(process.execPath,['server.mjs'],{cwd:import.meta.dirname,env,windowsHide:true,stdio:['ignore','pipe','inherit']})
  const [ready]=await once(server.stdout,'data',{signal:AbortSignal.timeout(25000)})
  assert.equal(String(ready).trim(),'Riftmarch ready at '+origin)
}
async function stop(){
  if(socket){socket.terminate();socket=null}
  if(!server||server.exitCode!=null||server.signalCode!=null)return
  const done=once(server,'exit')
  server.kill()
  await done
}
async function post(path,body,expected=200){
  const res=await fetch(origin+path,{method:'POST',headers:{origin,cookie,'content-type':'application/json',connection:'close'},
    body:JSON.stringify({gridVersion,rulesVersion,...body}),signal:AbortSignal.timeout(15000)})
  assert.equal(res.status,expected,path)
  if(path==='/join'&&res.ok)cookie=res.headers.get('set-cookie').split(';')[0]
  return res.json()
}
async function enter(){
  const data=await post('/join',{})
  controller=data.controller
  sequence=0
  assert.equal(data.playerId,'p1')
  assert.equal(data.state.acceptedSeq,0)
  assert.equal(data.state.rulesVersion,rulesVersion)
  assert.equal(data.state.gridVersion,gridVersion)
  return data.state
}
const packet=(...actions)=>({controller,gridVersion,rulesVersion,seq:++sequence,actions})
async function send(data){
  const reply=once(socket,'message',{signal:AbortSignal.timeout(8000)})
  socket.send(JSON.stringify(data))
  const [raw]=await reply
  const [status,,body]=JSON.parse(String(raw))
  assert.equal(status,200)
  return decode(body)
}
async function after(t){
  for(let i=0;i<4;i++){
    await delay(i?TICK_MS/2:TICK_MS)
    const state=await send(packet())
    if(state.worldTick>t)return state
  }
  assert.fail('No gameplay boundary after T'+t)
}
const fields=s=>[s.hero.x,s.hero.z,s.hero.stance,s.hero.autoRetaliate,s.hero.hp,s.hero.bag,s.hero.equipped,s.gold,s.bankGold]
try{
  await start()
  await post('/join',{rulesVersion:rulesVersion-1},426)
  const initial=await enter()
  const spawnCell=gridCenter(initial.hero,initial.hero.x,initial.hero.z)
  assert.deepEqual(spawnCell,{x:.5,z:2.5})
  assert.deepEqual([initial.hero.x,initial.hero.z],[spawnCell.x,spawnCell.z])
  socket=new WebSocket('ws://'+host+':'+port+'/sync',{origin,headers:{cookie}})
  await once(socket,'open',{signal:AbortSignal.timeout(8000)})
  const input=packet(['toggleRetaliate'],['setStance','aggressive'],['breakAway'],['move',1,0])
  const ack=await send(input)
  assert.equal(ack.acceptedSeq,input.seq)
  const retry=await post('/sync',input)
  assert.equal(retry.acceptedSeq,input.seq)
  const moved=await after(ack.worldTick)
  assert.equal(moved.hero.autoRetaliate,!initial.hero.autoRetaliate)
  assert.equal(moved.hero.stance,'aggressive')
  assert(moved.hero.x>initial.hero.x&&moved.disengage>0&&moved.running)
  await post('/sync',input,400)
  const halt=packet(['move',0,0],['walk',spawnCell.x,spawnCell.z])
  const acknowledged=await send(halt)
  let settled=await after(acknowledged.worldTick)
  for(let i=0;i<4&&settled.hero.x!==spawnCell.x;i++)settled=await after(settled.worldTick)
  assert.deepEqual([settled.hero.x,settled.hero.z],[spawnCell.x,spawnCell.z])
  const travel=await send(packet(['walk',spawnCell.x+1,spawnCell.z]))
  const destination=await after(travel.worldTick)
  assert.equal(destination.hero.x,spawnCell.x+1)
  const previous=controller
  const checkpoint=await enter() // /join checkpoints the profile synchronously.
  assert.deepEqual(fields(checkpoint),fields(destination))
  await post('/sync',{controller:previous,seq:1,actions:[]},409)
  await stop()
  await start()
  const restored=await enter()
  assert.deepEqual(fields(restored),fields(checkpoint))
  const next=await post('/sync',packet())
  assert.equal(next.acceptedSeq,1)
  assert.deepEqual(fields(next),fields(restored))
  console.log(JSON.stringify({gridVersion,rulesVersion,retry:'WebSocket to HTTP',stale:400,oldController:409,
    mismatch:426,from:[initial.hero.x,initial.hero.z],restored:[restored.hero.x,restored.hero.z],stance:restored.hero.stance}))
}finally{
  await stop()
  assert.equal(dirname(folder),temp)
  assert(folder.startsWith(join(temp,'mountain-sync-')))
  rmSync(folder,{recursive:true,force:true,maxRetries:3})
}
