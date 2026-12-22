import assert from 'node:assert/strict'
import {Game} from './game.js'
import {refreshBoss,fightBoss} from './bosses.js'
import {activateRoster} from './district-activate.js'
import {syncElites,summitRoster,reinforcementRoster} from './district-elites.js'
import {pvpLevel} from './pvp-zones.js'

const g=new Game({server:true}),actors=g.rivals
activateRoster(actors)
syncElites(actors)
const w=actors.find(a=>a.name==='Skyhold Warden')
assert.deepEqual([w.level,w.maxHp,w.defence,w.gold],[19,180,4,65])
for(const hp of [0,925,1850]){
  const old={...w,level:88,maxHp:1850,hp,wait:12}
  refreshBoss(old)
  assert.equal(old.hp,hp*180/1850)
  assert.equal(old.wait,12)
}
const h=g.hero
Object.assign(h,{x:w.x-8,z:w.z,level:16,hp:100,immortal:false,resistances:{}})
w.cd=0
fightBoss(g,w,.05)
assert.equal(w.warning.circles.length,1)
fightBoss(g,w,3)
assert.equal(h.hp,91)
w.hp=0
w.wait=0
syncElites(actors,[h])
assert(actors.some(a=>a.name==='Featherfang'&&a.eliteTier))
g.bot(w,actors.indexOf(w),.05)
assert.equal(w.hp,180)
assert(!actors.some(a=>a.name==='Featherfang'&&a.eliteTier))
const positions=[...summitRoster(),...reinforcementRoster()]
const elites=positions.filter(p=>p.tier)
assert.equal(elites.length,23)
function checkRange(z,level,elite,name){
  const cap=2*pvpLevel(z)
  assert(elite?level>cap&&level<=2*cap:level>cap-10&&level<=cap,name+' level '+level+' at '+z)
}
for(const p of positions)checkRange(p.z,p.level,p.tier,p.name??p.stage)
for(const p of elites)for(const q of elites){
  if(pvpLevel(p.z)<pvpLevel(q.z))assert(p.level<=q.level,p.name+' before '+q.name)
}
for(const a of actors.filter(a=>a.boss||a.dragonType)){
  checkRange(a.home.z,a.level,a.dragonType!=='baby',a.name)
}
console.log('Wilderness boss recovery, attack, respawn and encounter depth ranges passed')
