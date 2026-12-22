import assert from 'node:assert/strict'
import {Realm} from './realm.js'

// A 75 ms server cadence with irregular render frames and a deliberate stall.
const realm=new Realm()
const player=realm.join('p1','Walker')
const banner={style:{},textContent:''}
globalThis.location={protocol:'http:',hash:''}
globalThis.document={querySelector:()=>banner,hidden:false}
let now=0,scheduled,skew=0
const requests=[]
const realTimeout=globalThis.setTimeout
const realClear=globalThis.clearTimeout
const clock=globalThis.performance
globalThis.performance={now:()=>now,timeOrigin:0}
globalThis.setTimeout=fn=>{scheduled=fn;return 1}
globalThis.clearTimeout=()=>{}
globalThis.fetch=async (path,options)=>{
  if(path==='/sync')requests.push(JSON.parse(options.body))
  const state=structuredClone(realm.snapshot('p1'))
  state.simAt=Math.floor(now/50)*50+skew
  return {ok:true,json:async()=>path==='/join'?{controller:'mock',state}:state}
}
try{
  const {connect}=await import('./online.js')
  const client=await connect()
  let previous=0
  for(let t=15;t<=1500;t+=15){
    now=t
    if(t%75===0||t%75===15){
      player.hero.x=Math.floor(t/50)*50*.0036
      await scheduled()
    }
    if(t>=330&&t<690)continue
    client.update()
    const x=client.hero.x
    assert(x>=previous,'Movement reversed')
    assert(Math.abs(x-Math.max(0,t-110)*.0036)<.001,'Render rate changed player speed')
    previous=x
  }
  {
    skew=-275
    const runner=await connect()
    let stops=0,jumps=0,lastX=player.hero.x,next=now+120
    const origin=now,x0=lastX
    for(let i=1;i<=600;i++){
      now=origin+i*16
      if(now>=next){
        player.hero.x=x0+(Math.floor(now/50)*50-origin)*.0065
        await scheduled()
        next+= [112,128,160,112,144,192,112][Math.floor(i/8)%7]
      }
      runner.update()
      if(i>75){
        if(runner.hero.x===lastX)stops++
        if(runner.hero.x-lastX>.13)jumps++
      }
      lastX=runner.hero.x
    }
    assert.equal(stops,0);assert.equal(jumps,0);console.log({stops,jumps})
    skew=0
  }
}finally{
 globalThis.setTimeout=realTimeout;globalThis.clearTimeout=realClear;globalThis.performance=clock
}
