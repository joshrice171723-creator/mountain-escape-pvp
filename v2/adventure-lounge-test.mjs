// A shared Lobby channel joins two separate real hosted workers and a lobby.
// Verify that explicit Lobby posts are the only traffic crossing the boundary.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {setTimeout as delay} from 'node:timers/promises'
import {adventureHost} from './adventure-host.mjs'
import {gridVersion,rulesVersion} from './grid-version.js'

const folder=mkdtempSync(join(tmpdir(),'mep-lounge-'))
const host=adventureHost({folder,entry:new URL('./server.mjs',import.meta.url),cookie:'fixture',revision:'test'})
function browser(name){
  const req={headers:{}},res={setHeader(_,v){req.headers.cookie=v.split(';')[0]}}
  let controller,seq=0
  async function call(op,data={},expected=200){
    const [code,,value]=await host.handle(req,res,op,{name,build:'test',gridVersion,rulesVersion,...data})
    assert.equal(code,expected,name+' '+op+' '+(value.error||''))
    if(op==='join'){controller=value.controller;seq=0}
    return value
  }
  const sync=(...actions)=>call('sync',{actions,controller,seq:++seq})
  async function waitFor(check){
    const end=Date.now()+12000
    while(Date.now()<end){
      await delay(350)
      const state=await sync()
      if(check(state.social))return
    }
    assert.fail(name+' timed out waiting for '+check)
  }
  return {call,sync,waitFor}
}
const a=browser('Aspen'),b=browser('Birch'),c=browser('Cedar'),d=browser('Drift')
try{
  const {selected:idA}=await a.call('start',{mode:'listed',world:'North Ridge'})
  const {selected:idB}=await b.call('start',{mode:'listed',world:'West Pass'})
  const {selected:idC}=await c.call('create')
  await d.call('enter',{id:idA})
  await c.call('lounge',{},409)
  await a.call('lounge',{},409)
  await d.call('lounge',{},409)
  await Promise.all([a.call('join'),b.call('join'),d.call('join')])
  await a.call('lounge',{characterId:idB,text:'Not mine'},409)
  await a.call('lounge',{channel:'party',text:'Misrouted'},400)
  await c.call('lounge',{characterId:idC,text:'Ready',world:'West Pass'})
  const fromA=await a.call('lounge',{name:'Cedar',world:'West Pass',text:'North team'})
  assert.equal(fromA.self,'Aspen')
  const fromB=await b.call('lounge',{text:'West team'})
  assert.equal(fromB.self,'Birch')
  const fromD=await d.call('lounge',{text:'Guest here'})
  assert.equal(fromD.self,'Drift')
  const rows=fromD.messages
  for(const row of rows)assert(Number.isSafeInteger(row.at))
  assert.deepEqual(rows.map(({at,...row})=>row),[
    {id:1,name:'Cedar',world:'Lobby',text:'Ready'},
    {id:2,name:'Aspen',world:'North Ridge',text:'North team'},
    {id:3,name:'Birch',world:'West Pass',text:'West team'},
    {id:4,name:'Drift',world:'North Ridge',text:'Guest here'}
  ])
  for(const p of [a,b])assert.deepEqual((await p.call('lounge')).messages,rows)
  assert.deepEqual((await c.call('lounge',{characterId:idC})).messages,rows)
  console.log('PASS two independent hosted worlds, guest, lobby, server identity and world tags')

  const guest=(await d.sync()).social.selfId
  await a.sync(['invite',guest],['chat','World only','world'])
  await d.waitFor(s=>s.invite&&s.chat.some(m=>m.text==='World only'&&m.channel==='world'))
  await d.sync(['acceptParty','p'+idA],['chat','Party only','party'])
  await a.waitFor(s=>s.chat.some(m=>m.text==='Party only'&&m.channel==='party'))
  assert.deepEqual((await b.sync()).social.chat,[])
  for(const p of [a,b,d])assert.deepEqual((await p.call('lounge')).messages,rows)
  assert.deepEqual((await c.call('lounge',{characterId:idC})).messages,rows)
  await d.call('leave')
  await d.call('lounge',{},409)
  assert(!(await a.call('lounge')).online.includes('Drift'))
  console.log('PASS world and party delivered locally only, no Lobby relay, guest exit')
}finally{
  await host.stop()
  rmSync(folder,{force:true,recursive:true})
}
