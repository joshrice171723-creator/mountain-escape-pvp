import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {openRoster} from './roster-store.js'
import {encodeMarkers,updateMarkers} from './marker-sync.js'
import {Realm} from './realm.js'
import {Scene,PerspectiveCamera} from 'three'
import {addArena} from './arena-art.js'
const db=new DatabaseSync(':memory:')
const r=new Realm(null,()=>false,{encounters:true})
const rows=structuredClone(r.sim.roster)
db.exec('CREATE TABLE adventurers(id INTEGER PRIMARY KEY,state TEXT NOT NULL)')
db.prepare('INSERT INTO adventurers VALUES(1,?)').run(JSON.stringify(rows))
const store=openRoster(db,r.sim,null,0)
const read=()=>db.prepare('select state from adventurers order by id').all().map(a=>JSON.parse(a.state))
assert.deepEqual(read().map(a=>a.length),Array(10).fill(30))
for(const a of r.sim.roster)a.audit=1
const saves=[]
for(let i=1;i<=10;i++){
 assert(!store.tick(i*6000-1))
 const t=performance.now()
 assert(store.tick(i*6000))
 saves.push(performance.now()-t)
 assert.equal(read().flat().filter(a=>a.audit).length,i*30)
}
r.sim.roster[0].audit=2
assert(store.tick(66000))
assert.equal(read()[0][0].audit,2)
for(const a of r.sim.roster)a.audit=3
db.exec('begin');store.saveAll();db.exec('commit')
assert(read().flat().every(a=>a.audit===3))
assert.equal(new Set(read().flat().map(a=>a.rosterId)).size,300)
console.log('migration, rotation and shutdown passed, mean ms',saves.reduce((x,y)=>x+y)/10)
const g=r.join('p1','Trial')
Object.assign(g.hero,{x:-21,z:-71})
const session={},cache=new Map()
let ack=0
for(let i=0;i<3;i++){
 const p=r.snapshot('p1',0,true),full=p.distant
 encodeMarkers(session,p,ack)
 const markers=updateMarkers(cache,p.distant,p.markerDelta)
 assert.equal(markers.length,full.length)
 for(const row of full)assert.equal(cache.get(row[0]).x,row[2])
 console.log('marker bytes full/sent',JSON.stringify(full).length,JSON.stringify(p.distant||p.markerDelta).length)
 if(i===0)ack=p.markerVersion
 if(i===2)assert(p.distant)
 if(i<2)r.step(1)
}
const removed={distant:[]}
encodeMarkers(session,removed,session.markerVersion)
assert.equal(updateMarkers(cache,null,removed.markerDelta).length,0)
const scene=new Scene(),arena=addArena(scene),cam=new PerspectiveCamera(45,1,.1,500)
scene.updateMatrixWorld(true)
let tests=0
for(const m of arena.children){const ray=m.raycast;m.raycast=function(...args){tests++;return ray.apply(this,args)}}
const start=performance.now()
for(let i=0;i<36;i++){cam.position.set(12*Math.cos(i*.175),120,141+12*Math.sin(i*.175));arena.userData.cutaway(0,141,cam,114)}
console.log('Skywatch raycasts',tests,'ms/frame',(performance.now()-start)/36)
assert(tests<216)
