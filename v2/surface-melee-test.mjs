import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {monsterProfile} from './monster-ranges.js'
import {standardReach} from './equipment.js'
import {lowCover} from './district-cover.js'
import {nearestGrid} from './navigation.js'
import {extent,meleeContact,shotClear} from './combat-grid.js'

const realm=new Realm(null,()=>false,{encounters:true})
const g=realm.join('surface-check','surface-check'),h=g.hero
const ordinary=g.rivals.filter(a=>a.species&&!a.mineSlot&&!a.dormant&&!a.boss&&!a.dragonType&&!a.eliteTier&&!a.encounterId)
const melee=new Map()
for(const a of ordinary){
  assert.equal(a.style,monsterProfile(a).style,a.name)
  if(a.style!=='melee')continue
  assert.equal(standardReach(a),1,a.name)
  melee.set(a.name,a)
}
assert(melee.size)
const hits=[]
g.queueHit=hit=>hits.push(hit)
g.worldTick=1
for(const source of melee.values()){
  const a={...source,x:350.5+extent(source),z:-463.5-extent(source),cd:0,foe:h.id}
  // Each trial starts a separate single-combat engagement.
  Object.assign(h,{aggro:{},x:350.5,z:-462.5})
  const n=hits.length
  g.fight(a,h,.05,true)
  assert.equal(hits.length,n+1,a.name)
  const hit=hits.at(-1)
  assert.equal(hit.style,'melee')
  assert(!hit.special&&!hit.spell&&!hit.remaining&&!a.warning&&!a.eliteWarning,a.name)
}
for(const {name,x,z,halfX,halfZ} of lowCover){
  const east=halfX>halfZ
  const point=d=>nearestGrid(null,x+(east?0:d),z+(east?d:0))
  const a={...melee.values().next().value,...point(-.77),gridFootprint:1,cd:0,foe:h.id}
  Object.assign(h,point(.77),{aggro:{}})
  assert(shotClear(h,a,6)&&!meleeContact(a,h),name)
  const n=hits.length
  g.fight(a,h,.05,true)
  assert.equal(hits.length,n,name)
  assert(!a.warning&&!a.eliteWarning,name)
}
assert.equal(g.pendingStrikes.length,0)
console.log({ordinary:ordinary.length,meleeTypes:melee.size,walls:lowCover.length})
