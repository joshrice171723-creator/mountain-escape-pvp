import {qualifyDungeon} from './dungeon-test-player.mjs'
import assert from 'node:assert/strict'
import {soloGame} from './solo-profiles.js'
import {DUNGEONS} from './dungeons.js'
import {nearestGrid} from './navigation.js'
import {validGateLanding} from './instances.js'
import {STEP} from './gameplay-clock.js'
let data=new Map()
globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
let g=soloGame()
for(let d of DUNGEONS){
 qualifyDungeon(g,d)
 if(d.index===5||d.index===8){
   assert(!g.dungeonGate(d.gates[0]),'Normal slot must meet access requirements')
   g.testUnlock=true
 }
 const old=g.rivals
 for(let p of d.gates.slice(0,2)){
 Object.assign(g.hero,nearestGrid(g.hero,p.x,p.z),{root:0});g.combatTimer=0
 const landing=nearestGrid(g.hero,p.toX,p.toZ)
 assert(validGateLanding(p,landing),p.id)
 assert(g.enterGate(p.id));g.update(STEP)
 assert.deepEqual({x:g.hero.x,z:g.hero.z},landing,p.name)
 assert(g.save(),g.saveIssue)
 if(p.kind==='entry'){
 assert.equal(g.rivals.length,d.spawns.length)
 if(d.index===7)assert.equal(g.rivals.filter(a=>a.vaultGuardian).length,1)
 const reload=soloGame(),exit=d.gates[1]
 assert.deepEqual({x:reload.hero.x,z:reload.hero.z},nearestGrid(reload.hero,exit.toX,exit.toZ),exit.id)
 for(let i=0;i<5;i++)g.update(STEP)
 }else assert.equal(g.rivals,old)
 }
 g.testUnlock=false
 console.log(d.name)
}
