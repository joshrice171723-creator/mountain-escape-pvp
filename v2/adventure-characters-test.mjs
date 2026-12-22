// Use the original single-character schema and cookie, never the player's vault.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {adventureHost} from './adventure-host.mjs'
import {Game} from './game.js'
import {gridVersion,rulesVersion} from './grid-version.js'

const folder=mkdtempSync(join(tmpdir(),'mep-characters-'))
mkdirSync(join(folder,'adventure'))
const db=new DatabaseSync(join(folder,'adventure','travelers.sqlite'))
const open=()=>adventureHost({folder,entry:new URL('./server.mjs',import.meta.url),cookie:'fixture',revision:'test'})
let host
function browser(cookie){
  const req={headers:{cookie}},res={setHeader(_,v){req.headers.cookie=v.split(';')[0]}}
  return async(op,data={},expected=200)=>{
    const [code,,body]=await host.handle(req,res,op,{build:'test',gridVersion,rulesVersion,...data})
    assert.equal(code,expected,op+' '+(body.error||''))
    return body
  }
}
function save(gold,hair,xp){
  const g=new Game({server:true})
  g.gold=gold
  g.hero.equipped=hair===1?{ring:'watchRing'}:{necklace:'valePendant'}
  for(const k of Object.keys(g.skillXP))g.gainSkill(k,xp)
  assert(g.setAppearance({sex:1,hair,hairColor:2,eyes:1,beard:0,skin:3}))
  return [JSON.stringify(g.character()),g.hero.level,g.gold]
}
const clock=Date.now
try{
  db.exec('CREATE TABLE travelers(id INTEGER PRIMARY KEY,credential TEXT UNIQUE NOT NULL,name TEXT UNIQUE NOT NULL COLLATE NOCASE,home TEXT NOT NULL,profile TEXT,lastWorld INTEGER,updated INTEGER,level INTEGER,gold INTEGER)')
  const first=save(82,1,120000),second=save(37,4,12000)
  assert.notEqual(first[1],second[1])
  db.prepare('INSERT INTO travelers(credential,name,home,profile,level,gold) VALUES (?,?,?,?,?,?)')
    .run(createHash('sha256').update('old').digest('hex'),'Briar','Old Pass',...first)
  host=open()
  const a=browser('fixture=old'),b=browser(),c=browser()
  assert.deepEqual((await b('status')).characters,[])
  await b('select',{id:1},401)
  const original=await a('status')
  assert.equal(original.selected,1)
  assert.equal(original.player.home,'Old Pass')
  const other=(await b('create',{name:'Sycamore'})).selected
  const alt=(await a('create',{name:'Sorrel'})).selected
  assert.deepEqual((await b('status')).characters.map(c=>c.id),[other])
  await a('create',{name:'sYcamore'},409)
  await a('select',{id:other},404)
  await b('select',{id:alt},404)
  await a('start',{characterId:1,mode:'solo'},409)
  await a('enter',{characterId:1,id:other},409)
  const before=await a('status')
  assert.deepEqual(before.characters.map(c=>c.id),[1,alt])
  assert.equal(before.selected,alt)
  assert.equal(before.characters[1].solo.gold,0)
  assert.equal(before.characters[1].solo.appearance,null)
  assert.equal(before.characters[1].hosted,null)
  assert.deepEqual(Object.keys(before.characters[0].solo).sort(),['appearance','equipped','gold','home','level','savedAt'])
  db.prepare('UPDATE travelers SET profile=?,level=?,gold=? WHERE id=?').run(...second,alt)
  console.log('PASS legacy cookie, isolated rosters, duplicate rollback, stale reservations')

  const chat=(text,expected)=>a('lounge',{characterId:alt,name:'Sycamore',text},expected)
  let now=clock()
  Date.now=()=>now
  await c('lounge',{characterId:alt},409)
  await a('lounge',{characterId:1},409)
  for(const text of [' ',false,'X'.repeat(161),'Hi\nthere','bad\u202Etext'])await chat(text,400)
  await chat('  Ready  ')
  await chat('again',429)
  const poll=await b('lounge',{characterId:other})
  assert.equal(poll.self,'Sycamore')
  assert.deepEqual(poll.messages,[{id:1,name:'Sorrel',text:'Ready',at:now,world:'Lobby'}])
  assert.deepEqual(poll.online,['Sorrel','Sycamore'])
  await a('select',{id:1})
  await a('lounge',{characterId:1,text:'again'},429)
  assert.deepEqual((await b('lounge',{characterId:other})).online,['Sycamore'])
  await a('select',{id:alt})
  for(let i=0;i<40;i++){now+=1000;await chat(String(i))}
  const recent=await chat()
  assert.deepEqual(recent.online,['Sorrel'])
  assert.equal(recent.messages.length,40)
  assert.equal(recent.messages[0].text,'0')
  now+=600000
  assert.deepEqual((await chat()).messages,[])
  await chat('Check restart')
  Date.now=clock
  await host.stop()
  host=open()
  assert.deepEqual((await chat()).messages,[])
  console.log('PASS lounge identity, throttling across switches, message cap, expiry, restart')

  for(const [id,[profile,level,gold]] of [[alt,second],[1,first]]){
    const hero=JSON.parse(profile).hero
    assert.equal((await a('status')).selected,id)
    await a('start',{mode:'solo',characterId:id})
    await a('select',{id:1},409)
    await a('create',{name:'Fennel'},409)
    await a('lounge',{characterId:id},409)
    assert.deepEqual((await b('lounge',{characterId:other})).online,['Sycamore'])
    const {state}=await a('join')
    await a('lounge',{},409)
    await a('lounge',{characterId:id,text:'solo'},409)
    assert.equal(state.gold,gold)
    assert.deepEqual(state.hero.appearance,hero.appearance)
    assert.equal(state.hero.level,level)
    await a('leave')
    await host.stop()
    host=open()
    const saved=(await a('status')).characters.find(c=>c.id===id).solo
    assert.deepEqual([saved.level,saved.gold,saved.appearance,saved.equipped],[level,gold,hero.appearance,hero.equipped])
    assert(saved.savedAt>0)
    if(id===alt)await a('select',{id:1})
  }
  await a('start',{mode:'listed'})
  const fresh=(await a('join')).state
  assert.notEqual(fresh.gold,first[2])
  assert(!fresh.hero.appearance)
  const restored=await a('leave')
  assert.equal(restored.characters[0].solo.gold,first[2])
  assert.equal(restored.characters[0].hosted.gold,fresh.gold)
  assert.equal(restored.characters[1].hosted,null)
  console.log('PASS independent levels, gold, appearance, equipment after leave + restart, fresh hosted save')
}finally{
  Date.now=clock
  await host?.stop()
  db.close()
  rmSync(folder,{force:true,recursive:true})
}
