// Two authenticated installs, each with a different listed world numbered 1.
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import {advertiseBounties} from './adventure-host.mjs'
import {connectDirectory,directoryServer} from './adventure-directory.mjs'
import {Renown} from './renown.js'

const key=randomBytes(32).toString('hex'),server=directoryServer({key})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const options={url:'ws://127.0.0.1:'+server.address().port,key,revision:'private-test'}
const a=connectDirectory(options),b=connectDirectory(options)
const first={id:1,mode:'listed',name:'Ice Pass',host:'Aspen',count:2,capacity:5}
const second={...first,name:'South Watch',host:'Birch',count:1}
const solo={...first,id:2,name:'Hidden',mode:'solo'}
async function until(check){
  const deadline=performance.now()+3500
  while(!check()){
    if(performance.now()>=deadline)assert.fail('Timeout: '+check)
    await delay(20)
  }
}
const real=Date.now,start=Math.floor(real()/30000)*30000
let now=start
const player=(id,name,x)=>({hero:{id,name,x,z:2,hp:10},gold:100,xp:0,levels:{}})
const funder=player('p1','Aspen',1),target=player('p2','Laurel',6.4)
const r=new Renown()
r.hostedWorld=first.name
for(const g of [funder,target]){r.players.set(g.hero.id,g);r.profile(g)}
function share(){
  const packet={renown:r.snapshot(funder)}
  advertiseBounties([first],first,packet,now,a)
  assert.deepEqual(packet.renown.otherBounties,[])
  return packet.renown.bountyPlayers.find(p=>p.id==='p2')
}
function read(name='Birch'){
  const packet={renown:{bountyPlayers:[{name,online:true,gold:0}]}}
  advertiseBounties([second],second,packet,now,b)
  return packet.renown.otherBounties
}
try{
  Date.now=()=>now
  a.update([solo,first])
  b.update([second])
  await until(()=>a.list().length===1&&b.list().length===1)
  assert(r.command(funder,['renown','bounty','p2',20]))
  share()
  await until(()=>read().length===1)
  assert.deepEqual(read(),[{name:'Laurel',gold:20,online:true}])
  assert.deepEqual(read('laurel'),[])
  assert.deepEqual(a.bounties(),[])
  assert(!JSON.stringify(b.list()).includes('Laurel'))
  console.log('PASS bounty only, no host/world, position, fee, ID, own duplicate or listing metadata')

  now+=100
  assert(r.command(funder,['renown','tip','p2',5]))
  const privateRow=share(),expiry=now+180000
  assert(privateRow.tip)
  await until(()=>read()[0]?.ping)
  const expected={name:'Laurel',gold:22,online:true,world:'Ice Pass',host:'Aspen',
    ping:{x:6,z:2,at:now,until:expiry,region:'town'}}
  assert.deepEqual(read(),[expected])
  target.hero.x=17.4
  now=start+29999
  assert.equal(share().tip.x,17)
  assert.deepEqual(read(),[expected])
  now=start+30000
  share()
  await until(()=>read()[0]?.ping?.x===17)
  assert.equal(read()[0].ping.at,now)
  assert.equal(funder.gold,75)
  console.log('PASS real paid tracker, rounded public location, private live tip stayed local, 30-second refresh')

  for(let i=2;i<=6;i++){
    now=start+i*30000
    share()
    await until(()=>read()[0]?.ping?.at===now)
  }
  now=expiry
  assert.deepEqual(read(),[{name:'Laurel',gold:22,online:true}])
  now+=60000
  assert.deepEqual(read(),[])
  share()
  await until(()=>read().length===1)
  r.kill(target.hero,funder.hero,null,r.players)
  now++
  share()
  await until(()=>!read().length)
  console.log('PASS expiry removes sighting, stale rows drop, claimed bounty clears')

  const hidden={name:'Hunter',online:true,gold:10,id:'private',world:'Fake',host:'Fake',tip:{x:1,z:2}}
  a.advertise(solo.id,{at:now,rows:[{...hidden,name:'Solo'}]})
  a.advertise(first.id,{at:now,rows:[{...hidden,ping:{...expected.ping,at:now,until:now+9999999}}]})
  await until(()=>read().length)
  assert.deepEqual(read(),[{name:'Hunter',online:true,gold:10}])
  a.advertise(first.id,{at:now-100,rows:[{...hidden,gold:100}]})
  await a.lounge({name:'Aspen',owner:1})
  assert.equal(read()[0].gold,10)
  a.update([solo])
  await until(()=>!b.list().length&&!read().length)
  a.update([first])
  await until(()=>b.list().length)
  assert.deepEqual(read(),[])
  a.advertise(first.id,{at:++now,rows:[hidden]})
  await until(()=>read().length)
  a.close()
  await until(()=>!read().length&&!b.list().length)
  console.log('PASS malformed and late payloads, Solo exclusion, withdrawal, relist and disconnect')
}finally{
  Date.now=real
  a.close();b.close();server.close()
}
