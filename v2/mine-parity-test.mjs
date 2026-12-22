// Isolated cross-mode placement evidence. Scene inspection and patrol grading
// belong to the corresponding scene and movement reviews.
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {Realm} from './realm.js'
import {soloGame} from './solo-profiles.js'
import {mineZones} from './mine-cards.js'
import {MINE_GATES,mineWalkable,mineClearance,mineComponent,mineLine} from './mines.js'
import {stands} from './mine-stands.mjs'
import {shaftOres} from './shaft-ores.js'
import {shotClear,meleeContact} from './combat-grid.js'
import {advanceMine,mineDeath,mineTimers} from './mine-life.js'
import {miningCommand,tickMining,oreTimers,restoreOreTimers} from './mining.js'
import {pathTo,gridSweep} from './navigation.js'
import {GATES} from './instances.js'

const captured=new Date().toISOString(),storage=new Map()
globalThis.localStorage={getItem:key=>storage.get(key)??null,setItem:(key,v)=>storage.set(key,v)}
let now=Date.now()
Date.now=()=>now
const summary={captured,scope:'Private engine fixtures. Solo storage and Realm world, character and resource round trips. No art score or live server measurements.',mines:[]}
const point=([x,z])=>({x,z})
const xy=a=>[a.x,a.z]
const distance=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]))
const slot=(c,i=0)=>'mine-'+c.card+'-'+(i+1)
const index=g=>new Map(g.rivals.filter(a=>a.mineSlot).map(a=>[a.mineSlot,a]))
const makeRealm=state=>new Realm(state,()=>false,{encounters:true})
let realm=makeRealm(),solo=soloGame(),first=realm.join('p1','Scout'),second=realm.join('p2','Miner')
const expected=[100,126,156,174]
function compare(after){
  const [s,a,b]=[solo,first,second].map(index)
  for(const roster of [s,a,b])assert.equal(roster.size,556)
  for(const [i,z] of mineZones.entries()){
    const sample=z.groups[0].pts[0],component=mineComponent(...sample),homes=new Set()
    assert.notEqual(component,null)
    Object.assign(first.hero,point(sample))
    const map=realm.snapshot(first.hero.id,0,true)
    const markers=new Map([...map.rivals.map(a=>[a.id,xy(a)]),...map.distant.map(([id,,x,z])=>[id,[x,z]])])
    const rows=[]
    for(const c of z.groups)for(const [j,p] of c.pts.entries()){
      const id=slot(c,j),soloActor=s.get(id),shared=a.get(id)
      assert.equal(shared,b.get(id),id)
      assert.deepEqual(markers.get(id),p,'Map '+id)
      assert(!homes.has(p.join(',')),id)
      homes.add(p.join(','))
      for(const actor of [shared,soloActor]){
        assert.equal(actor.mineZone,z.id,id)
        assert.equal(actor.name,c.name,id)
        assert.equal(actor.level,c.level,id)
        assert.equal(actor.card.card,c.card,id)
        assert.deepEqual(xy(actor.home),p,id)
        assert.deepEqual(xy(actor),p,id)
        assert.equal(mineComponent(...p),component,id)
        assert(mineWalkable(...p)&&gridSweep(actor,...p,...p),id)
      }
      assert.equal(shared.maxHp,soloActor.maxHp,id)
      assert.equal(shared.hp,soloActor.hp,id)
      assert.equal(shared.lead,soloActor.lead,id)
      rows.push([id,...p])
    }
    assert.equal(homes.size,expected[i])
    if(after){
      assert.deepEqual(rows,summary.mines[i].homes)
      summary.mines[i].afterReload={matchingSlots:rows.length,matchingMapMarkers:rows.length}
      continue
    }
    const gates=MINE_GATES.filter(g=>g.id.startsWith('mine-out')&&mineComponent(g.x,g.z)===component)
    assert.equal(gates.length,[2,2,2,1][i])
    const shaft=gates.map(g=>{
      const arrival=MINE_GATES.find(p=>p.id===g.id.replace('out','in'))
      assert(GATES.includes(g)&&GATES.includes(arrival))
      assert(mineWalkable(arrival.toX,arrival.toZ))
      assert.equal(mineComponent(arrival.toX,arrival.toZ),component)
      const clearance=Math.min(...rows.map(([,x,z])=>distance([x,z],[arrival.toX,arrival.toZ])))
      assert(clearance>1,g.name)
      return {id:g.id,exit:xy(g),landing:[arrival.toX,arrival.toZ],nearestEnemy:clearance}
    })
    const cover=[]
    for(const c of z.groups.filter(c=>c.rail)){
      const [from,to]=c.pull,[x,z]=c.screen
      for(const [g,roster] of [[solo,s],[first,a]]){
        Object.assign(g.hero,point(from))
        assert(shotClear(g.hero,roster.get(slot(c)),6),c.card)
        assert(!meleeContact(g.hero,roster.get(slot(c))),c.card)
        assert(!shotClear({x:x-1,z},{x:x+1,z},3),c.card)
        assert(c.rail.every(p=>!mineWalkable(...p)),c.card)
      }
      const retreat=pathTo(...from,...to)
      assert(retreat.length&&retreat.at(-1).x===to[0]&&retreat.at(-1).z===to[1],c.card)
      cover.push({group:c.card,shotFrom:from,target:c.pts[0],rail:c.rail,solid:c.screen,retreat:to,steps:retreat.length})
    }
    const ore=stands.filter(([node])=>node[0]===z.id.at(-1)).map(([node,p,stand])=>{
      const row=shaftOres.find(([,x,z])=>p[0]===x&&p[1]===z)
      assert(row&&mineWalkable(...stand)&&mineLine(...p,...stand),node)
      assert.equal(mineComponent(...stand),component,node)
      const near=rows.filter(([,x,z])=>distance([x,z],p)<=3).map(([id])=>id)
      return {node,id:row[0],p,stand,near}
    })
    const defended=ore.filter(o=>o.near.length).length
    const wandered=z.groups.filter(c=>c.wanderer).map(c=>({group:c.card,route:c.route}))
    summary.mines.push({id:z.id,name:z.name,component,shaft,homes:rows,groups:z.groups.length,matchingMapMarkers:rows.length,
      footClearance:rows.filter(([,x,z])=>mineClearance(x,z,.5)).length,ore,defended,cover,wanderers:wandered})
  }
}
compare(false)
for(const [i,z] of mineZones.entries()){
  const record=summary.mines[i],c=z.groups[0],id=slot(c)
  const [s,a]=[solo,first].map(g=>index(g).get(id))
  for(const [g,m] of [[solo,s],[first,a]]){
    Object.assign(g.hero,point(c.pull[0]))
    assert(g.canFight(m),id)
    g.die(m,g.hero)
    assert.equal(m.hp,0)
    assert(m.mineUntil>now)
  }
  assert.equal(a.mineUntil,s.mineUntil)
  assert.equal(index(second).get(id).hp,0)
  Object.assign(second.hero,point(c.pull[1]))
  assert(!first.canFight(second.hero))
  const rock=record.ore.find(o=>!o.near.length)
  assert(rock)
  for(const g of [solo,first,second]){
    Object.assign(g.hero,point(rock.stand),{moving:false})
    g.mineXP=13034431
    g.combatTimer=0
    assert(miningCommand(g,'mine',rock.id),g.miningStatus)
  }
  const before=[solo.bag.length,first.bag.length,second.bag.length]
  for(const g of [solo,first,second])tickMining(g,10,()=>0)
  assert.deepEqual([solo.bag.length,first.bag.length,second.bag.length].map((n,j)=>n-before[j]),[1,1,0])
  record.restartProbe={enemy:id,deathAt:now,returnAt:a.mineUntil,deposit:rock.node,oreReadyAt:oreTimers(realm)[rock.id],sharedOreAwards:[1,0]}
}
// Give every slot a host-generated death deadline. This isolates respawn
// placement from the random item rolls exercised by the four real kills.
for(const g of [solo,first])for(const actor of index(g).values())if(actor.hp){
  actor.hp=0
  mineDeath(actor)
}
assert(solo.save(),solo.saveIssue)
const copy=v=>JSON.parse(JSON.stringify(v))
const profiles=['p1','p2'].map(id=>copy(realm.profile(id))),world=copy(realm.world()),ore=copy(oreTimers(realm))
assert.equal(Object.keys(world.mineTimers).length,556)
assert.equal(Object.keys(ore).length,4)
solo=soloGame()
realm=makeRealm(world)
restoreOreTimers(realm,ore)
first=realm.join('p1','Scout',profiles[0])
second=realm.join('p2','Miner',profiles[1])
assert.deepEqual(oreTimers(solo),ore)
assert.deepEqual(oreTimers(realm),ore)
assert.deepEqual(mineTimers(solo.rivals),world.mineTimers)
assert.deepEqual(mineTimers(first.rivals),world.mineTimers)
compare(true)
now=Math.max(...Object.values(world.mineTimers))+1
for(const record of summary.mines){
  for(const g of [solo,first]){
    const actor=index(g).get(record.restartProbe.enemy)
    Object.assign(g.hero,actor.home)
    g.worldTick=(g.worldTick??0)+1
    advanceMine(g,actor,.6)
    assert.equal(actor.hp,0)
    Object.assign(g.hero,point(actor.card.pull[0]))
    g.worldTick=(g.worldTick??0)+1
    advanceMine(g,actor,.6)
    assert.equal(actor.hp,actor.maxHp,actor.id)
    assert.deepEqual(xy(actor),xy(actor.home))
  }
  record.restartProbe.occupiedBlocked=true
  record.restartProbe.vacatedRespawn=true
}
// A fresh occupancy board must accept every remaining home in both modes.
for(const game of [solo,first,second])Object.assign(game.hero,{x:.5,z:2.5})
for(const g of [solo,first]){
  g.worldTick=(g.worldTick??0)+1
  for(const a of index(g).values()){
    if(!a.hp)advanceMine(g,a,.6)
    assert.equal(a.hp,a.maxHp,a.id)
    assert.deepEqual(xy(a),xy(a.home),a.id)
  }
  assert.equal(Object.keys(mineTimers(g.rivals)).length,0)
}
compare(true)
for(const row of summary.mines){
  row.afterReload.matchingRespawns=row.homes.length
  row.afterReload.blockedWhileOccupied=true
  row.afterReload.allDeadlinesPersisted=true
  row.afterReload.mapRecheckedAfterRespawn=true
}
const output=new URL('../audit/',import.meta.url)
mkdirSync(output,{recursive:true})
writeFileSync(new URL('mine-parity.json',output),JSON.stringify(summary,null,2)+'\n')
console.table(summary.mines.map(r=>({zone:r.id,spawns:r.homes.length,markers:r.matchingMapMarkers,cover:r.cover.length,
  deposits:r.ore.length,defended:r.defended,wanderers:r.wanderers.length,reloaded:r.afterReload.matchingSlots})))
