import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const source=readFileSync(new URL('./game.js',import.meta.url),'utf8')
const body=source.slice(source.indexOf('    const pursuit=',source.indexOf('  step(a,p,speed')),source.indexOf('    const dx=dest.x',source.indexOf('  step(a,p,speed')))
const tick=source.split('  tick(dt,world=true){')[1].split('tickMana')[0]
const advance=Function('dt','world',tick)
let calls
const plan=Function('actorPath','sameHeight','dist','return function(a,p,manual=false,hero=false){'+body+'return dest}')( (a,p)=>{calls++;return [{x:4,z:1},{...p}]},(a,p)=>a.towerY===p.towerY,(a,p)=>Math.hypot(a.x-p.x,a.z-p.z))
for(const world of [true,false]){
  const game={},pack=Array.from({length:24},()=>({species:'wolf',foe:'hero',x:0,z:0}))
  const work=[]
  for(let i=0;i<80;i++){
    calls=0
    if(!world)game.routeTime=i*.05
    advance.call(game,.05,world)
    for(const a of pack)assert.equal(plan.call(game,a,{id:'hero',x:8,z:i*.21}).x,4)
    work.push(calls)
  }
  console.log(world?'solo':'realm',{calls:work.reduce((a,b)=>a+b),peakAfterStart:Math.max(...work.slice(1))})
  assert.ok(Math.max(...work.slice(1))<=6)
  assert.ok(work.reduce((a,b)=>a+b)<=340)
  const a=pack[0],p={id:'hero',x:8,z:79*.21,upper:true}
  calls=0
  plan.call(game,a,p)
  assert.equal(calls,1)
  a.foe=p.id='other'
  plan.call(game,a,p)
  assert.equal(calls,2)
  p.z+=2
  plan.call(game,a,p)
  assert.equal(calls,3)
  plan.call(game,a,p,true)
  assert.equal(a.route,null)
}

