import {qualifyDungeon} from './dungeon-test-player.mjs'
import assert from 'node:assert/strict'
import {GATES,validGateLanding} from './instances.js'
import {DUNGEONS,dungeonLine,dungeonSight} from './dungeons.js'
import {mineComponent,MINE_GATES} from './mines.js'
import {nearestGrid,pathTo} from './navigation.js'
import {rail} from './ashen-hall/layout.js'
import {magistrate} from './ashen-hall/encounter.js'
import {Realm} from './realm.js'

const realm=new Realm(), a=realm.join('vault-a','A'), b=realm.join('vault-b','B')
for(const gate of GATES){
  Object.assign(a.hero,{x:gate.x,z:gate.z})
  const landing=nearestGrid(a.hero,gate.toX,gate.toZ,false)
  assert(validGateLanding(gate,landing),gate.id+' '+JSON.stringify(landing))
}
for(const d of DUNGEONS)for(const [i,spawn] of d.spawns.entries()){
  const actor=realm.dungeons.createMonster(d,spawn,'test-',i)
  assert.deepEqual(actor.home,nearestGrid(actor,actor.x,actor.z),spawn.label)
}
const vault=DUNGEONS[7], [entry,exit]=vault.gates
function travel(g,gate){
  Object.assign(g.hero,{x:gate.x,z:gate.z})
  assert(g.dungeonGate(gate))
  Object.assign(g.hero,nearestGrid(g.hero,gate.toX,gate.toZ,false))
  realm.syncActors()
}
for(const g of [a,b])qualifyDungeon(g,vault)
travel(a,entry)
travel(b,entry)
assert.notEqual(a.run,b.run)
assert(!a.actors.includes(b.hero))
assert(!a.dungeonGate({...exit}))
const cache=vault.gates.find(p=>p.name==='Ledger cache')
Object.assign(a.hero,{x:cache.x,z:cache.z})
assert(!a.dungeonGate(cache))
assert(!a.run.cache)
const {x,z}=rail
assert(!dungeonLine(x,z-2,x,z+2))
assert(dungeonSight(x,z-2,x,z+2))
const boss=nearestGrid(a.hero,magistrate.x,magistrate.z,false)
const start=nearestGrid(a.hero,entry.toX,entry.toZ,false)
const route=pathTo(start.x,start.z,boss.x,boss.z)
assert(route.length&&route.at(-1).x===boss.x&&route.at(-1).z===boss.z,'Vault boss route')
travel(a,exit)
assert(!a.run&&b.run)
const stairDungeon=DUNGEONS[4], stair=stairDungeon.gates.find(p=>p.kind==='stair'&&p.nextFloor>p.floor)
const party=new Set([a.hero.id,b.hero.id,'third'])
travel(b,exit)
qualifyDungeon(realm.join('third','Third'),stairDungeon)
for(const id of party)realm.social.parties.set(id,party)
travel(a,stairDungeon.gates[0])
Object.assign(a.hero,{x:stair.x,z:stair.z})
assert(!a.dungeonGate(stair),'unearned stair access')
const enemy=a.run.monsters.find(m=>m.kind==='Boss')
Object.assign(enemy,{hp:1,foe:a.hero.id,x:enemy.x+1})
a.hero.hp=0
realm.dungeons.tick(.05)
assert.equal(enemy.x,enemy.home.x)
assert.equal(enemy.hp,enemy.maxHp)
assert(!a.dungeonGate(stairDungeon.gates[1]),'dead party member cannot use exit')
const exits=MINE_GATES.filter(g=>g.id.startsWith('mine-out'))
assert.equal(new Set(exits.map(g=>mineComponent(g.x,g.z))).size,4)
assert.equal(pathTo(exits[0].x,exits[0].z,exits.at(-1).x,exits.at(-1).z).length,0)
console.log('Gate landings',GATES.length,'Vault boss steps',route.length,'isolated parties and mine networks passed')
