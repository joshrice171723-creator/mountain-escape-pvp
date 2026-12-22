// Ordinary Solo profile with a location fixture. Verify commands through the
// client bindings, not by installing test shims in place of those bindings.
import assert from 'node:assert/strict'
import {soloGame} from './solo-profiles.js'
import {ITEMS} from './game.js'
import {soloInputs,STEP} from './gameplay-clock.js'
import {woodlandBusy} from './woodland.js'
const saves=new Map()
globalThis.localStorage={getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v),removeItem:k=>saves.delete(k)}
let clock=Date.now(),seed=942
const previous=Date.now,random=Math.random
try{
 Date.now=()=>clock
 Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const g=soloGame()
 soloInputs(g,ITEMS)
 assert.equal(typeof g.woodcraft,'function')
 assert.equal(g.woodland.wood,1)
 assert(!g.hero.immortal)
 assert(!g.woodcraft('cut','P1W2'))
 assert(g.woodcraft('axe'))
 clock+=600
 g.update(STEP)
 assert.equal(g.equipped.weapon,'hatchet1')
 assert(g.woodland.axe)
 assert(!g.woodcraft('cut','P1W2'),'Out of range')
 // Isolate harvesting and crafting from patrols. No XP or inventory injections.
 for(const key of ['P1W2','P1W1','RW01','N361']){
   const tree=g.woodland.trees.find(t=>t.id===key)
   if(!tree||g.woodland.logs>=2)continue
   for(const dx of [-2,2,0]){
     Object.assign(g.hero,{x:Math.floor(tree.x+dx)+.5,z:Math.floor(tree.z+(dx?0:2))+.5,moving:false})
     if(g.woodcraft('cut',tree.id))break
   }
   for(let j=0;j<64&&woodlandBusy(g);j++){clock+=600;g.tickSoloProfessions(STEP)}
 }
 assert(g.woodland.logs>=2,g.woodland.status)
 const n=g.woodland.logs
 assert(g.woodcraft('fletch','arrow','logs'))
 assert.equal(g.bag.filter(id=>id==='arrow').length,12)
 assert.equal(g.woodland.logs,n-1)
 assert(!g.woodcraft('light','logs'),'Keep the crafting cooldown')
 clock+=1200
 assert(g.woodcraft('light','logs'),g.woodland.status)
 assert(g.woodland.nearFire&&g.woodland.fires.length===1)
 assert(g.woodXP>0&&g.fletchXP>0&&g.fireXP>0)
 assert.equal(g.woodland.logs,n-2)
 assert(g.save(),g.saveIssue)
 const other=soloGame()
 assert.equal(other.saveIssue,'')
 for(const k of ['woodXP','fletchXP','fireXP'])assert.equal(other[k],g[k],k)
 assert.equal(other.bag.filter(id=>id==='arrow').length,12)
 assert(!other.woodland.active)
 other.online=true
 assert.equal(other.woodcraft('axe'),false)
 console.log('Solo passed: axe, range, chop, 12 arrows, cooldown, campfire, XP and reload.')
}finally{Date.now=previous;Math.random=random}
