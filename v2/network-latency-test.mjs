import assert from 'node:assert/strict'
import {Game} from './game.js'
import {Realm} from './realm.js'
import {enqueue,STEP,TICK_MS,ticks} from './gameplay-clock.js'
import {gridVersion,rulesVersion} from './grid-version.js'
import {applyRoot} from './combat-grid.js'

// Exercise the real client and both simulations. Replace the HTTP wire and session
// admission with a virtual clock and the ordered sequence contract from server.mjs.
let now=0,timer,request,failure
const banner={style:{}}
globalThis.location={protocol:'http:',hash:'',href:'http://fixture.invalid/'}
globalThis.document={querySelector:()=>banner,hidden:false}
globalThis.performance={now:()=>now,timeOrigin:0}
globalThis.setTimeout=(fn,ms)=>timer={fn,at:now+ms}
globalThis.clearTimeout=()=>{timer=undefined}
globalThis.WebSocket=undefined
globalThis.fetch=async(path,options)=>{
  try{return await request(path,JSON.parse(options.body))}
  catch(error){
    // The client deliberately catches transport errors. Preserve unexpected test failures.
    if(!['lost request','lost response'].includes(error.message))failure=error
    throw error
  }
}
const {connect}=await import('./online.js')
class VirtualSocket{
  static OPEN=1
  readyState=1
  bufferedAmount=0
  encode=globalThis.SyncDelta.encoder(true)
  close(){this.readyState=3}
  async send(body){
    try{
      const reply=await globalThis.fetch('/sync',{body})
      this.onmessage({data:'[200,{},'+this.encode(await reply.json())+']'})
    }catch(error){
      if(!['lost request','lost response'].includes(error.message))failure=error
      this.onerror()
    }
  }
}
const settle=()=>new Promise(resolve=>setImmediate(resolve))
const pose=g=>[g.hero.x,g.hero.z,g.hero.hp,g.hero.root,g.hero.ward,g.hero.wardCharge,g.energy,g.mana,...g.bag]

async function run(rtt,socket){
  now=0
  globalThis.WebSocket=socket?VirtualSocket:undefined
  const realm=new Realm(),solo=new Game()
  realm.sim.rivals=[]
  const online=realm.join('runner','Runner')
  solo.rivals=[]
  solo.actors=[solo.hero]
  for(const g of [solo,online]){
    Object.assign(g.hero,{x:-10.5,z:-25.5,hp:20,wardCharge:100})
    g.bag.push('food','food')
    g.running=false
  }
  const accepted=[],packets=[]
  let seq=0,serverTick=0,jitter=0,drop='',retry,stale,badVersion=false
  const advance=to=>{
    assert(to>=now)
    while((serverTick+1)*TICK_MS<=to){
      serverTick++
      realm.step(STEP)
      solo.update(STEP)
      assert.deepEqual(pose(online),pose(solo),'RTT '+rtt+' authoritative T'+serverTick)
    }
    now=to
  }
  function snapshot(){
    const view=structuredClone(realm.snapshot('runner'))
    return {...view,rulesVersion,acceptedSeq:seq,worldTick:serverTick,simAt:serverTick*TICK_MS,
      deadlines:{root:serverTick+ticks(online.hero.root),impacts:online.pendingStrikes.map(s=>s.dueTick)}}
  }
  const ok=data=>({ok:true,json:async()=>data})
  request=async(path,data)=>{
    assert.deepEqual([data.gridVersion,data.rulesVersion],[gridVersion,rulesVersion])
    if(path==='/join'){seq=0;online.move(0,0);return ok({controller:'virtual',state:snapshot()})}
    assert.equal(path,'/sync')
    if(badVersion)return ok({...snapshot(),rulesVersion:rulesVersion+1})
    packets.push(structuredClone(data))
    const outbound=Math.max(0,rtt/2+jitter)
    advance(now+outbound)
    if(drop==='input'){drop='';retry=data;throw Error('lost request')}
    if(retry){assert.deepEqual(data,retry);retry=null}
    assert(data.seq===seq+1||data.seq===seq)
    if(data.seq>seq){
      seq=data.seq
      const tick=serverTick+1
      for(const [op,...args] of data.actions){
        accepted.push({op,tick})
        for(const g of [online,solo])enqueue(g,op,()=>g[op](...args),tick)
      }
    }
    const state=stale??snapshot()
    advance(now+Math.max(0,rtt/2-jitter/2))
    if(drop==='reply'){drop='';retry=data;throw Error('lost response')}
    return ok(state)
  }
  const poll=async()=>{
    const task=timer
    assert(task)
    advance(Math.max(now,task.at))
    await task.fn()
  }
  const client=await connect()
  const before=pose(client)
  advance(480)
  jitter=rtt?15:0
  client.move(-1,0)
  assert.equal(client.previewYaw,-Math.PI/2)
  assert.equal(client.intentFeedback.at,480)
  assert.deepEqual(pose(client),before)
  await settle()
  assert.equal(client.previewYaw,undefined)
  const start=accepted[0].tick
  assert.equal(start,rtt===300?2:1)
  assert.deepEqual(pose(client),before)
  const old=snapshot()
  jitter=rtt?-20:0
  advance(Math.max(now,start*TICK_MS))
  await poll()
  assert.equal(client.hero.x,-11.5)
  assert.equal(client.worldTick,start)
  client.move(0,0)
  await settle()
  const stopped=accepted.at(-1).tick
  advance(Math.max(now,stopped*TICK_MS))
  await poll()
  const afterStop=pose(client)
  assert.equal(client.hero.x,-11.5)
  stale=old
  await poll()
  assert.deepEqual(pose(client),afterStop)
  assert.equal(client.worldTick,stopped)
  stale=null
  // Lose the acknowledgement after the realm has accepted food and a toggle.
  jitter=rtt?35:0
  drop='reply'
  client.eat()
  client.toggleRun()
  assert.deepEqual(pose(client),afterStop)
  await settle()
  // A lost socket reply immediately falls back to HTTP. Plain HTTP uses its retry timer.
  assert.equal(client.connected,socket)
  const lost=packets.at(socket?-2:-1)
  if(!socket)await poll()
  assert(client.connected)
  assert.deepEqual(packets.at(-1),lost)
  assert.equal(accepted.filter(a=>a.op==='eat').length,1)
  if(socket){
    advance(Math.max(now,accepted.at(-1).tick*TICK_MS))
    await poll()
  }
  assert.equal(client.hero.hp,38)
  assert.equal(client.bag.filter(id=>id==='food').length,1)
  assert.equal(client.running,true)
  // Lose an input before admission. Retry must use the identical envelope.
  drop='input'
  client.setWard('magic')
  await settle()
  assert(!client.connected)
  await poll()
  assert.equal(accepted.filter(a=>a.op==='setWard').length,1)
  const due=accepted.at(-1).tick
  advance(Math.max(now,due*TICK_MS))
  await poll()
  assert.equal(client.hero.ward,'magic')
  assert.deepEqual(pose(client),pose(online))
  // A fresh client must start from authoritative restrictions and pending impacts.
  const other=realm.join('partner','Opponent')
  Object.assign(online.hero,{x:.5,z:81.5})
  Object.assign(other.hero,{x:1.5,z:81.5})
  const social=realm.social
  assert(social.command(online,['duel','partner',{style:'any'}]))
  assert(social.command(other,['acceptDuel','runner',social.snapshot('partner').duel.id]))
  Object.assign(online.hero,{x:.5,z:172.5})
  Object.assign(other.hero,{x:.5,z:172.5})
  const stacked=await connect()
  assert.equal(stacked.social.duel.status,'active')
  const peer=stacked.rivals.find(a=>a.id==='partner')
  assert.deepEqual([peer.x,peer.z],[stacked.hero.x,stacked.hero.z])
  social.duels.end(social.duels.active.get('runner'),'Fixture complete')
  Object.assign(online.hero,{glider:'flight',shortcutY:12})
  const flight=await connect()
  assert.deepEqual([flight.hero.glider,flight.hero.shortcutY],['flight',12])
  delete online.hero.glider
  delete online.hero.shortcutY
  applyRoot(online.hero,1.2)
  online.pendingStrikes.push({a:other.hero,b:online.hero,dueTick:serverTick+3})
  const bound=await connect()
  bound.move(1,0)
  assert.equal(bound.previewYaw,undefined)
  assert.equal(bound.deadlines.root,serverTick+3)
  assert.deepEqual(bound.deadlines.impacts,[serverTick+3])
  badVersion=true
  await settle()
  if(failure)throw failure
  assert(bound.staleTab&&!bound.connected)
  assert.equal(bound.rulesVersion,rulesVersion)
  console.log(JSON.stringify({socket,rtt,feedbackMs:0,boundaryWaitMs:start*TICK_MS-480,accepted:accepted.length,ticks:serverTick}))
}
for(const socket of [false,true])for(const rtt of [0,50,150,300])await run(rtt,socket)


