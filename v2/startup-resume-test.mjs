import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createServer} from 'node:net'
import {setTimeout as delay} from 'node:timers/promises'
import {gridVersion,rulesVersion} from './grid-version.js'

const host='127.0.0.1',listener=createServer()
listener.listen(0,host)
await once(listener,'listening')
const port=listener.address().port,origin='http://'+host+':'+port
await new Promise(resolve=>listener.close(resolve))
const temp=resolve(tmpdir()),folder=mkdtempSync(join(temp,'mountain-sync-'))
const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^RIFT(MARCH)?_/i.test(key)))
Object.assign(env,{RIFTMARCH_PORT:String(port),RIFTMARCH_DATA:folder,RIFTMARCH_PRACTICE:'off',RIFTMARCH_DEMO_SHOP:'off'})
let server,cookie='',controller,sequence=0

async function start(){
  server=spawn(process.execPath,['server.mjs'],{cwd:import.meta.dirname,env,windowsHide:true,stdio:['ignore','pipe','inherit']})
  const [ready]=await once(server.stdout,'data',{signal:AbortSignal.timeout(25000)})
  assert.equal(String(ready).trim(),'Riftmarch ready at '+origin)
}
async function stop(){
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
const population=async()=> (await (await fetch(origin+'/health')).json()).online
const fields=s=>[s.hero.x,s.hero.z,s.hero.hp,s.hero.bag,s.hero.equipped,s.gold]
try{
  await start()
  const initial=await enter()
  // Full client syncs while loading terrain, then stalls before the first input.
  for(let i=0;i<86;i++)await post('/sync',packet())
  await delay(13500)
  assert.equal(await population(),0,'inactive character must leave the world')
  const next=packet(['move',0,0])
  await post('/sync',{...next,controller:'old'},409)
  await post('/sync',{...next,seq:89},400)
  await post('/sync',{...next,rulesVersion:rulesVersion-1},426)
  await post('/sync',{...next,actions:[['toggleRetaliate']]},401)
  assert.equal(await population(),0,'invalid packets must not revive a player')
  const resumed=await post('/sync',next)
  assert.equal(resumed.acceptedSeq,87)
  assert.deepEqual(fields(resumed),fields(initial))
  assert.equal(await population(),1)
  assert.equal((await post('/sync',next)).acceptedSeq,87)
  await post('/sync',packet(['move',1,0]))
  await delay(1250)
  const moved=await post('/sync',packet(['move',0,0]))
  assert.ok(moved.hero.x>initial.hero.x,'accepted movement must reach the world')
  const old=packet()
  await enter()
  await post('/sync',old,409)
  await post('/sync',packet(['toggleRetaliate']))
  await delay(13500)
  assert.equal(await population(),0)
  await post('/sync',packet(),401)
  console.log('startup resume, population, profile, duplicate, takeover and ordinary expiry passed')
}finally{
  await stop()
  rmSync(folder,{recursive:true,force:true})
}
