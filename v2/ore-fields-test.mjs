import {assertApproach} from './mining-approach.mjs'
import assert from 'node:assert/strict'
import {extraRocks} from './ore-fields.js'
import {miningNodes} from './mining.js'
import {walkable,pathTo,clearLine} from './navigation.js'
import {pilotTrees,pilotWet,laneAt} from './pilot-ground.js'
import {requiredLevel} from './district-high-gates.js'
import {inRift} from './rift-clearance.js'
import {inPrison} from './prison-site.js'
import {insideIce} from './ice-access.js'

const originalIDs=['west','east','oldWest','oldEast','coalWest','coalEast','grottoWest','grottoEast']
const original=miningNodes.filter(n=>originalIDs.includes(n.id))
assert.equal(original.length,8)
const rocks=extraRocks.map(([id,x,z,ore,level])=>({id,x,z,ore,level}))
const all=[...original,...rocks]
assert.equal(new Set(all.map(n=>n.id)).size,all.length)
assert.equal(rocks.length,39)
const zones=[
  ['old',-55,-94,{ironOre:5,coal:4}],
  ['grotto',140,-255,{mithrilOre:4,coal:3}],
  ['dusk',-80,-480,{coal:7,mithrilOre:4,adamantOre:3}],
  ['sun',286,-650,{adamantOre:4,coal:3}],
  ['night',-195,-803,{runiteOre:2}]
]
for(const [prefix,x,z,counts] of zones){
  const actual={}
  for(const r of rocks.filter(r=>r.id.startsWith(prefix))){
    assert(Math.hypot(r.x-x,r.z-z)<16,r.id)
    actual[r.ore]=(actual[r.ore]??0)+1
  }
  assert.deepEqual(actual,counts,prefix)
}
const levels={ironOre:1,coal:5,mithrilOre:20,adamantOre:30,runiteOre:40}
for(const r of rocks){
  const {id,x,z,ore,level}=r
  assert.equal(level,levels[ore],id)
  const nearest=Math.min(...all.filter(n=>n!==r).map(n=>Math.hypot(n.x-x,n.z-z)))
  assert(nearest>=3.5&&nearest<=6,id+' nearest '+nearest)
  assert(walkable(x,z)&&!pilotWet(x,z)&&!laneAt(x,z),id+' terrain')
  assert(!inRift(x,z,17)&&!inPrison(x,z)&&!insideIce(x,z)&&!requiredLevel(x,z),id+' gated')
  assert(!pilotTrees.some(t=>Math.hypot(t.x-x,t.z-z)<2.2),id+' tree')
  assert(Array.from({length:8},(_,i)=>i*Math.PI/4).some(a=>clearLine(x+2*Math.cos(a),z+2*Math.sin(a),x,z)),id+' approach')
  assertApproach(r,process.env.CASTLE_ROUTES==='1')
}
console.log('39 new rocks across 5 fields passed spacing, terrain, mining approach and route checks.')
