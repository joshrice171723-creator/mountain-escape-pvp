// Three real installs with independent vaults. No external listeners or accounts.
import {directoryServer} from './adventure-directory.mjs'
import {randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {fork} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {gridVersion,rulesVersion} from './grid-version.js'
const key=randomBytes(32).toString('hex')
const hub=directoryServer({key})
hub.listen(0,'127.0.0.1')
await once(hub,'listening')
const data=mkdtempSync(join(tmpdir(),'mep-private-three-'))
const entry=resolve(process.argv[2]||'server.mjs')
const stage=resolve(process.argv[3]||'../graphics/stage-v90-b')
const clients=[]
async function install(name,port){
  const child=fork(entry,[],{execArgv:[],env:{PATH:process.env.PATH,
    RIFTMARCH_ADVENTURE:'on',RIFTMARCH_DATA:join(data,name),RIFTMARCH_PORT:String(port),
    RIFTMARCH_DEMO_SHOP:'off',RIFT_TEST_OUTPUT:stage,
    MEP_DIRECTORY_URL:'ws://127.0.0.1:'+hub.address().port,MEP_DIRECTORY_KEY:key},
    stdio:['ignore','ignore','inherit','ipc']})
  const done=once(child,'exit')
  clients.push({child,done})
  const [message]=await Promise.race([once(child,'message'),done.then(()=>{throw Error('server startup failed')})])
  const origin='http://127.0.0.1:'+port
  let cookie
  async function call(op,body={},want=200){
    const res=await fetch(origin+'/adventure/'+op,{method:'POST',headers:{origin,...(cookie?{cookie}:{}),'content-type':'application/json'},
      body:JSON.stringify({gridVersion,rulesVersion,build:message.ready,...body}),signal:AbortSignal.timeout(85000)})
    if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
    const out=await res.json()
    assert.equal(res.status,want,name+' '+op+' '+res.status+' '+out.error)
    return out
  }
  const appearance={sex:1,hair:3,hairColor:2,beard:0,eyes:6,skin:5}
  await call('create',{name,appearance:{...appearance,hair:6}},400)
  const status=await call('create',{name,appearance})
  assert.deepEqual(status.characters[0].appearance,appearance)
  for(let i=0;i<50;i++){
    if((await call('status')).directory==='connected')return call
    await delay(100)
  }
  throw Error('Directory did not connect.')
}
async function during(fn){
  for(let i=0;i<45;i++){const v=await fn();if(v)return v;await delay(120)}
  assert.fail('Directory did not converge')
}
try{
  const [a,b,c]=await Promise.all(['Hawke','Maple','Brock'].map((name,i)=>install(name,43961+i)))
  const speak=(client,text)=>client('lounge',{characterId:1,text})
  await speak(a,'Which world?')
  assert.equal((await speak(c)).messages.at(-1).text,'Which world?')
  assert.equal((await c('status')).current,null)
  await b('start',{mode:'solo',world:'Private Hill'})
  await b('lounge',{characterId:1},409)
  assert.equal((await a('status')).worlds.length,0)
  await b('leave')
  await Promise.all([a('start',{mode:'listed',world:'Briar Reach'}),b('start',{mode:'listed',world:'Wolf Rise'})])
  const list=await during(async()=>{const s=await c('status');return s.worlds.length===2&&s.worlds})
  assert.deepEqual(list.map(w=>w.name).sort(),['Briar Reach','Wolf Rise'])
  assert.equal((await c('status')).current,null)
  assert.equal((await speak(c,'Briar Reach')).messages.at(-1).world,'Lobby')
  console.log('PASS shared chat before playing, two visible independent worlds, Solo hidden')
  const id=list.find(w=>w.name==='Briar Reach').id
  await a('join')
  await b('join')
  await b('lounge',{text:'We are ready'})
  assert.equal((await speak(c)).messages.at(-1).world,'Wolf Rise')
  await c('enter',{id,characterId:1})
  const joined=await c('join')
  assert.equal(joined.state.population,2)
  assert.deepEqual(joined.state.hero.appearance,{sex:1,hair:3,hairColor:2,beard:0,eyes:6,skin:5})
  assert.equal(joined.state.testImmortal,undefined)
  assert.equal((await a('status')).current.count,2)
  assert.equal(joined.sharedLobby,true)
  const team=await Promise.all(['Finch','Nova','Birch','Drift'].map((n,i)=>install(n,43965+i)))
  const reserve=async guest=>{
    const listing=await during(async()=>(await guest('status')).worlds.find(w=>w.id===id))
    assert.equal(listing.capacity,5)
    return guest('enter',{id})
  }
  await Promise.all(team.slice(0,3).map(reserve))
  const others=await Promise.all(team.slice(0,3).map(guest=>guest('join')))
  assert.equal(new Set([joined,...others].map(s=>s.playerId)).size,4)
  assert.equal((await a('status')).current.count,5)
  await during(async()=>(await team[3]('status')).worlds.find(w=>w.id===id&&w.count===5))
  await team[3]('enter',{id},409)
  assert.equal((await team[3]('status')).current,null)
  const report=await Promise.all(others.map((j,i)=>team[i]('sync',{controller:j.controller,seq:1,actions:[]})))
  assert(report.every(r=>r.population===5))
  for(const guest of team.slice(0,3))await guest('leave')
  console.log('PASS five live players synchronized on one host, sixth blocked, seats released')
  await c('select',{id:1},409)
  const sync=await c('sync',{controller:joined.controller,actions:[['toggleRun']],seq:1})
  assert.equal(sync.acceptedSeq,1)
  // An accepted sequence is queued until the next authoritative tick.
  await delay(1300)
  const settled=await c('sync',{controller:joined.controller,actions:[],seq:2})
  assert.notEqual(settled.running,joined.state.running)
  await c('leave')
  assert.equal((await a('status')).current.count,1)
  await c('enter',{id})
  const back=await c('join')
  assert.equal(back.playerId,joined.playerId)
  assert.deepEqual(back.state.hero.appearance,joined.state.hero.appearance)
  assert.equal(back.state.running,settled.running)
  console.log('PASS joined guest, authoritative command, leave and rejoin, saved guest restored')
  await a('leave')
  await during(async()=>!(await c('status')).worlds.some(w=>w.id===id))
  await c('sync',{controller:back.controller,actions:[],seq:1},410)
  assert.equal((await c('status')).current,null)
  await b('leave')
  console.log('PASS closed world removed, guest released')
}finally{
  for(const {child} of clients)if(child.connected)child.send('save-and-stop')
  await Promise.allSettled(clients.map(c=>c.done))
  hub.close()
  rmSync(data,{recursive:true,force:true})
}
