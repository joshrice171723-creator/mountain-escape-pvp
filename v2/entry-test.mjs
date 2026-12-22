import {qualifyDungeon} from './dungeon-test-player.mjs'
import assert from 'node:assert/strict'
import {DUNGEONS,dungeonLine,dungeonWalkable,dungeonPath,dungeonSight} from './dungeons.js'
import {nearestGrid} from './navigation.js'
import {STEP} from './gameplay-clock.js'
import {roomLinks} from './entry-layout.js'

globalThis.document={documentElement:{dataset:{mode:'solo'}}}
globalThis.location={search:'?profile=dev'}
globalThis.localStorage={getItem:()=>null,setItem:()=>{}}
const {soloGame}=await import('./solo-profiles.js')
const {Realm}=await import('./realm.js');const members=new Set(['id0','id1','id2','id3','id4']);const realm=new Realm(null,()=>false,{iceMembers:members,fireKeys:members})
const party=Array.from({length:5},(_,i)=>realm.join('id'+i,'Tester'+i))
let points=0
for(const d of DUNGEONS){
  location.hash='#'+roomLinks[d.index]
  const g=soloGame()
  assert.equal(g.run?.d?.index,d.index)
  const team=party.slice(0,d.min)
  for(const a of team)qualifyDungeon(a,d)
  const ids=new Set(team.map(a=>a.hero.id))
  for(const a of team){
    a.icefallTime=()=>60
    realm.social.parties.set(a.hero.id,ids)
    assert(a.dungeonGate(d.gates[0]),d.name)
    Object.assign(a.hero,{x:d.gates[0].toX,z:d.gates[0].toZ})
    assert.equal(a.run,team[0].run)
  }
  realm.syncActors()
  const {x,z}=g.hero
  assert(dungeonWalkable(x,z))
  if(d.room){
    const r=d.room
    // One floor click from the far side of every arch must lead into
    // this hall. Re-clicking must not start a circuit of the entire floor.
    for(const [dx,dz] of [[0,-37],[34,r.eastZ],...(r.west?[[-35,8]]:[])]){
      const h=g.hero,tx=r.x+(d.index===2?-11:0),tz=r.z+(d.index===2?-5:13)
      const tile=nearestGrid(h,tx,tz)
      assert(tile&&Math.hypot(tx-tile.x,tz-tile.z)<=Math.SQRT1_2,d.name+' target blocked')
      Object.assign(h,nearestGrid(h,r.x+dx,r.z+dz),{route:null})
      assert(dungeonWalkable(h.x,h.z))
      g.walk(tx,tz)
      for(let i=0;i<320&&Math.hypot(h.x-tile.x,h.z-tile.z)>.05;i++){
        if(i===9)g.walk(tx,tz)
        const a=h.x,b=h.z
        g.worldTick=(g.worldTick??0)+1
        g.step(h,g.goal,0,STEP)
        let previous={x:a,z:b}
        for(const tile of h.tileTrail){
          assert(dungeonLine(previous.x,previous.z,tile.x,tile.z),d.name+' invalid movement')
          previous=tile
        }
        assert.deepEqual(previous,{x:h.x,z:h.z},d.name+' unreported step')
        assert(Math.abs(h.x-r.x)<=35.5&&Math.abs(h.z-r.z)<=37.5,d.name+' ran away from doorway')
      }
      assert(Math.hypot(h.x-tile.x,h.z-tile.z)<.06,d.name+' did not arrive')
    }
    Object.assign(g.hero,{x,z,route:null})
    if(d.index===0||d.index===3){
      const [a,b,c,e,ok]=d.index===0?[-8,-6,8,-6,false]:[-10,0,13,0,true]
      assert(!dungeonLine(r.x+a,r.z+b,r.x+c,r.z+e))
      assert.equal(dungeonSight(r.x+a,r.z+b,r.x+c,r.z+e),ok)
      assert.equal(g.canPageTarget({x:r.x+a,z:r.z+b},{x:r.x+c,z:r.z+e}),ok)
    }
    assert(!dungeonWalkable(r.x+r.cx,r.z+r.cz))
    for(const [a,b] of [...r.pillars,...r.lamps,...r.cover])assert(!dungeonWalkable(r.x+a,r.z+b))
    for(const t of d.tiles.filter(t=>t.hall)){
      assert(dungeonPath(x,z,t.x,t.z).length,d.name+' disconnected floor '+(t.x-r.x)+','+(t.z-r.z))
    }
    for(const [u,v] of [[0,-30],[0,21],[0,15],[26,r.eastZ],...(r.west?[[-26,8]]:[])]){
      const path=dungeonPath(x,z,r.x+u,r.z+v)
      assert(path.length,d.name)
      let last={x,z}
      for(const p of path){assert(dungeonLine(last.x,last.z,p.x,p.z),d.name);last=p}
      assert(Math.hypot(last.x-r.x-u,last.z-r.z-v)<.01);points++
    }
    g.walk(x,z+3)
    for(let i=0;i<8&&g.goal;i++){
      g.worldTick=(g.worldTick??0)+1
      g.tick(STEP,false)
    }
    assert(g.hero.z>z,d.name)
  }
  for(const a of team){assert(a.dungeonGate(d.gates[1]));Object.assign(a.hero,{x:0,z:2.7})}
}
console.log('Solo links and realm sessions',DUNGEONS.length,'route targets',points)




