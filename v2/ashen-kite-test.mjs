import {qualifyDungeon} from './dungeon-test-player.mjs'
import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {DUNGEONS,dungeonWalkable as walk,dungeonSight as sight,dungeonLine as line,dungeonPath} from './dungeons.js'
import {vaultRooms,fixtures,vaultRails} from './ashen-hall/layout.js'
import {meleeContact} from './game.js'
const realm=new Realm(),g=realm.join('audit','audit'),h=g.hero,d=DUNGEONS[7]
qualifyDungeon(g,d)
g.dungeonGate(d.gates[0])
const tick=a=>{g.routeTime+=.05;g.botBudget={left:4};g.tickActor(a,.05);g.bot(a,1,.05)}
const reset=(x,z,u,v,form='ashJackal')=>{
 Object.assign(h,{x:u,z:v,hp:5000})
 const a=structuredClone(g.run.monsters.find(a=>a.form===form))
 g.run.monsters.push(a)
 Object.assign(a,{x,z,home:{x,z},think:30,roam:30,cd:0,foe:null,dest:null})
 return a
}
const results=[]
for(const r of [{key:'entry',x:8114,z:-115.5},...vaultRooms]){
 const block=r.key==='entry'?{x:8098,z:-115.5}:fixtures.find(b=>b.key===r.key&&(r.key==='archive'?b.fire:!b.fire))
 let pair
 for(const [dx,dz] of [[2.4,0],[0,2.4],[2.75,0],[0,2.75]]){
 const {x,z}=block,p=[x-dx,z-dz,x+dx,z+dz]
 if(walk(p[0],p[1])&&walk(p[2],p[3])&&!sight(...p)){pair=p;break}
 }
 if(!pair)throw Error(r.key)
 let a=reset(...pair)
 tick(a)
 const unseen=!!a.foe
 for(const form of ['coinMimic','vaultGuard','oathMage','sealThief']){
   const probe=reset(...pair,form)
   tick(probe)
   assert(!probe.foe,r.key+' hidden from '+form)
 }
 a=reset(...pair,'oathMage');a.foe=h.id
 let illegal=0,steps=0
 for(let j=0;j<80;j++){
 const x=a.x,z=a.z,cd=a.cd
 tick(a)
 if(!line(x,z,a.x,a.z)||a.cd>cd&&!sight(a.x,a.z,h.x,h.z))illegal++
 if(a.cd>cd){assert.equal(g.pendingStrikes.at(-1)?.style,"magic");steps=j+1;break}
 }
 const {x,z}=r
 let lane
 for(const offset of [7,-7,4,-4,12,-12,15,-15]){
 if(line(x-8,z+offset,x+10,z+offset)){lane=z+offset;break}
 }
 if(!lane)throw Error('lane '+r.key)
 a=reset(x-8,lane,x-5,lane);tick(a)
 const seen=!!a.foe
 a.foe=h.id
 for(let j=0;j<60;j++){h.x+=.22;tick(a)}
 const chase=a.x-(x-8)
 h.x=x+10
 for(let j=0;j<120;j++)tick(a)
 results.push({room:r.key,unseen,seen,illegal,shot:steps,chase:+chase.toFixed(1),reset:!a.foe&&Math.hypot(a.x-a.home.x,a.z-a.home.z)<1.5})
}
console.table(results)
for(const row of results)assert(!row.unseen&&row.seen&&!row.illegal&&row.shot&&row.chase>5&&row.reset,row.room)
for(const {x,z} of vaultRails){
 const p=[x,z-2,x,z+2],path=dungeonPath(...p)
 let a=reset(...p);a.foe=h.id
 let frames=0
 while(frames<120&&!meleeContact(a,h)){tick(a);frames++}
 assert(!walk(x,z)&&sight(...p)&&!line(...p)&&frames===120&&!meleeContact(a,h))
 for(const form of ['oathMage','sealThief']){
   for(const [x1,z1,x2,z2] of [p,[p[2],p[3],p[0],p[1]]]){
   const shooter=reset(x1,z1,x2,z2,form)
   shooter.foe=h.id
   tick(shooter)
   const shot=g.pendingStrikes.at(-1)
   assert(shot?.a===shooter&&shot.b===h&&shot.style===(form==='oathMage'?'magic':'ranged'),form+' must fire across low rail')
   }
 }
 console.log(x,z,walk(x,z),sight(...p),line(...p),path.length,frames)
}

