// Exercise the real worker, lobby and SQLite stores in an isolated folder.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {DatabaseSync} from 'node:sqlite'
import {Game} from './game.js'
import {adventureHost} from './adventure-host.mjs'
import {gridVersion,rulesVersion} from './grid-version.js'

const folder=mkdtempSync(join(tmpdir(),'mep-adventure-lifecycle-'))
const revision='isolated'
const host=adventureHost({folder,entry:new URL('./server.mjs',import.meta.url),cookie:'fixture',revision})
const db=new DatabaseSync(join(folder,'adventure','travelers.sqlite'))
const mp=new DatabaseSync(join(folder,'adventure','hosted.sqlite'))
const state=id=>JSON.parse(mp.prepare('SELECT profile FROM travelers WHERE id=?').get(id).profile)
function client(name){
  const req={headers:{}},res={setHeader(_,v){req.headers.cookie=v.split(';')[0]}}
  async function call(op,data={},expected=200){
    const [code,,value]=await host.handle(req,res,op,{name,gridVersion,rulesVersion,build:revision,...data})
    assert.equal(code,expected,name+' '+op+' '+(value?.error||''))
    return value
  }
  return call
}
const a=client('Tarn'),b=client('Folly'),c=client('Frost')
try{
  await a('start',{mode:'solo',world:'Old Quarry'})
  await a('join',{build:'mismatch'},426)
  await a('join',{rulesVersion:'old'},426)
  const old=await a('join')
  if(process.env.RIFTMARCH_SOLO_TESTER==='p1')assert.equal(old.state.testImmortal,true,'Solo owner controls')
  await a('start',{mode:'solo'},409)
  assert.deepEqual((await b('status')).worlds,[])
  await b('enter',{id:1},404)
  await b('enter',{code:'INVALID'},404)
  await a('change',{mode:'invite'},403)
  await a('change',{mode:'listed'},403)
  await a('leave')
  await a('start',{world:'Open World',mode:'invite'},400)
  await a('start',{world:'Open World',mode:'listed'})
  await a('join')
  assert.equal((await b('status')).worlds[0].count,1)
  const access=await b('enter',{id:1})
  assert.equal(access.current.owner,false)
  await b('change',{mode:'invite'},403)
  await a('change',{mode:'solo'},403)
  const seats=['Robin','Agate','Fennel'].map(name=>client(name))
  for(const guest of seats)await guest('enter',{id:1})
  assert.equal((await a('status')).current.count,5)
  await c('enter',{id:1},409)
  for(const guest of seats)await guest('leave')
  assert.equal((await c('status')).player,null)
  const guest1=b('join')
  await b('leave',{},409)
  await b('join',{},409)
  const guest=await guest1
  assert.equal(guest.state.population,2)
  assert.equal(guest.state.testImmortal,undefined)
  await a('change',{mode:'invite'},403)
  assert.equal((await b('status')).current.code,undefined)
  console.log('PASS build, fixed access, capacity, in-flight reservation')
  const fresh=await a('join')
  assert.equal(fresh.state.testImmortal,undefined)
  await a('sync',{controller:old.controller,seq:1,actions:[]},409)
  const send=(seq,actions=[],recoverNext=false,expect=200)=>a('sync',{seq,actions,recoverNext,controller:fresh.controller},expect)
  const run0=fresh.state.running
  const toggle=[['toggleRun']]
  await send(1,toggle)
  await send(2,[['testItem','gold',80],['testLevels',true],['ownerMobility',true]])
  const recovered=await send(1,toggle,true)
  assert.equal(recovered.acceptedSeq,2)
  await send(1,[],false,400)
  await send(4,[],false,400)
  await delay(1350)
  const settled=await send(3)
  assert.equal(settled.gold,fresh.state.gold)
  assert.equal(!!settled.testUnlock||!!settled.privateMap||!!settled.testShop||!!settled.ownerMobility,false)
  assert.equal(typeof run0,'boolean')
  assert.equal(settled.running,!run0)
  await send(1,[],true,400)
  console.log('PASS old controller, duplicate requests, recovery, sequence gap, developer commands')
  await send(4,[['friendByName',' fOLLy ',77]])
  await delay(450)
  const online=await send(5)
  assert(online.friendRows.some(row=>row.name==='Folly'&&row.online))
  await b('leave')
  await delay(450)
  assert((await send(6)).friendRows.some(row=>row.name==='Folly'&&!row.online))
  console.log('PASS named friend and sign-out')
  await b('sync',{controller:guest.controller,actions:[],seq:1},410)
  // Set up a purchased glyph on a copy of this traveler's private save.
  const game=new Game({server:true})
  game.bag.push('glyph9')
  assert(game.assignGlyph('glyph9'))
  game.hero.boltCount=3
  const seeded=game.character()
  seeded.hostedBounty=91
  Object.assign(seeded.hero,{x:-6.5,z:-.5})
  mp.prepare('UPDATE travelers SET profile=?,lastWorld=1 WHERE id=2').run(JSON.stringify(seeded))
  await b('enter',{id:1})
  const same=(await b('join')).state
  assert.equal(same.hero.x,-6.5)
  assert(same.renown.bountyPlayers.some(p=>p.self&&p.gold===91))
  await b('leave')
  await b('start',{world:'Solo Ridge',mode:'solo'})
  const alone=(await b('join')).state
  assert(!alone.renown.bountyPlayers.some(p=>p.self&&p.gold===91))
  assert(!alone.hero.glyphs?.includes('glyph9'))
  assert.notEqual(alone.hero.boltCount,3)
  await b('leave')
  await b('start',{world:'My Ridge',mode:'listed'})
  const other=(await b('join')).state
  assert.deepEqual([other.hero.x,other.hero.z],[.5,2.5])
  assert.deepEqual(other.hero.glyphs,['glyph9'])
  assert.equal(other.hero.boltCount,3)
  assert.equal(other.hero.bag.includes('glyph9'),false)
  await a('leave')
  await b('leave')
  const traveler=state(2)
  assert.equal(traveler.hostedBounty,91)
  assert.deepEqual(traveler.hero.glyphs,['glyph9'])
  assert.equal(traveler.hero.boltCount,3)
  assert.equal((await b('status')).hostedHome,'My Ridge')
  assert.equal((await b('status')).player.home,'Solo Ridge')
  console.log('PASS world transfer, home, position reset and exactly one equipped glyph')
}finally{
  await host.stop()
  mp.close()
  db.close()
  rmSync(folder,{recursive:true,force:true})
}
