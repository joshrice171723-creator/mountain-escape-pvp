import {qualifyDungeon} from './dungeon-test-player.mjs'
import assert from 'node:assert/strict'
import {DUNGEONS,dungeonLine,dungeonSight,dungeonPath,dungeonWalkable} from './dungeons.js'
import {vaultRooms,rail} from './ashen-hall/layout.js'
import {survey} from './ashen-hall/survey.js'
import {confirmCache,tickCache} from './ashen-hall/rewards.js'
import {nearestGrid} from './navigation.js'
import {tradePrice} from './market.js'
import {Realm} from './realm.js'
import {soloGame} from './solo-profiles.js'
const d=DUNGEONS[7]
const gate=name=>d.gates.find(p=>p.id==='rift-7-'+name)
assert.equal(d.spawns.length,72)
const {x,z}=rail
assert(!dungeonWalkable(x,z))
assert(!dungeonLine(x,z+2,x,z-2))
assert(dungeonSight(x,z+2,x,z-2))
assert(dungeonPath(x,z+2,x,z-2).length>1)
const {edges}=survey(d.tiles)
for(const dest of [...vaultRooms,...d.spawns,...d.gates.slice(1)]){
  let a=dest.site==='Ac'||dest.site==='return'?{x:7990.5,z:-348.5}:d.entry
  const route=dungeonPath(a.x,a.z,dest.x,dest.z)
  assert(route.length)
  for(const b of route){
    assert(dungeonLine(a.x,a.z,b.x,b.z))
    for(const e of edges){
      const [u,v]=e.vertical?[a.x,b.x]:[a.z,b.z]
      const [m,n]=e.vertical?[a.z,b.z]:[a.x,b.x]
      if((u-e.cross)*(v-e.cross)>=0)continue
      const k=m+(n-m)*(e.cross-u)/(v-u)
      assert(k<=e.start+1e-6||k>=e.end-1e-6,'Wall cuts route to '+JSON.stringify(dest))
    }
    a=b
  }
  assert(Math.hypot(a.x-dest.x,a.z-dest.z)<.01)
}
const data=new Map()
globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
const solo=soloGame()
function use(g,p){
  Object.assign(g.hero,nearestGrid(g.hero,p.x,p.z),{root:0})
  const moved=g.dungeonGate(p)
  if(moved)Object.assign(g.hero,nearestGrid(g.hero,p.toX,p.toZ))
  return moved
}
qualifyDungeon(solo,d)
solo.hero.hp=solo.hero.maxHp
assert(use(solo,d.gates[0]))
Object.defineProperty(solo,'agilityLevel',{value:59,configurable:true})
assert(!use(solo,gate('descent')))
Object.defineProperty(solo,'agilityLevel',{value:60})
assert(use(solo,gate('descent')))
use(solo,gate('cache'))
assert(!solo.run.cache)
const guardian=solo.run.monsters.find(a=>a.vaultGuardian)
assert(guardian)
for(const a of solo.run.monsters)assert(dungeonWalkable(a.x,a.z),a.name)
const {hero}=solo
Object.assign(hero,nearestGrid(hero,guardian.x,guardian.z))
const health=hero.hp
const vents=n=>{while(n-->0){solo.run.tick++;solo.run.vents([solo],.6)}}
vents(2)
assert.equal(guardian.warning.circles.length,1)
hero.x+=5
vents(4)
assert.equal(hero.hp,health)
vents(13)
assert.equal(guardian.level,94)
const ventHit=Math.round(94*.15/(1+(hero.resistances?.magic??hero.defence??0)/160))
assert.equal(hero.hp,health-ventHit)
hero.hp=hero.maxHp=99
vents(13)
assert.equal(hero.hp,99-ventHit,'vent damage must not grow with player Hitpoints')
guardian.hp=0
solo.die(guardian,hero)
assert(solo.bag.includes('ledgerSignet'))
solo.testUnlock=true
assert(solo.use(solo.bag.indexOf('ledgerSignet')))
assert.equal(hero.equipped.ring,'ledgerSignet')
use(solo,gate('guard'))
use(solo,gate('cache'))
const accept=g=>assert(confirmCache(g,g.run,{id:g.run.confirmSeal.id,choice:'Open now'}))
accept(solo)
const balance=solo.bankGold
assert(use(solo,d.gates[1]))
assert.equal(solo.bankGold,balance)
assert.equal(tradePrice('sell','sealFragment',1),100)
solo.save()
const restored=soloGame()
assert.equal(restored.bag.filter(x=>x==='sealFragment').length,1)
assert.equal(restored.hero.equipped.ring,'ledgerSignet')
const realm=new Realm(),peers=['a','b'].map(id=>realm.join(id,id)),party=new Set(['a','b'])
for(const g of peers)qualifyDungeon(g,d)
for(const g of peers)realm.social.parties.set(g.hero.id,party)
for(const g of peers)assert(use(g,d.gates[0]))
realm.syncActors()
use(peers[0],gate('guard'))
use(peers[1],gate('guard'))
use(peers[1],gate('thief'))
assert(peers[0].bag.includes('guardSeal')&&!peers[1].bag.includes('guardSeal'))
assert(peers[1].bag.includes('thiefSeal'))
use(peers[0],gate('cache'))
const r=peers[0].run
accept(peers[0])
assert(!r.cache)
accept(peers[1])
assert(!peers[0].bag.includes('guardSeal')&&!peers[1].bag.includes('thiefSeal'))
r.tick+=3
tickCache(r,peers)
assert.equal(r.monsters.length,72)
r.tick++
tickCache(r,peers)
assert.equal(r.monsters.length,74)
for(const g of peers){
  use(g,gate('cache'))
  assert.equal(g.bag.filter(x=>x==='sealFragment').length,2)
  assert(g.rivals.includes(g.run.monsters.at(-1)))
  const before=g.bankGold
  assert(use(g,d.gates[1]))
  assert.equal(g.bankGold,before)
}
console.log('Vault geometry, rappel access, vent dodge, signet, carrier confirmation, 72 + 2 and persistent rewards passed')
