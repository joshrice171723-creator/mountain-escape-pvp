import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {Realm} from './realm.js'
import {DUNGEONS} from './dungeons.js'
import {alarmSpawns} from './dungeon-encounters.js'
import {monsterDetect} from './monster-ranges.js'
import {standardReach} from './equipment.js'
import {patrolRoute} from './dungeon-ai.js'

const read=p=>readFileSync(p,'utf8').replace(/^\uFEFF/,'')
const register=new Map(read('../plan/Monster-ranges.csv').trim().split(/\r?\n/).slice(1).map(line=>{
 const [area,name,style,attack,detect]=JSON.parse('['+line+']')
 return [area+'/'+name,[style,attack,detect]]
}))
const floors=JSON.parse(read('../plan/M12N/Builder-data.json'))
const cards=new Map(floors.flatMap(f=>f.groups.map(c=>[c.card??'M12M-1-'+c.id,c])))
const realm=new Realm(null,()=>false,{encounters:true}),rows=[],mismatch=[]
function verify(a,area,id){
 const profile=[a.style,standardReach(a),monsterDetect(a)]
 const old=register.get(area+'/'+a.name)
 const c=cards.get(id)
 assert(c,id)
 const expected=[c.style.toLowerCase(),c.range,c.detect]
 if(c.kind==='Patrol'){
   assert.equal(profile[2],expected[2])
   assert.equal(profile[1],{melee:1,ranged:4,magic:6}[profile[0]])
 }else if(profile.join()!==expected.join())mismatch.push({id,profile,expected})
 if(old&&old.join()!==profile.join())mismatch.push({id,profile,old})
 if(c.period&&a.card.motion)assert.equal(patrolRoute(a).period,c.period,id)
 rows.push({id,area,name:a.name,profile,old,expected})
}
for(const d of DUNGEONS){
 const spawns=d.index===7?[...d.spawns,...alarmSpawns]:d.spawns
 for(const [i,s] of spawns.entries())verify(realm.dungeons.createMonster(d,s,'check',i),d.name,s.encounterId)
}
for(const a of realm.sim.rivals)if(a.mineSlot)verify(a,'Surface and mines',a.card.card)
assert.equal(rows.length,1336)
console.log('actors',rows.length,'CSV matches',rows.filter(r=>r.old).length,'distinct registered',new Set(rows.filter(r=>r.old).map(r=>r.area+r.name)).size,'discrepancies',mismatch.length)
console.log(mismatch.slice(0,8))
if(process.argv.includes('--write'))writeFileSync('underground-ranges.json',JSON.stringify({count:rows.length,profiles:[...new Map(rows.map(r=>[r.id,r])).values()],mismatch}))
assert.equal(mismatch.length,0)
