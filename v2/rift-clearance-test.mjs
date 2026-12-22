import assert from 'node:assert/strict'
import {RIFTS} from './geography.js'
import {pilotGround,pilotTravel,pilotBlocked,pilotClear,pilotWet} from './pilot-ground.js'
for(const [x,z,name] of RIFTS){
 if(name==='Dusk Court'){assert(pilotWet(x+12,z+4));continue}
 const radius=13
 const y=pilotGround(x,z)
 for(let i=0;i<48;i++){
  const a=i*Math.PI/24,u=x+radius*Math.cos(a),v=z+radius*Math.sin(a)
  assert(pilotClear(x,z,u,v),name+' obstructed '+i)
  assert(Math.abs(pilotTravel(u,v)-y)<.001,name+' floor mismatch')
 }
}
for(let x=-77;x<=138;x++)for(let z=0;z>=-15;z--){
 const y=pilotGround(x,z)
 assert(y<=.911,'wall grade '+[x,y,z])
}
