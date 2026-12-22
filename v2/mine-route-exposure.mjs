import assert from 'node:assert/strict'
import {Game} from './game.js'
import {mineAggressive,advanceMine} from './mine-life.js'
import {stands} from './mine-stands.mjs'
import {mineBanks,MINE_GATES,mineComponent} from './mines.js'
import {nearestGrid,pathTo,gridSweep} from './navigation.js'
const g=new Game(),h=g.hero
g.save=()=>{}
Object.assign(h,{level:1,hp:100,id:'miner'})
const actors=g.rivals.filter(a=>a.mineSlot),exits=MINE_GATES.filter(a=>a.id.startsWith('mine-out'))
const byCell=new Map(),key=(x,z)=>Math.floor(x/16)*10000+Math.floor(z/16)
for(const a of actors)for(const i of [-16,0,16])for(const j of [-16,0,16]){
 const k=key(a.x+i,a.z+j)
 if(!byCell.has(k))byCell.set(k,[])
 byCell.get(k).push(a)
}
const probe={hero:h,worldTick:1,step(){}}
const count=p=>{
 h.x=p.x;h.z=p.z
 let n=0
 for(const a of byCell.get(key(h.x,h.z))||[]){
  if(Math.max(Math.abs(a.x-h.x),Math.abs(a.z-h.z))>a.card.detect)continue
  const copy={...a,foe:null}
  advanceMine(probe,copy,.6)
  assert.equal(copy.foe===h.id,mineAggressive(a,h,1),a.id)
  n+=+(copy.foe===h.id)
 }
 return n
}
const totals=Array.from({length:4},()=>({paths:0,steps:0,one:0,multi:0,peak:0,exposed:0}))
const start=performance.now()
const sites=totals.map(()=>({clear:0,one:0,multi:0}))
for(const [id,,[x,z]] of stands){
 const hits=count({x,z})
 sites['WXYZ'.indexOf(id[0])][hits===0?'clear':hits===1?'one':'multi']++
}
function trace(gate,end){
 let p=nearestGrid(null,gate.x,gate.z),path
 for(let j=0;j<12;j++){path=pathTo(p.x,p.z,end.x,end.z);if(path.reason!=='waiting')break}
 assert(path.length,gate.name+' '+JSON.stringify(end))
 const t=totals[mineComponent(p.x,p.z)]
 let peak=0
 for(const q of path){
  assert(gridSweep(null,p.x,p.z,q.x,q.z))
  const n=count(q)
  t.steps++;t.multi+=+(n>1);t.one+=+(n===1);peak=Math.max(peak,n);p=q
 }
 assert.deepEqual(p,nearestGrid(null,end.x,end.z))
 t.peak=Math.max(t.peak,peak);t.paths++;t.exposed+=+(peak>0)
}
for(const [, , [x,z],letter] of stands)trace(exits.find(g=>g.name.endsWith(' - '+letter)),{x,z})
for(const bank of mineBanks)trace(exits.find(g=>mineComponent(g.x,g.z)===mineComponent(bank.x,bank.z)),bank)
for(const a of exits)for(const b of exits)if(a!==b&&mineComponent(a.x,a.z)===mineComponent(b.x,b.z))trace(a,b)
console.log(JSON.stringify({totals,sites,banks:mineBanks.map(count),arrivals:MINE_GATES.filter(g=>g.id.startsWith('mine-in')).map(g=>count(nearestGrid(null,g.toX,g.toZ))),ms:Math.round(performance.now()-start)}))
