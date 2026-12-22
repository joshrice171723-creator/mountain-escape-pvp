import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {pilotBlocked,pilotWet} from './pilot-ground.js'
import {districtCanPursue} from './district-patrol.js'
import {monsterDrops} from './drops.js'
import {bandCap} from './depth-levels.js'
const r=new Realm(null,()=>false,{encounters:true}),g=r.sim,a=g.rivals
const camps=a.filter(x=>x.density)
assert.equal(camps.length,1476)
assert.equal(new Set(camps.map(x=>x.districtId)).size,28)
assert.equal(new Set(camps.map(x=>x.districtCamp)).size,294)
assert.equal(a.filter(x=>x.species&&!x.dormant&&!x.boss&&!x.dragonType&&Math.abs(x.x)<=425).length,1986)
for(const x of camps){
 assert(!pilotBlocked(x.x,x.z)&&!pilotWet(x.x,x.z),x.id)
 assert(Number.isFinite(x.hp+x.gold+x.level)&&x.hp>0)
 assert(!districtCanPursue(x,{...g.hero,x:x.x+24,z:x.z},a))
}
for(const x of a.filter(t=>t.species&&!t.dormant&&Math.abs(t.home.x)<=425)){
 const cap=bandCap(x.home.z)
 if(x.eliteTier||x.boss||x.dragonType&&x.dragonType!=='baby')
   assert(x.level>cap&&x.level<=cap*2,[x.name,x.level,x.home.z,cap].join(' '))
 else assert(x.level>cap-10&&x.level<=cap,[x.name,x.level,x.home.z,cap].join(' '))
}
const restored=new Realm(r.state?.()??{rivals:structuredClone(a),loot:[],serial:0},()=>false,{encounters:true})
assert.equal(restored.sim.rivals.length,2196)
for(const kind of ['training','loot','prize']){
 const x=camps.find(x=>x.density.kind===kind),gold=x.gold
 assert(monsterDrops(x,()=>.3).length)
 g.die(x,g.hero)
 assert.equal(x.wait>=18,true)
 g.bot(x,a.indexOf(x),65)
 assert(x.hp>0&&x.gold===gold&&x.x===x.home.x)
}
const g1=r.join('runner','Runner')
const player=r.players.get('runner')
const center=camps[0]
Object.assign(player.hero,{x:center.x,z:center.z,hp:500,maxHp:500})
const start=performance.now()
for(let i=0;i<80;i++)r.step(.05)
console.log('1986 homes, 294 pockets, restored, drops and respawns OK. ms/tick',(performance.now()-start)/80)
