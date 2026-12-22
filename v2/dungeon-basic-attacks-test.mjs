import assert from 'node:assert/strict'
import {DUNGEONS} from './dungeons.js'
import {alarmSpawns} from './dungeon-encounters.js'
import {tickTechnique} from './dungeon-techniques.js'

let regular=0,melee=0
for(const d of DUNGEONS){
  for(const s of [...d.spawns,...(d.index===7?alarmSpawns:[])]){
    if(s.boss||['Elite','Hybrid'].includes(s.kind)||s.card.style==='hybrid')continue
    const a={...s,style:s.card.style,hp:100,maxHp:100,foe:'hero',engaged:20,nextSpecial:0}
    const run={d,tick:30}
    const g={run,hero:{id:'hero',x:s.x+1,z:s.z,hp:100},log(){}}
    tickTechnique(run,a,g,[g],[a],.6,()=>assert.fail('unexpected ability'))
    assert.ok(!a.warning&&!a.ability&&!a.encounterHold&&!a.phase,s.encounterId)
    regular++
    if(a.style==='melee'){
      assert.equal(a.card.attack,1,s.encounterId)
      melee++
    }
  }
}
assert.ok(regular>melee&&melee>0)
for(const kind of ['Boss','Mini-boss','Elite','Hybrid']){
  const run={d:DUNGEONS[0],tick:20}
  const a={kind,card:{clock:[3,12,3,10],type:'fan',attack:1},x:5052.5,z:-135.5,hp:50,maxHp:50,engaged:10,foe:'hero'}
  const g={run,hero:{id:'hero',x:a.x+1,z:a.z,hp:50},log(){}}
  tickTechnique(run,a,g,[g],[a],.6,()=>{})
  assert.equal(a.warning?.kind,'fan',kind)
}
console.log({regular,melee})
