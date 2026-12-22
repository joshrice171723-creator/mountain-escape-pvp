import {writeFileSync,mkdirSync} from 'node:fs'
import * as T from 'three'
import {createDungeonFloor} from './dungeon-art.js'
import {narrow,wallCheck,crossing} from './dungeon-pose-contact.mjs'
import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {soloGame} from './solo-profiles.js'
import {DUNGEONS} from './dungeons.js'
import {creatureArt} from './dungeon-creatures.js'
import {gridSize,monsterScale} from './creature-size.js'

import {clearance} from './dungeon-pose-clearance.mjs'
import {patrolRoute} from './dungeon-ai.js'
const poses=new Map()
const round=x=>Math.round(x*1e4)/1e4
function envelope(a,index,mode){
  const scale=monsterScale(a)
  const id=[mode,index,a.name,a.kind,a.form,a.species,gridSize(a),scale].join('/')
  if(poses.has(id))return poses.get(id)
  const m=creatureArt(a,index),root=m.root
  assert(!a.boss&&!a.dragonType&&!['skeleton','giant','knight'].includes(a.form),'Check replacement rig '+a.name)
  root.scale.setScalar(scale)
  let radius=0,highest=0,lowest=Infinity,peak,verts=0
  // The maximum radial distance bounds the entire triangle at every yaw.
  // Use the final visible mesh matrices, including weapon swings and tails.
  for(let i=0;i<24;i++){
    const moving=i>=12,phase=(i%12)*Math.PI/6,attack=[1,.8,.6,.5,.3,0][i%6]
    m.update({...a,time:i*.19,dt:.12,attack,moving,reviewGait:phase,hurt:0,dead:0})
    root.updateMatrixWorld(true)
    root.traverseVisible(o=>{
      if(!o.isMesh)return
      const p=o.geometry.attributes.position,e=o.matrixWorld.elements
      assert(!o.isSkinnedMesh&&!o.isInstancedMesh)
      for(let j=0;j<p.count;j++){
        const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
        const u=e[0]*x+e[4]*y+e[8]*z+e[12],v=e[2]*x+e[6]*y+e[10]*z+e[14]
        const h=e[1]*x+e[5]*y+e[9]*z+e[13]
        highest=Math.max(highest,h);lowest=Math.min(lowest,h)
        const r=u*u+v*v
        if(r>radius){radius=r;peak={i,moving,attack,point:[u,h,v].map(round)}}
      }
      verts+=p.count
    })
  }
  assert(verts>0&&Number.isFinite(radius))
  const value={radius:Math.sqrt(radius),highest,lowest,peak,verts,id}
  poses.set(id,value)
  return value
}
const realm=new Realm(null,()=>false,{iceMembers:new Set(['proof']),fireKeys:new Set(['proof'])})
globalThis.localStorage={getItem:()=>null,setItem:()=>{}}
const solo=soloGame(),client=realm.join('proof','Proof')
solo.save=()=>true;solo.testUnlock=true;client.icefallTime=()=>60000
const floors=[]
for(const d of DUNGEONS){
  for(const g of [solo,client]){
    const gate=d.gates[0]
    Object.assign(g.hero,{x:gate.x,z:gate.z})
    assert(g.dungeonGate(gate),d.name)
    Object.assign(g.hero,{x:gate.toX,z:gate.toZ})
    if(d.index===7){g.run.spawnAlarm();g.run.spawnAlarm()}
  }
  realm.syncActors()
  const packets=new Map()
  for(const a of client.run.monsters)if(!packets.has(a.id)){
    Object.assign(client.hero,a.home)
    for(const b of realm.snapshot('proof',0,true).rivals)if(b.species)packets.set(b.id,b)
  }
  for(const floor of [...new Set(d.tiles.map(t=>t.floor))].sort()){
    const tiles=d.tiles.filter(t=>t.floor===floor),modes={}
    let scene
    for(const [mode,g] of [['Solo',solo],['Realm',client]]){
      const actors=g.run.monsters.filter(a=>a.floor===floor).map(a=>{
        const actor=mode==='Realm'?packets.get(a.id):a
        assert.equal(actor?.name,a.name)
        assert.equal(actor.x,a.x);assert.equal(actor.z,a.z)
        const pose=envelope(actor,d.index,mode)
        return {id:a.encounterId+'#'+a.slot,name:a.name,x:a.x,z:a.z,width:gridSize(actor),pose:pose.id,radius:pose.radius}
      })
      for(const a of actors){
        let nearest=Infinity,other
        for(const b of actors)if(a!==b){
          const gap=Math.hypot(a.x-b.x,a.z-b.z)-a.radius-b.radius
          if(gap<nearest){nearest=gap;other=b}
        }
        a.actorGap=round(nearest);a.neighbor=other?.id
        a.boundaryGap=round(clearance(a,tiles)-a.radius)
      }
      const rigs=g.run.monsters.filter(a=>a.floor===floor).map(a=>mode==='Realm'?packets.get(a.id):a)
      const checks=narrow(d.index,rigs,actors)
      const routes=g.run.monsters.filter(a=>a.floor===floor).map(patrolRoute)
      const turns=[]
      for(const [i,route] of routes.entries()){
        if(!route)continue
        const {path}=route
        const gaps=path.map(p=>round(clearance(p,tiles)-actors[i].radius))
        const record={id:actors[i].id,steps:path.length-1,minWall:Math.min(...gaps),nearest:path[gaps.indexOf(Math.min(...gaps))],checks:[]}
        record.walls=[]
        for(const [step,gap] of gaps.entries()){
          if(gap>=0)continue
          scene??=createDungeonFloor(d,floor,{index:d.index,dark:0x111111,glow:0x00ffee,stone:0x544444,metal:0xab7377,trim:0xcccccc},new T.MeshStandardMaterial())
          const q=path[step-1]??path[1],p=path[step]
          const hits=wallCheck(scene,rigs[i],d.index,actors[i].radius,p,Math.atan2(p.x-q.x,p.z-q.z),!step||step===path.length-1)
          record.walls.push({step,x:p.x,z:p.z,hits})
        }
        for(let step=1;step<path.length-1;step++){
          const p=path[step]
          for(const [j,b] of actors.entries()){
            if(routes[j]||Math.hypot(p.x-b.x,p.z-b.z)>actors[i].radius+b.radius)continue
            const checks=crossing(d.index,rigs[i],rigs[j],p,path[step-1],path[step+1])
            record.checks.push({at:[p.x,p.z],pair:[actors[i].id,b.id],checks})
          }
        }
        // Compare each turnaround against stationary neighbors. Other movers
        // do not share a start time. Test the six side-by-side duos above.
        if(rigs[i].kind!=='Patrol'){
          for(const [p,q] of [[path[0],path[1]],[path.at(-1),path.at(-2)]]){
            const still=rigs.flatMap((_,j)=>routes[j]?[]:[j])
            const mover={...rigs[i],x:p.x,z:p.z,yaw:Math.atan2(p.x-q.x,p.z-q.z)}
            const hits=narrow(d.index,[mover,...still.map(j=>rigs[j])],[actors[i],...still.map(j=>actors[j])],0)
            record.checks.push(...hits.map(c=>({...c,at:[p.x,p.z]})))
          }
        }
        turns.push(record)
      }
      const samples=[...checks,...turns.flatMap(t=>t.checks)].flatMap(c=>c.checks)
      const contacts=samples.filter(s=>s.hits.length).length
      modes[mode]={actors,checks,turns,samples:samples.length,contacts,minWall:Math.min(...actors.map(a=>a.boundaryGap)),minActor:Math.min(...actors.map(a=>a.actorGap))}
    }
    floors.push({index:d.index,name:d.name,floor,modes})
  }
  for(const g of [solo,client]){
    const gate=d.gates[1]
    Object.assign(g.hero,{x:gate.x,z:gate.z})
    assert(g.dungeonGate(gate))
    Object.assign(g.hero,{x:gate.toX,z:gate.toZ})
  }
}
const results=floors.flatMap(f=>Object.values(f.modes))
const totals={floors:floors.length,slots:floors.reduce((n,f)=>n+f.modes.Solo.actors.length,0),modes:2,profiles:poses.size,
  routes:results.reduce((n,m)=>n+m.turns.length,0),samples:results.reduce((n,m)=>n+m.samples,0),contacts:results.reduce((n,m)=>n+m.contacts,0),
  wallCandidates:results.flatMap(m=>m.turns.flatMap(t=>t.walls)).length,
  wallHits:results.flatMap(m=>m.turns.flatMap(t=>t.walls)).filter(w=>w.hits.length).length,
  minWall:Math.min(...results.map(m=>m.minWall)),minRouteWall:Math.min(...results.flatMap(m=>m.turns.map(t=>t.minWall)))}
mkdirSync('../audit',{recursive:true})
writeFileSync('../audit/dungeon-poses.json',JSON.stringify({scope:'24 sampled walking and stationary attack frames with all yaw angles. Negative radial actor gaps only select pairs. Check triangle intersections at spawn, close attacks and sampled turns. Check all patrol nodes against walk boundaries including cover. No dynamic pursuit simulation.',totals,floors,profiles:[...poses.values()]},null,2))
console.log(totals)
assert.equal(totals.floors,19)
assert.equal(totals.slots,780)
assert(totals.minWall>=0)
assert.equal(totals.contacts,0)
assert.equal(totals.wallHits,0)
