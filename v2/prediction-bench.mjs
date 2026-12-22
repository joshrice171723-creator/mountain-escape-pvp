import assert from 'node:assert/strict'
import {Game} from './game.js'
import {localPrediction} from './prediction.js'
import {clearLine} from './navigation.js'

// Deterministic 10 ms render clock, 50 ms snapshots and 50 ms each way.
const game=new Game({server:true,shared:true})
const h=game.hero
const initial={...h}
const pred=localPrediction(game)
const samples=[]
let baseline,local
const dist=p=>Math.hypot(p.x-initial.x,p.z-initial.z)
for(let t=0;t<=1000;t+=10){
  if(t>=50&&t<450)game.step(h,{x:h.x+1,z:h.z},0,.01,true)
  if(t%50===0)samples.push({...h})
  const snapshot=i=>samples[Math.max(0,i)]
  const cursor=(t-110)/50,i=Math.floor(cursor)
  const old=snapshot(i),next=snapshot(i+1)
  const buffered={...old,x:old.x+(next.x-old.x)*(cursor-i),z:old.z+(next.z-old.z)*(cursor-i)}
  if(dist(buffered)>.001)baseline??=t
  game.hero={...snapshot(Math.floor((t-50)/50))}
  if(t%50===0)pred.sample(t)
  if(!t)pred.input(1,0,t)
  if(t===400)pred.input(0,0,t)
  Object.assign(game.hero,buffered)
  pred.render(t)
  if(dist(game.hero)>.001)local??=t
  assert.ok(clearLine(initial.x,initial.z,game.hero.x,game.hero.z))
  if(t===1000)assert.ok(Math.hypot(game.hero.x-h.x,game.hero.z-h.z)<.025)
  game.hero=h
}
assert.ok(local<baseline)
console.log({baselineFirstMotionMs:baseline,predictedFirstMotionMs:local})
