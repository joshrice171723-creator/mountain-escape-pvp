// Three private clients. The advertised world runs in another Node process.
// All connections and test keys are temporary and never leave loopback.
import assert from 'node:assert/strict'
import {fork} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import {connectDirectory,directoryServer} from './adventure-directory.mjs'

const world={mode:'listed',id:8,name:'Ice Pass',host:'Arden',count:1,capacity:2}
async function until(check){
  const end=Date.now()+7000
  while(Date.now()<end){
    if(check())return
    await delay(30)
  }
  assert.fail('Timed out: '+check)
}
if(process.argv[2]==='host'){
  const [config]=await once(process,'message')
  const host=connectDirectory({...config,receive:async(worldId,peer,pid,op,data)=>{
    if(data.hang){
      process.send('pending')
      await new Promise(()=>{})
    }
    if(data.wait)await delay(data.wait)
    if(data.throw)throw Error('not for clients')
    return [200,{'Set-Cookie':'private'},{peer,pid,worldId,op,data,credential:'private'}]
  }})
  host.update([{...world,cookie:'private'}, {...world,id:2,mode:'solo'}])
  process.on('message',msg=>{
    if(msg==='hide')host.update([])
    if(msg==='show')host.update([world])
  })
  process.on('disconnect',()=>host.close())
}else{
  const folder=mkdtempSync(join(tmpdir(),'adventure-directory-'))
  const key=randomBytes(32).toString('hex'),revision='private-test'
  const server=directoryServer({key})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const url='ws://127.0.0.1:'+server.address().port
  const clients=[]
  function client(extra={}){
    const c=connectDirectory({key,url,revision,...extra})
    clients.push(c)
    return c
  }
  const host=fork(new URL(import.meta.url),['host'])
  const exited=once(host,'exit')
  host.send({url,key,revision,identityFile:join(folder,'host.pem')})
  try{
    assert.throws(()=>client({url:'ws://example.invalid'}))
    assert.throws(()=>client({url:'ws://user:pass@127.0.0.1'}))
    const identityFile=join(folder,'guest.pem')
    const guest=client({identityFile}),other=client()
    const outdated=client({revision:'old'}),denied=client({key:randomBytes(32).toString('hex')})
    await until(()=>guest.list().length===1&&other.list().length===1&&outdated.ready)
    const remote=guest.list()[0].id
    assert.match(remote,/^remote:[\w-]{43}:8$/)
    assert.deepEqual(guest.list(),[{...world,id:remote,owner:false}])
    assert.deepEqual(outdated.list(),[])
    assert.equal(denied.ready,false)
    assert.equal((await denied.forward(remote,9,'enter',{}))[0],503)
    assert.equal((await outdated.forward(remote,9,'enter',{}))[0],410)
    assert.equal((await guest.forward(remote.slice(0,-1)+'2',9,'enter',{}))[0],410)
    const a={owner:1,name:'Jade'},b={owner:1,name:'Hazel'}
    assert.equal((await guest.lounge({...a,text:' Scout? '}))[0],200)
    assert.equal((await guest.lounge({...a,text:'again'}))[0],429)
    assert.equal((await other.lounge({...b,text:'bad\ntext'}))[0],400)
    const [status,,room]=await other.lounge({...b,text:'Yes'})
    assert.equal(status,200)
    assert.equal(room.self,'Hazel')
    assert.deepEqual(room.online,['Jade','Hazel'])
    assert.deepEqual(room.messages.map(m=>[m.name,m.text,m.world]),[['Jade','Scout?','Lobby'],['Hazel','Yes','Lobby']])
    assert.deepEqual((await guest.lounge(a))[2].messages,room.messages)
    assert.deepEqual((await outdated.lounge(a))[2].messages,[])
    console.log('PASS private directory, compatible worlds only, pre-join chat, auth and revision isolation')

    const forward=(op,data={})=>guest.forward(remote,9,op,data)
    assert.equal((await forward('stop'))[0],400)
    assert.equal((await forward('sync',{actions:['x'.repeat(40000)]}))[0],400)
    const [code,headers,first]=await forward('enter',{name:'Jade',cookie:'private',headers:{Authorization:'private'}})
    assert.equal(code,200)
    assert.deepEqual(headers,{})
    const {peer}=first
    assert.match(peer,/^[\w-]{43}$/)
    assert.deepEqual(first,{worldId:8,pid:9,peer,op:'enter',data:{name:'Jade'}})
    const [, ,second]=await other.forward(remote,9,'enter',{peer})
    assert.notEqual(second.peer,peer)
    const replies=await Promise.all([forward('join',{wait:60}),forward('sync',{seq:2}),forward('leave')])
    assert.deepEqual(replies.map(r=>r[2].op),['join','sync','leave'])
    assert(replies.every(r=>r[2].peer===peer))
    assert.equal((await forward('sync',{throw:true}))[0],503)
    guest.close()
    await until(()=>!guest.ready)
    const restored=client({identityFile})
    await until(()=>restored.list().length===1)
    assert.equal((await restored.forward(remote,9,'enter',{}))[2].peer,peer)
    console.log('PASS separate process, four routed operations, request pairing, credentials stripped, stable identity')

    host.send('hide')
    await until(()=>restored.list().length===0)
    assert.equal((await restored.forward(remote,9,'join',{}))[0],410)
    host.send('show')
    await until(()=>restored.list().length===1)
    const started=once(host,'message')
    const interrupted=restored.forward(remote,9,'sync',{hang:true})
    await started
    host.disconnect()
    assert.equal((await interrupted)[0],503)
    await until(()=>!other.list().length&&!restored.list().length)
    console.log('PASS withdrawals, disconnect, removal and in-flight failure')
  }finally{
    for(const c of clients)c.close()
    if(host.connected)host.disconnect()
    server.close()
    await exited
    rmSync(folder,{recursive:true,force:true})
  }
}
