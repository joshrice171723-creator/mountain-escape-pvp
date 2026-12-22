import {privateRoom} from './desktop/local-room.mjs'
import {connectDirectory} from './adventure-directory.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const root=mkdtempSync(join(tmpdir(),'mep-loop-'))
const clients=[]
function open(){
  let client
  const local=privateRoom(root,()=>client?.ready)
  client=connectDirectory({...local.network,revision:'loop',receive:()=>[404,{},{}]})
  clients.push({local,client})
  return client
}
async function until(state){
  for(let i=0;i<120;i++){
    if(state())return
    await wait(110)
  }
  assert.fail('Local room unavailable.')
}
try{
  const first=open(),second=open()
  await until(()=>first.ready&&second.ready)
  second.update([{mode:'listed',id:3,host:'Raven',name:'Valley',count:1,capacity:5}])
  await until(()=>first.list().length===1)
  assert.equal(first.list()[0].name,'Valley')
  first.close()
  clients.shift().local.close()
  await until(()=>!second.ready)
  await until(()=>second.ready)
  const third=open()
  await until(()=>third.list().length===1)
  assert.equal(third.list()[0].name,'Valley')
  console.log('PASS local lobby, separate players, retained world after first client exited')
}finally{
  for(const {client,local} of clients){client.close();local.close()}
  rmSync(root,{recursive:true,force:true})
}
