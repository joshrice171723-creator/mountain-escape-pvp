import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {fieldMob,fieldWander} from './north-camps.js'
import {region,clearLine} from './navigation.js'
const realm=new Realm(null,()=>false,{encounters:true}),sim=realm.sim
const fields=sim.rivals.filter(fieldMob)
let seed=9761
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const median=a=>a.sort((a,b)=>a-b)[a.length>>1]
for(const [biome,n] of [['frost',383],['fire',240]]){
  const group=fields.filter(a=>a.biome===biome)
  assert.equal(group.length,n)
  const nearest=group.map(a=>Math.min(...group.filter(b=>b!==a).map(b=>Math.hypot(a.x-b.x,a.z-b.z))))
  const lengths=[]
  for(let trial=0;trial<5;trial++){
    const destinations=[]
    for(const a of group){
      const p=fieldWander(a,sim.actors)
      assert.equal(region(p.x,p.z),region(a.home.x,a.home.z))
      assert(clearLine(a.x,a.z,p.x,p.z))
      const d=Math.hypot(a.x-p.x,a.z-p.z)
      assert(d<=12.001)
      lengths.push(d)
      for(const b of destinations)assert(Math.hypot(p.x-b.x,p.z-b.z)>4.99)
      destinations.push(p)
    }
  }
  console.log(biome,n,'minimum / median spacing / median roam',Math.min(...nearest),median(nearest),median(lengths))
  assert(median(nearest)>16&&median(lengths)>6)
}
const state=structuredClone(realm.world())
const old=state.rivals.find(a=>a.id===fields[0].id)
old.hp=0;old.dead=1;old.wait=17;old.home.x+=1
const restored=new Realm(state,()=>false,{encounters:true}).sim.rivals.find(a=>a.id===old.id)
assert.equal(restored.wait,17)
assert.equal(restored.hp,0)
assert.deepEqual(restored.home,fields[0].home)
