import assert from 'node:assert/strict'
import {rulesVersion} from './grid-version.js'
import {Realm} from './realm.js'

const realm=new Realm()
realm.join('p1','Walker')
let now=0,tick,wait
const banner={style:{}}
globalThis.location={protocol:'http:',hash:''}
globalThis.document={querySelector:()=>banner,hidden:false}
globalThis.performance={now:()=>now,timeOrigin:0}
globalThis.setTimeout=(fn,ms)=>{tick=fn;wait=ms}
globalThis.clearTimeout=()=>{}
globalThis.fetch=async path=>{
  const sent=now
  if(now===600)now+=400
  const state=structuredClone(realm.snapshot('p1'))
  state.rulesVersion=rulesVersion
  state.worldTick=Math.floor(sent/600)
  state.simAt=state.worldTick*600
  state.rivals=[{id:'fighter',x:state.hero.x+(now>=500?1:2),z:state.hero.z,yaw:0,
    attack:now>=500?1:0,hurt:0}]
  return {ok:true,json:async()=>path==='/join'?{controller:'mock',state}:state}
}
const {connect}=await import('./online.js')
const client=await connect()
now=600
await tick()
assert.equal(wait,0)
client.update()
assert.equal(client.bufferMs,420)
assert.equal(client.rivals[0].attack,0)
assert.equal(client.rivals[0].x,client.hero.x+1)
assert.ok(client.rivals[0].gridPose.x>client.hero.x+1)
for(let i=0;i<140;i++){
  now+=50
  await tick()
  client.update()
}
assert.equal(client.bufferMs,110)
assert.equal(client.rivals[0].attack,1)
assert.equal(client.rivals[0].moving,false)
assert.equal(client.rivals[0].x,client.hero.x+1)
