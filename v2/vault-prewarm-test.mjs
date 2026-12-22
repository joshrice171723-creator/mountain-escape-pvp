import assert from 'node:assert/strict'
import {prepareVault} from './vault-prewarm.js'
import {DUNGEONS} from './dungeons.js'
const gate=DUNGEONS[7].gates[0],hero={...gate},jobs=[]
globalThis.requestIdleCallback=f=>jobs.push(f)
const fog={},scene={fog},root={}
let builds=0,calls=0
function build(){builds++;return {root}}
const view={scene,renderer:{async compileAsync(r,c,s){
  assert.equal(r,root)
  assert.equal(s.fog,null)
  assert.equal(s,scene)
  calls++
}}}
const schedule=()=>prepareVault(view,hero,build)
schedule();schedule()
assert.equal(jobs.length,1)
hero.x+=100
jobs.shift()()
assert.equal(builds,0)
hero.x=gate.x
schedule();jobs.shift()();schedule()
assert.equal(scene.fog,fog)
assert.equal(calls,1)
assert.equal(jobs.length,0)
const enter=v=>{
  const before=builds
  v.vaultHall=v.preparedVault??build()
  return builds-before
}
assert.equal(enter({}),1)
assert.equal(enter(view),0)
assert.equal(view.vaultHall.root,root)
delete view.preparedVault
delete view.vaultHall
schedule()
assert.equal(enter(view),1)
jobs.shift()()
assert.equal(calls,1)
console.log('Mock hall builds at entry: cold 1, prepared 0. Pre-entry compile calls: 1. Direct entry and departure passed.')
