import {gridVersion,rulesVersion} from './grid-version.js'
import {INN} from './shop-sites.js'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {setTimeout as delay} from 'node:timers/promises'
import {DatabaseSync} from 'node:sqlite'
import {statSync,writeFileSync} from 'node:fs'
import {join as pathJoin} from 'node:path'

const cwd=fileURLToPath(new URL('.',import.meta.url))
const folder=mkdtempSync(fileURLToPath(new URL('../test-realm-',import.meta.url)))
const port='43239', origin='http://127.0.0.1:'+port
let child
async function start(){
  child=spawn(process.execPath,['server.mjs'],{windowsHide:true,cwd,
    env:{...process.env,RIFTMARCH_PORT:port,RIFTMARCH_DATA:folder},stdio:['ignore','pipe','inherit']})
  const [line]=await once(child.stdout,'data',{signal:AbortSignal.timeout(8000)})
  assert.equal(String(line).trim(),'Riftmarch ready at '+origin)
}
async function stop(){
  if(!child||child.exitCode!==null||child.signalCode!==null)return
  const done=once(child,'exit')
  child.kill()
  await done
}
async function post(p,path,data,status=200){
  const res=await fetch(origin+path,{method:'POST',headers:{origin,'content-type':'application/json',cookie:p.cookie||'',connection:'close'},body:JSON.stringify({gridVersion,rulesVersion,...data})})
  assert.equal(res.status,status,path)
  if(path==='/join')p.cookie=res.headers.get('set-cookie').split(';')[0]
  return res.json()
}
async function join(p){
  const {controller,state}=await post(p,'/join',{})
  Object.assign(p,{controller,seq:0})
  return state
}
const sync=(p,...actions)=>post(p,'/sync',{controller:p.controller,seq:++p.seq,actions})
const peer=s=>s.rivals.find(r=>r.id==='p1')
async function kit(p){
  await sync(p,['target','rangedTrader'])
  for(let i=0;i<220;i++){
    await delay(150)
    const state=await sync(p)
    if(!state.events.some(e=>e.type==='shop'&&e.actorId==='rangedTrader'))continue
    const s=await sync(p,['claimKit'])
    if(s.kitClaimed){
      assert.equal(s.hero.equipped.weapon,'sword1')
      for(const id of Object.values(s.hero.equipped))assert(!s.hero.bag.includes(id))
      assert.equal(s.hero.bag.filter(x=>x==='arrow').length,20)
      return
    }
  }
  assert.fail('Shop unreachable')
}
function fields({hero,gold,xp,levels,skillXP,kitClaimed,stash,bankGold,market}){
  const {x,z,bag,equipped}=hero
  return {x,z,bag,equipped,gold,xp,levels,skillXP,kitClaimed,stash,bankGold,market}
}
try{
  await start()
  const a={},b={}
  await join(a)
  const initial=await join(b)
  assert.notEqual(a.cookie,b.cookie)
  assert.equal(initial.population,2)
  assert.ok(peer(initial)&&!('bag' in peer(initial)))
  await sync(a,['move',1,0])
  await delay(300)
  await sync(a,['move',0,0])
  assert.ok(peer(await sync(b)).x>peer(initial).x)
  await Promise.all([kit(a),kit(b)])
  const denied=await sync(a,['sell','sword1',1])
  assert.equal(denied.gold,0)
  assert.equal(denied.market.sword1,undefined)
  const removed=await sync(a,['unequip','weapon'])
  assert.equal(removed.hero.equipped.weapon,undefined)
  assert.equal(removed.hero.bag.filter(id=>id==='sword1').length,1)
  const worn=await sync(a,['use',removed.hero.bag.indexOf('sword1')])
  assert.equal(worn.hero.equipped.weapon,'sword1')
  assert(!worn.hero.bag.includes('sword1'))
  const before=Date.now()
  const sale=await sync(a,['sell','arrow',20])
  assert.equal(sale.gold,5)
  assert.equal(sale.market.arrow.qty,20)
  assert.ok(sale.market.arrow.nextAt>=before+60000&&sale.market.arrow.nextAt<=Date.now()+60000)
  assert.deepEqual((await sync(b)).market,sale.market)
  await sync(b,['sell','bow1',1])
  const bought=await sync(b,['buyResale','arrow',4])
  assert.equal(bought.gold,5)
  assert.equal(bought.market.arrow.qty,16)
  assert.equal(bought.hero.bag.filter(x=>x==='arrow').length,24)
  const replay=await post(b,'/sync',{controller:b.controller,seq:b.seq,actions:[['sell','arrow',4]]})
  assert.deepEqual(fields(replay),fields(bought))
  const stale={...b}
  assert.deepEqual(fields(await join(b)),fields(bought))
  const path=pathJoin(folder,'realm.sqlite')
  const beforeBytes=statSync(path).size
  for(let i=0;i<100;i++)await sync(a,['toggleRun'])
  const reader=new DatabaseSync(path,{readOnly:true})
  const stored=JSON.parse(reader.prepare('SELECT state FROM world').get().state)
  assert.deepEqual(Object.keys(stored),['market','exchange','territories','renown'])
  assert.equal(reader.prepare('SELECT count(*) AS n FROM players').get().n,2)
  assert.equal(statSync(path).size,beforeBytes)
  reader.close()
  console.log('100 updates kept the same two records and',beforeBytes,'bytes. No NPCs or ground items stored.')
  await post(stale,'/sync',{controller:stale.controller,seq:100,actions:[['sell','arrow',4]]},409)
  const forged=await sync(b,['claimKit'],['gold',999],['buy','__proto__',1],['sell','arrow',-4],['buyResale','arrow',-1],['train','constructor'],['teleport',0,0])
  assert.deepEqual(fields(forged),fields(bought))
  await sync(a,['invite','p2'],['chat','Town square','world'])
  const joined=await sync(b,['acceptParty','p1'])
  assert.equal(joined.social.party.length,2)
  assert.equal(joined.social.chat.at(-1).text,'Town square')
  const req=await sync(a,['trade','p2'])
  const {id}=req.social.trade
  await sync(b,['acceptTrade',id],['offer',id,{items:{arrow:4},gold:0}])
  const offer=await sync(a,['offer',id,{items:{},gold:2}])
  const rev=offer.social.trade.revision
  await sync(b,['confirmTrade',id,rev])
  const result=await sync(a,['confirmTrade',id,rev])
  assert.equal(result.social.trade,null)
  assert.equal(result.gold,3)
  assert.equal(result.hero.bag.filter(id=>id==='arrow').length,4)
  const paid=await sync(b)
  assert.equal(paid.gold,7)
  assert.equal(paid.hero.bag.filter(id=>id==='arrow').length,20)
  const bound=await sync(a,['bindSpell',2,'frost'],['bindSpell',3,'spark'],['bindSpell',1,'__proto__'])
  assert.deepEqual(bound.hero.spellSlots,['spark','balm','frost'])
  assert.equal(bound.spell,'spark')
  const look={sex:1,hair:4,hairColor:2,eyes:1,beard:0,skin:3}
  const saved=fields(await sync(a,['setAppearance',look]))
  await stop()
  await start()
  const reloaded=await join(a)
  assert.deepEqual(reloaded.hero.appearance,look)
  assert.deepEqual(reloaded.hero.spellSlots,['spark','balm','frost'])
  assert.deepEqual(fields(reloaded),saved)
  assert.deepEqual(fields(await join(b)),fields(paid))
  assert(reloaded.testShop&&!reloaded.testImmortal)
  await stop()
  writeFileSync(pathJoin(folder,'test-player.txt'),'p1')
  await start()
  assert((await join(a)).testShop)
  assert((await join(b)).testShop)
  const blocked=await sync(b,['testItem','sword12',1],['testLevels',true])
  assert(blocked.testUnlock&&blocked.hero.bag.includes('sword12')&&!blocked.testImmortal)
  const supplies=await sync(a,['testItem','sword12',1],['testItem','rune',100],['testItem','__proto__',1],['testItem','food',-1])
  assert(supplies.hero.bag.includes('sword12'))
  assert.equal(supplies.hero.bag.filter(id=>id==='rune').length,reloaded.hero.bag.filter(id=>id==='rune').length+100)
  const index=supplies.hero.bag.indexOf('sword12')
  const locked=await sync(a,['use',index,'sword12'])
  assert.notEqual(locked.hero.equipped.weapon,'sword12')
  const ready=await sync(a,['testLevels',true],['use',index,'sword12'],['toggleSpecial'])
  assert(ready.testUnlock&&ready.hero.armed&&ready.hero.specialQueued)
  assert.equal(ready.hero.equipped.weapon,'sword12')
  const off=await sync(a,['testLevels',false])
  assert(!off.hero.armed&&!off.hero.specialQueued)
  assert.deepEqual(off.levels,reloaded.levels)
  assert.equal(off.gold,reloaded.gold)
  const box=await sync(a,['testItem','setBox',12])
  for(const piece of ['helm12','plate12','legs12','boots12','gloves12','cape12','staff12'])assert(box.hero.bag.includes(piece),piece)
  const invalid=await sync(a,['testItem','setBox',13])
  assert.deepEqual(invalid.hero.bag,box.hero.bag)
  const rating={asset:'Enemies/giant',name:'Giant',note:'Inspect trim',paint:'Preview',score:7}
  await post(b,'/review-ratings',rating,403)
  for(const score of [0,7.5,11])await post(a,'/review-ratings',{...rating,score},400)
  for(const score of [7,8,9]){
    const rows=await post(a,'/review-ratings',{...rating,score})
    assert.equal(rows.length,1)
    assert.equal(rows[0].score,score)
  }
  assert.equal((await sync(a,['testLevels',true])).testUnlock,true)
  await stop()
  await start()
  assert.equal((await join(a)).testUnlock,true)
  assert.equal((await sync(a,['testLevels',false])).testUnlock,false)
  await stop()
  await start()
  assert.equal((await join(a)).testUnlock,false)
  assert.equal((await post(a,'/review-ratings',{}))[0].score,9)
  assert.equal((await post(a,'/review-character',{})).equipped.weapon,'sword12')
  await stop()
  const restDB=new DatabaseSync(path)
  const innSave=JSON.parse(restDB.prepare('SELECT profile FROM players WHERE id=2').get().profile)
  Object.assign(innSave.hero,{x:INN.cx,z:INN.cz})
  innSave.innAt=Date.now()-86400000
  restDB.prepare('UPDATE players SET profile=? WHERE id=2').run(JSON.stringify(innSave))
  restDB.close()
  await start()
  const rested=(await join(b)).rested
  assert(rested>=1&&rested<1.01)
  assert.equal((await join(b)).rested,rested)
  await join(a)
  await stop()
  const funded=new DatabaseSync(path)
  funded.exec("UPDATE players SET profile=json_set(profile,'$.gold',1000) WHERE id=1")
  funded.close()
  await start()
  await join(a)
  await join(b)
  const posted=await sync(a,['renown','bounty','p2',100])
  assert.equal(posted.gold,900)
  assert(posted.renown.bountyPlayers.find(p=>p.id==='p2').online)
  const located=await sync(a,['renown','tip','p2',25])
  assert.equal(located.gold,875)
  assert.equal(located.renown.bountyPlayers.find(p=>p.id==='p2').gold,112)
  const lock=(await join(b)).huntLock
  assert(lock>Date.now()+170000)
  await stop()
  await start()
  const checking=await join(a)
  const offline=checking.renown.bountyPlayers.find(p=>p.id==='p2')
  assert(!offline.online)
  assert.equal(offline.gold,112)
  assert(checking.rivals.some(p=>p.id==='p2'))
  assert.equal((await join(b)).huntLock,lock)
  const c={}
  await join(c)
  const grant=await sync(c,['testItem','setBox',12])
  assert.deepEqual(grant.testRunes,{rune:13000,fireRune:8000,voidRune:8000})
  await stop()
  await start()
  assert.deepEqual((await join(c)).testRunes,grant.testRunes)
  console.log('Demo magic box and reserve persistence passed.')
  console.log('Bounties, location price, logout lock and restart passed.')
  console.log('Rested reserve and duplicate join checks passed.')
  console.log('Review access, ratings, replacement and restart passed.')
  console.log('Demo test shop, invalid requests, grants, gear override and cancellation passed.')
  console.log('HTTP sessions, movement, kit, shared resale, replay, forged commands and restart passed.')
}finally{
  await stop()
  rmSync(folder,{recursive:true,force:true,maxRetries:3})
}
