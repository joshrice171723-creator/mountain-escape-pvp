import {Realm} from './realm.js'
import {Session} from 'node:inspector/promises'
import {DatabaseSync} from 'node:sqlite'
import {restoreRivals} from './npc-roster.js'
const r=new Realm(null,()=>false,{encounters:true})
const db=new DatabaseSync(process.argv[2]||'../../../ex/work/test15/local-player/realm.sqlite',{readOnly:true})
const data=JSON.parse(db.prepare('select state from world').get().state)
restoreRivals(r.sim,data.adventurers??db.prepare('select state from adventurers order by id').all().flatMap(row=>JSON.parse(row.state)));db.close()
const g=r.join('p1','Test');Object.assign(g.hero,{x:-21,z:-71})
const s=new Session();s.connect();await s.post('Profiler.enable');await s.post('Profiler.start')
let times=[]
for(let i=0;i<70;i++){let t=performance.now();r.step(.05);times.push(performance.now()-t)}
const {profile}=await s.post('Profiler.stop');s.disconnect()
console.log('mean',times.reduce((a,b)=>a+b)/times.length,'p95',times.sort((a,b)=>a-b)[66])
console.log(profile.nodes.sort((a,b)=>b.hitCount-a.hitCount).slice(0,14).map(n=>[n.callFrame.functionName,n.callFrame.url.split('/').pop(),n.callFrame.lineNumber,n.hitCount]))
