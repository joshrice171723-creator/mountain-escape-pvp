import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Realm} from './realm.js'
import {DUNGEONS} from './dungeons.js'
import {tickEncounters} from './dungeon-ai.js'
import {advanceMine} from './mine-life.js'
import {dungeonPoint,minePoint} from './underground-map-patrol.mjs'

const records=JSON.parse(readFileSync('dungeon-patrol-results.json'))
const maxTick=Math.max(...records.flatMap(f=>f.modes.realm.routes.map(r=>r.repeat)))
const realm=new Realm(null,()=>false,{encounters:true}),g=realm.join('map-probe','Scout')
let samples=0,movers=0,pairs=0
function check(a,p,t){
  assert.deepEqual([a.x,a.z],p,a.id+' tick '+t)
  samples++
}
for(const a of g.rivals.filter(a=>a.mineSlot&&a.lead)){
  movers++
  for(let t=0;t<=maxTick;t++){
    g.worldTick=t
    if(t){g.tickActor(a,.6);advanceMine(g,a,.6)}
    check(a,minePoint(a.card,t),t)
  }
}
assert.equal(movers,70)
for(const f of records){
  const r=realm.dungeons.createRun(DUNGEONS[f.index],null,new Set([g.hero.id]),'map-'+f.index)
  const {routes,staging}=f.modes.realm
  assert.deepEqual(routes,f.modes.solo.routes)
  const actors=r.monsters.filter(a=>a.floor===f.floor)
  const patrols=routes.map(p=>[actors.find(a=>a.encounterId+'-'+a.slot===p.id),p])
  movers+=patrols.length
  pairs+=patrols.filter(([a])=>a.kind==='Patrol').length
  g.run=r
  g.actors=[g.hero,...r.monsters]
  g.rivals=r.monsters
  Object.assign(g.hero,{x:staging[0],z:staging[1],hp:5000,maxHp:5000})
  for(let t=0;t<=maxTick;t++){
    g.worldTick=r.tick=t
    if(t){
      for(const a of actors)g.tickActor(a,.6)
      tickEncounters(r,new Map([[f.floor,[g]]]),.6)
    }
    for(const [a,p] of patrols)check(a,dungeonPoint(p,t),t)
  }
}
assert.equal(movers,269)
assert.equal(pairs,12)
console.log({movers,pairs:pairs/2,maxTick,samples})
