import assert from 'node:assert/strict'
import {makeMonster} from './monsters.js'
for(const [role,id] of Object.entries({bow:'arrow',crossbow:'bolt',sling:'wick',rock:'slag'})){
 const model=makeMonster('miner',null,'miner','fire',{artRole:role})
 const load=model.root.getObjectByName(id)
 assert(load,role)
 for(const [attack,visible] of [[1,true],[.8,true],[.5,true],[.41,false],[.16,false],[0,true]]){
  model.update({attack,time:1,dt:.02})
  assert.equal(load.visible,visible,role+' '+attack)
 }
}
console.log('4 ranged rigs, 24 countdown and reload checks passed')
