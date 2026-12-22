import {bindIceAccess} from './ice-access.js'
import assert from 'node:assert/strict'
import {Game} from './game.js'
import {GLIDER,FLIGHTS} from './glider.js'
import {STEP} from './gameplay-clock.js'
import {elevation} from './passes.js'
import {walkable} from './navigation.js'

const g=new Game({server:true}),h=g.hero
bindIceAccess(g,true)
const position=()=>[h.x,h.z]
const launch=()=>Object.assign(h,{x:GLIDER.x,z:GLIDER.z})
function denied(id){
  const origin=position()
  assert.equal(g.glide(id),false)
  assert.deepEqual(position(),origin)
}
assert(walkable(GLIDER.x,GLIDER.z))
denied('briar')
launch()
denied('__proto__')
denied({x:1,z:1})
h.root=.1
denied('court')
h.root=0
const hp=h.hp
h.hp=0
denied('frost')
h.hp=hp
g.inDuel=()=>true
denied('frost')
delete g.inDuel
assert.equal(new Set(FLIGHTS.map(f=>[f.x,f.z].join())).size,3)
const landing=FLIGHTS.find(f=>f.id==='frost')
assert(landing.z> -896&&Math.hypot(landing.x+13,landing.z+865)>=30)
for(const route of FLIGHTS){
  launch()
  assert(walkable(route.x,route.z))
  for(let i=0;i<16;i++){
    const angle=i*Math.PI/8
    assert(walkable(route.x+2*Math.cos(angle),route.z+2*Math.sin(angle)),route.id)
  }
  g.combatTimer=5
  assert(g.glide(route.id))
  assert.equal(g.combatTimer,5)
  assert.deepEqual(position(),[GLIDER.x,GLIDER.z])
  denied(route.id)
  const ticks=g.shortcut.ticks
  let elapsed=0
  while(g.shortcut){
    assert(++elapsed<=ticks)
    const [x,z]=position()
    g.tickShortcut(STEP)
    assert(Math.hypot(h.x-x,h.z-z)<=22*STEP+1e-6)
    if(g.shortcut)assert(h.shortcutY>=elevation(h.x,h.z)-.01,route.id+' terrain at '+elapsed)
  }
  assert.equal(elapsed,ticks)
  assert.equal(h.glider,undefined)
  assert.deepEqual(position(),[route.x,route.z])
  assert.equal(g.area,'wild')
  denied(route.id)
}
console.log('Glider routes and launch restrictions passed')



