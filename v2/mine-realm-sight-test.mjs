import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {mineWalkable} from './mines.js'
import {mineAggressive} from './mine-life.js'
import {shotClear} from './combat-grid.js'
const r=new Realm(null,()=>false,{encounters:true})
const hidden=r.join('shadow','Shadow'),visible=r.join('runner','Runner')
function fixture(){
 for(const a of r.sim.rivals.filter(a=>a.mineSlot&&a.mineDetect>=3&&a.hostile)){
  let blocked,seen
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
   const p={x:a.x+i,z:a.z+j,level:1,hp:100},d=Math.max(Math.abs(i),Math.abs(j))
   if(!mineWalkable(p.x,p.z))continue
   if(d===2&&!shotClear(a,p,3))blocked=p
   if(d===3&&mineAggressive(a,p))seen=p
  }
  if(blocked&&seen)return {a,blocked,seen}
 }
}
const {a,blocked,seen}=fixture()
Object.assign(hidden.hero,blocked);Object.assign(visible.hero,seen)
assert(!mineAggressive(a,hidden.hero));assert(mineAggressive(a,visible.hero))
assert(hidden.canFight(a)&&visible.canFight(a))
r.step(.6)
assert.equal(a.foe,visible.hero.id,a.mineSlot+' masked by closer player')
console.log(a.mineSlot,blocked,seen,a.foe)

