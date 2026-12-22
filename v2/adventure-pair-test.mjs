import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:net'
import {DatabaseSync} from 'node:sqlite'
import {setTimeout as delay} from 'node:timers/promises'
import {gridVersion,rulesVersion} from './grid-version.js'
import {shortcutLanding} from './grid-links.js'
import {agilityThreshold} from './district-agility.js'
import {shortcuts} from './pilot-ground.js'

async function loopback(){
  const listener=createServer().listen(0,'127.0.0.1')
  await once(listener,'listening')
  const {port}=listener.address()
  await new Promise(done=>listener.close(done))
  return 'http://127.0.0.1:'+port
}

const stage=process.env.RIFT_TEST_OUTPUT||join(import.meta.dirname,'../outputs')
export async function launchRealm({origin,folder,hosted}){
  const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^RIFT(MARCH)?_/i.test(key)))
  Object.assign(env,{RIFTMARCH_PORT:new URL(origin).port,RIFTMARCH_DATA:folder,
    RIFTMARCH_PRACTICE:'off',RIFTMARCH_DEMO_SHOP:'off'})
  if(hosted)Object.assign(env,{RIFT_TEST_OUTPUT:stage,RIFTMARCH_ADVENTURE:'on'})
  const child=spawn(process.execPath,['server.mjs'],{cwd:import.meta.dirname,env,
    windowsHide:true,stdio:['ignore','pipe','inherit']})
  const exited=once(child,'exit')
  const stop=async()=>{
    if(child.exitCode===null&&child.signalCode===null)child.kill()
    assert.deepEqual(await exited,[0,null])
  }
  try{
    const [ready]=await once(child.stdout,'data',{signal:AbortSignal.timeout(25000)})
    assert.equal(String(ready).trim(),'Riftmarch ready at '+origin)
    return stop
  }catch(e){child.kill();throw e}
}

export function httpPlayer(origin,index,{hosted}={}){
  const build=hosted?readFileSync(join(stage,'private-build.txt'),'utf8').trim():undefined
  if(hosted)origin+='/adventure'
  let cookie='',controller,seq
  async function post(path,data){
    const res=await fetch(origin+path,{method:'POST',signal:AbortSignal.timeout(15000),
      headers:{origin:new URL(origin).origin,cookie,'content-type':'application/json',connection:'close'},
      body:JSON.stringify({gridVersion,rulesVersion,...data})})
    assert.equal(res.status,200,path)
    const header=res.headers.get('set-cookie')
    if(header){
      if(hosted)assert(header.includes('Path=/adventure;'))
      cookie=header.split(';')[0]
    }
    return res.json()
  }
  return {
    post,
    get cookie(){return cookie},
    async enter(){
      const p=await post('/join',{build})
      controller=p.controller
      seq=0
      assert.equal(p.state.social.selfId,p.playerId)
      assert.equal(p.state.rulesVersion,rulesVersion)
      assert.equal(p.state.gridVersion,gridVersion)
      assert(!p.state.privateMap&&!p.state.testShop)
      return p.state
    },
    async sync(actions){
      const s=await post('/sync',{controller,seq:++seq,actions})
      assert.equal(s.acceptedSeq,seq)
      return s
    }
  }
}

const position=s=>[s.hero.x,s.hero.z]
const items=(s,id)=>s.hero.bag.filter(k=>k===id).length
const assets=({hero:{bag,equipped},gold,stash,bankGold,xp,skillXP,levels,mineXP,kitClaimed})=>
  ({bag,equipped,gold,stash,bankGold,xp,skillXP,levels,mineXP,kitClaimed})
const saved=s=>({...assets(s),agilityXP:s.agilityXP,agilityLevel:s.agilityLevel,position:position(s)})
const summary=s=>[position(s),s.mineXP,s.mining.status,s.social.trade?.status,s.hero.hp,s.combatTimer,s.shortcutId,s.targetId]

// Both clients send their own sequence and session, including while waiting for the peer.
export async function adventurePair({launch=launchRealm,client=httpPlayer,hosted=false}={}){
  const origin=await loopback(),folder=mkdtempSync(join(tmpdir(),'mep-pair-'))
  const options={origin,folder,hosted}
  const a=client(origin,0,options),b=client(origin,1,options)
  const root=hosted?join(folder,'adventure'):folder
  const file=join(root,hosted?'hosted-world-1':'','realm.sqlite')
  const vault=hosted?join(root,'hosted.sqlite'):file
  const table=hosted?'travelers':'players'
  async function startHost(){
    stop=await launch(options)
    if(hosted){
      const before=await a.post('/status',{})
      assert.equal(before.current,null)
      assert.equal(before.player?.name,a.cookie?'Arlo':undefined)
      const {current}=await a.post('/start',{name:'Arlo',world:'Arlo Vale',mode:'listed'})
      assert(current.owner&&current.mode==='listed'&&current.count===1&&current.id===1)
      assert.equal(current.name,'Arlo Vale')
    }
    A=await a.enter()
    assert.equal(A.population,1)
  }
  async function joinGuest(){
    if(hosted){
      const {current}=await a.post('/status',{})
      assert(current.owner&&current.mode==='listed')
      const menu=await b.post('/status',{})
      assert(menu.worlds.some(w=>w.id===current.id&&w.host==='Arlo'))
      const guest=await b.post('/enter',{name:'Oren',id:current.id})
      assert.equal(guest.player.name,'Oren')
      assert(!guest.current.owner&&guest.current.id===1&&guest.current.count===2)
      assert.equal(guest.current.host,'Arlo')
      console.log(JSON.stringify({lobby:'listed host and guest',world:guest.current.name,count:guest.current.count}))
    }
    B=await b.enter()
  }
  let stop,A,B
  const report=step=>console.log(JSON.stringify({step,tick:A.worldTick,host:summary(A),guest:B&&summary(B)}))
  async function enter(){
    await startHost()
    await joinGuest()
    assert.equal(B.population,2)
    assert(a.cookie&&b.cookie&&a.cookie!==b.cookie,'Expected separate guest credentials')
    assert.equal(A.social.selfId,'p1')
    assert.equal(B.social.selfId,'p2')
  }
  async function until(label,ok,host=[],guest=[],timeout=12000){
    const end=Date.now()+timeout
    do{
      ;[A,B]=await Promise.all([a.sync(host),b.sync(guest)])
      host=guest=[]
      assert.equal(A.population,2)
      assert.equal(B.population,2)
      if(ok(A,B)){report(label);return}
      await delay(320)
    }while(Date.now()<end)
    report('timeout '+label)
    assert.fail(label)
  }
  const both=fn=>(a,b)=>fn(a)&&fn(b)
  const peers=()=>[A,B].every((s,i)=>s.rivals.some(r=>r.id===(i?'p1':'p2')&&!('bag' in r)))
  try{
    await startHost()
    assert.equal(A.mineXP,0)
    await a.sync([['walk',-6.5,-.5]])
    for(let i=0;i<40&&A.hero.x> -4;i++){await delay(350);A=await a.sync([])}
    assert(A.hero.x<=-4&&A.population===1)
    report('host played alone')
    await joinGuest()
    assert.equal(B.mineXP,0)
    assert(a.cookie&&b.cookie&&a.cookie!==b.cookie,'Expected separate guest credentials')
    await until('late join and mutual visibility',peers)
    await until('ore approach',(a,b)=>a.hero.x===-6.5&&b.hero.x===6.5&&a.hero.z===-.5&&b.hero.z===-.5,
      [['walk',-6.5,-.5]],[['walk',6.5,-.5]])
    await until('both started mining',both(s=>s.mining.active),
      [['mine','mine','west']],[['mine','mine','east']])
    await until('both mined iron',both(s=>s.mineXP===10&&items(s,'ironOre')===1),[],[],70000)
    const shop=[['target','merchant']]
    const visited=new Set()
    await until('merchant',()=>{
      for(const s of [A,B])if(s.events.some(e=>e.type==='shop'))visited.add(s.social.selfId)
      return visited.size===2
    },shop,shop,40000)
    const kit=[['claimKit'],['sell','arrow',12]]
    await until('kit and resale',both(s=>s.kitClaimed&&s.hero.equipped.weapon==='sword1'&&s.gold===3&&s.market.arrow?.qty===24),kit,kit)
    await until('request',(a,b)=>a.social.trade?.status==='outgoing'&&b.social.trade?.status==='incoming',[['trade','p2']])
    const id=A.social.trade.id
    await until('open',both(s=>s.social.trade?.status==='open'),[],[['acceptTrade',id]])
    await until('offers',both(s=>s.social.trade?.revision===2),
      [['offer',id,{items:{ironOre:1},gold:0}]],[['offer',id,{items:{},gold:2}]])
    await until('first confirmation',(a,b)=>a.social.trade?.confirmed&&b.social.trade?.peerConfirmed,[['confirmTrade',id,2]])
    assert.equal(items(A,'ironOre'),1)
    assert.equal(B.gold,3)
    await until('exchange settled',(a,b)=>!a.social.trade&&!b.social.trade&&a.gold===5&&b.gold===1&&items(a,'ironOre')===0&&items(b,'ironOre')===2,
      [],[['confirmTrade',id,2]])
    const bank=[['bank']]
    visited.clear()
    await until('bank',()=>{
      for(const s of [A,B])if(s.events.some(e=>e.type==='bank'))visited.add(s.social.selfId)
      return visited.size===2
    },bank,bank,40000)
    await until('banked', (a,b)=>a.bankGold===4&&b.bankGold===1&&a.gold===1&&b.gold===0&&
      !items(a,'bow1')&&!items(b,'ironOre')&&a.stash.includes('bow1')&&b.stash.filter(k=>k==='ironOre').length===2,
      [['depositGold',4],['deposit','bow1',1]],[['depositGold',1],['deposit','ironOre',2]])
    const inventory=[A,B].map(assets)
    const world=A.market.arrow
    const checkWorld=s=>{
      const {qty,nextAt}=s.market.arrow
      const lost=world.qty-qty
      assert(lost>=0&&qty>0)
      assert.equal(nextAt,world.nextAt+60000*lost,'resale timer advanced by elapsed minutes')
      assert(Math.abs(nextAt-Date.now()-30000)<35000)
    }
    await stop()
    stop=null
    // Move only the two disposable characters and seed their Agility requirement.
    // This skips the level grind and the road to Widow Glen. No combat or loot is seeded.
    const route=shortcuts.find(r=>r.id==='AG06A')
    const [pad,exit]=route.travel_XZY.map(p=>shortcutLanding(...p))
    const db=new DatabaseSync(vault)
    try{
      const rows=db.prepare('SELECT id,profile FROM '+table+' ORDER BY id').all()
      assert.deepEqual(rows.map(r=>r.id),[1,2])
      for(const {id,profile} of rows){
        const s=JSON.parse(profile)
        assert.deepEqual(assets(s),inventory[id-1])
        Object.assign(s.hero,{x:pad.x+1-id,z:pad.z})
        Object.assign(s,{agilityXP:agilityThreshold(99),agilityLevel:99})
        db.prepare('UPDATE '+table+' SET profile=? WHERE id=?').run(JSON.stringify(s),id)
      }
    }finally{db.close()}
    await enter()
    assert.deepEqual([A,B].map(assets),inventory)
    for(const s of [A,B]){checkWorld(s);assert.equal(s.agilityLevel,99)}
    await until('Widow Glen fixture',peers)
    const hp=[A.hero.hp,B.hero.hp]
    await until('mutual combat',(a,b)=>a.hero.hp<hp[0]&&b.hero.hp<hp[1]&&a.combatTimer>0&&b.combatTimer>0,
      [['target','p2']],[['target','p1']],35000)
    const cross=[['useShortcut',route.id]]
    await until('escape during combat',a=>a.shortcutId===route.id&&a.combatTimer>0,cross,[['target',null]])
    await until('pursuer follows',(_,b)=>b.shortcutId===route.id,[],cross)
    await until('both landed',both(s=>!s.shortcutId&&s.hero.x===exit.x&&s.hero.z===exit.z&&s.hero.hp>0))
    for(const s of [A,B])assert(Object.values(s.skillXP).some(v=>v>0),'combat experience')
    const expected=[A,B].map(saved)
    const end=Date.now()+(hosted?65000:30000)
    do{await delay(1000);A=await a.sync([])}while(A.population===2&&Date.now()<end)
    assert.equal(A.population,1)
    assert(!A.rivals.some(r=>r.id==='p2'))
    assert.deepEqual(saved(A),expected[0])
    report('guest disconnected')
    await stop()
    stop=null
    if(hosted){
      const vaultReader=new DatabaseSync(vault,{readOnly:true})
      try{
        const rows=vaultReader.prepare('SELECT name,lastWorld,profile FROM travelers ORDER BY id').all()
        assert.deepEqual(rows.map(r=>[r.name,r.lastWorld]),[['Arlo',1],['Oren',1]])
        assert.deepEqual(rows.map(r=>saved(JSON.parse(r.profile))),expected)
      }finally{vaultReader.close()}
    }
    const reader=new DatabaseSync(file,{readOnly:true})
    try{
      const profiles=reader.prepare('SELECT profile FROM players ORDER BY id').all()
      assert.deepEqual(profiles.map(r=>saved(JSON.parse(r.profile))),expected)
      checkWorld(JSON.parse(reader.prepare('SELECT state FROM world').get().state))
    }finally{reader.close()}
    await enter()
    await until('both rejoined',peers)
    assert.deepEqual([A,B].map(saved),expected)
    for(const s of [A,B])checkWorld(s)
    console.log(JSON.stringify({passed:true,hosted,fixture:'AG06A entry and Agility 99',players:expected,market:A.market.arrow}))
  }finally{
    if(stop)await stop()
    rmSync(folder,{recursive:true,force:true})
  }
}
// Default to the Adventure lobby. Use --realm for direct Realm regression checks.
if(import.meta.main)await adventurePair({hosted:!process.argv.includes('--realm')})
