import {qualifyDungeon} from './dungeon-test-player.mjs'
import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {DUNGEONS,dungeonPath,dungeonLine,dungeonWalkable} from './dungeons.js'
for(const d of DUNGEONS){
  for(const p of [...d.spawns,...d.gates.slice(1)]){
    assert(dungeonWalkable(p.x,p.z),d.name+' '+p.name)
    let a=d.points.find(q=>q.floor===p.floor&&['Portal','Stair'].includes(q.kind))
    if(p.site==='Ac'||p.site==='return'){
      assert.equal(dungeonPath(a.x,a.z,p.x,p.z).length,0,'The concealed panel must block ordinary routes.')
      const panel=d.gates.find(q=>q.site==='Ab')
      a={x:panel.toX,z:panel.toZ}
    }
    const route=dungeonPath(a.x,a.z,p.x,p.z)
    assert(route.length,d.name+' '+(p.name??p.label))
    for(const b of route){assert(dungeonLine(a.x,a.z,b.x,b.z),d.name);a=b}
  }
  assert.equal(d.gates[1].toX,d.gates[0].x)
  assert.equal(d.gates[1].toZ,d.gates[0].z+2)
}
const r=new Realm(),d=DUNGEONS[2]
const [a,b,c,e,f]=['a','b','c','e','f'].map(id=>r.join(id,id))
for(const g of [a,b,c,e,f])qualifyDungeon(g,d)
for(const party of [new Set(['a','b']),new Set(['c','e'])])for(const id of party)r.social.parties.set(id,party)
function travel(g,p){
  Object.assign(g.hero,{x:p.x,z:p.z})
  assert(g.dungeonGate(p))
  Object.assign(g.hero,{x:p.toX,z:p.toZ,returnGate:p.kind==='entry'?p.id:undefined})
  r.syncActors()
}
for(const g of [a,b,c,e,f])travel(g,d.gates[0])
assert.equal(a.run,b.run)
assert.notEqual(a.run,c.run)
assert.notEqual(a.run,f.run)
assert(!a.rivals.includes(c.hero))
assert(!a.canFight(b.hero))
assert(!a.rivals.some(a=>a.rosterId))
assert.notEqual(a.loot,c.loot)
assert.notEqual(a.run.monsters[0],c.run.monsters[0])
r.step(.2)
const profile=r.profile('a'),run=a.run
r.leave('a')
const back=r.join('a','a',profile)
assert.equal(back.run?.key,run.key)
back.teleportTo()
assert.equal(back.hero.x,d.entry.x)
travel(back,d.gates[1])
assert(!back.run)
assert.equal(back.loot,r.sim.loot)
console.log('Dungeon routes, isolation, reconnect and return passed',DUNGEONS.reduce((n,d)=>n+d.spawns.length,0))
