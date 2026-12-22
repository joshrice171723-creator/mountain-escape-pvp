import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {DUNGEONS} from './dungeons.js'
import {nearestGrid} from './navigation.js'
import {encounterMitigation,resetEncounter,tickEncounters} from './dungeon-ai.js'
import {tickTechnique} from './dungeon-techniques.js'
import {initAwards} from './underground-awards.js'

const realm=new Realm(),g=realm.join('phase-probe','Scout'),h=g.hero
const ally=realm.join('phase-helper','Healer'),k=ally.hero
let r,a,t,peers
const place=(b,x,z)=>Object.assign(b,nearestGrid(b,x,z),{hp:5000,maxHp:5000,root:0,immunity:0})
function room(i){
  r=realm.dungeons.createRun(DUNGEONS[i],null,new Set([h.id,k.id]),'phase'+i)
  initAwards(r,g,realm)
  for(const peer of [g,ally]){peer.run=r;peer.loot=r.loot}
  realm.syncActors()
}
function setup(name,pct=.48){
  a=r.monsters.find(b=>b.name===name)
  assert(a,name)
  resetEncounter(a,true)
  Object.assign(a,{hp:Math.floor(a.maxHp*pct),foe:h.id,engaged:4,nextSpecial:0})
  t=100
  peers=[g]
  place(h,a.x+3,a.z)
  place(k,a.x-6,a.z)
}
function step(n=1){
  while(n--){
    g.worldTick=ally.worldTick=r.tick=t++
    tickTechnique(r,a,g,peers,[a],.6,()=>{})
  }
}
function aim(name){
  const p=r.d.gates.find(b=>b.name===name)
  place(h,(p.x+a.x)/2,(p.z+a.z)/2)
}
room(2)
a=r.monsters.find(b=>b.encounterId==='M12O-1-G2')
place(h,a.x+3,a.z)
a.hp=Math.floor(a.maxHp*.5)
a.foe=h.id
const pen=()=>tickEncounters(r,new Map([[1,[g]]]),.6)
pen()
assert(a.runner&&a.ran)
a.root=2
pen()
assert(!a.runner&&!a.signalled)
room(4)
setup('M1 Gaoler Tarn')
step(4)
assert.equal(h.hp,5000)
step()
assert(h.hp<5000)
setup('M2 Captain Vey')
step(5)
assert.equal(a.ability.due,108)
step(4)
assert(!a.ability)
r.used.add('Shield cart')
setup('M2 Captain Vey')
step(5)
assert(!a.ability)
setup('Marshal Venn')
step(17)
assert.equal(a.ability.type,'horn')
assert.equal(a.ability.due,120)
a.silence=1
step()
assert(!a.ability&&!r.monsters.some(m=>m.temporary))
a.silence=0
r.used.add('Cart brake')
setup('Marshal Venn')
h.shieldTime=1
h.yaw=Math.atan2(a.x-h.x,a.z-h.z)
step(9)
assert.equal(h.hp,5000)
assert.equal(a.ability.type,'horn')
step(4)
assert.equal(r.monsters.filter(m=>m.temporary).length,2)
h.shieldTime=0
room(5)
setup('M1 Rimehorn')
aim('West anchor')
step(5)
while(a.ability&&t<130)step()
assert(r.used.has('West anchor'),'Horn drive')
assert.equal(a.recovery-r.tick,6)
setup('M2 Pale Wyrm')
aim('East anchor')
step(5)
assert(r.used.has('East anchor'),'Anchor breath')
setup('M3 Glass Herald')
step()
assert(a.ability.target.x>a.x)
step(16)
assert(a.ability.target.x<a.x)
setup('Choir Matriarch',.25)
peers=[g,ally]
step(7)
assert.equal(h.root,0)
assert.equal(k.root,0)
room(6)
setup('Drowned ushers')
const relief=r.monsters.find(b=>b.encounterId===a.encounterId&&b.card.motion)
const gap=()=>Math.hypot(h.x-relief.x,h.z-relief.z)
const initial=gap()
// This encounter now assigns basic swings to ordinary packs. Keep the
// authored Undertow card test separate from the ordinary ushers.
assert.equal(a.kind,'Pack')
step(5)
assert.equal(gap(),initial)
assert(!a.warning&&!a.ability)
a={...a,kind:'Elite'}
for(let n=0;n<=4;n++){
  r.tick=g.worldTick=t++
  tickTechnique(r,a,g,[g],[a,relief],.6,()=>{})
}
assert(gap()<initial&&h.tileTrail.length===2,'Undertow displaces two cells')
setup('M1 Cantor Iri')
peers=[g,ally]
step()
assert.equal(a.ability.target.id,k.id)
setup('M2 Silent Judge')
step(4)
assert(!a.guarding)
encounterMitigation({style:'magic'},a)
step()
assert.equal(encounterMitigation({style:'ranged'},a),1)
assert.equal(encounterMitigation({style:'magic'},a),0)
assert.equal(encounterMitigation({style:'magic'},a),1)
setup('The Last Juror',.35)
a.nextSpecial=Infinity
step()
r.activations.set('West bell',110)
step(24)
assert.equal(a.phase.losses,0)
h.x=a.home.x+a.arena[0]/2-5
step(2)
assert(h.hp<5000)
h.x=a.home.x+a.arena[0]/2-7
const safe=h.hp
step(3)
assert.equal(h.hp,safe)
r.activations.set('West bell',140)
r.activations.set('East bell',141)
step(19)
assert.equal(a.phase.broken.size,1)
room(8)
setup('M1 Coalmaw')
assert.equal(encounterMitigation(h,a),.5)
r.used.add('Cooling well')
place(h,a.x-6,a.z)
while(!a.exposed&&t<115)step()
assert.equal(a.exposed,8)
assert.equal(encounterMitigation(h,a),1)
step(8)
assert.equal(encounterMitigation(h,a),.5)
setup('M2 Brass Widow')
peers=[g,ally]
step(5)
assert.equal(a.web?.id,h.id)
assert(h.root>0)
encounterMitigation(k,a)
assert.equal(h.root,0)
setup('M3 Red Bishop')
step(5)
assert(a.hp>a.maxHp*.5)
assert.equal(a.ability.type,'mend')
const healed=a.hp
a.silence=1
step(4)
assert.equal(a.hp,healed)
setup('M4 Ash Regent')
r.activations.set('Quench lever',100)
step(5)
assert.equal(h.hp,5000)
const lane=a.phase.lane
step(12)
assert.deepEqual(a.ability.target,lane)
setup('Crown of Cinders',.2)
a.nextSpecial=Infinity
step()
r.activations.set('West valve',105)
step(20)
r.activations.set('East valve',125)
step(20)
assert.equal(a.phase.losses,0)
assert.equal(r.monsters.filter(m=>m.temporary).length,2)
room(7)
a=r.monsters.find(m=>m.vaultGuardian)
const site=key=>r.d.gates.find(p=>p.site===key)
const stand=key=>place(h,site(key).x,site(key).z)
function vent(n){while(n--){r.tick++;r.vents([g],.6)}}
a.hp=Math.floor(a.maxHp*.6)
stand('M1')
vent(6)
assert.equal(h.hp,5000-14,'a missed Magistrate vent deals 14 before protection, independent of max HP')
assert(!a.warning)
vent(13)
assert.equal(a.warning.kind,'lance')
r.vents([],0)
a.hp=Math.floor(a.maxHp*.25)
place(h,a.x+4,a.z)
vent(6)
assert.equal(a.warning.kind,'prism')
stand('Ma')
vent(2)
assert(r.used.has('Grounded'))
vent(7)
stand('M2')
vent(4)
assert(!a.warning)
console.log('15 named phase sequences and Vault cooling, lance, grounding, alternation passed')
