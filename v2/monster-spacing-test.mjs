import assert from 'node:assert/strict'
import {Game} from './game.js'
import {Realm} from './realm.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
for(const online of [false,true]){
  const realm=online?new Realm():null
  const g=realm?realm.join('p1','Ari'):new Game({server:true})
  const h=g.hero
  const pack=['wolf','wolf','golem','wyrm'].map(species=>g.rivals.find(a=>a.species===species&&!a.boss&&!a.dragonType&&!a.dormant))
  pack[1]=g.rivals.find(a=>a.species==='wolf'&&a!==pack[0]&&!a.dormant)
  const point={x:-10,z:-17}
  Object.assign(h,point)
  for(const a of pack)Object.assign(a,point,{home:{...point},foe:h.id,cd:10,think:10,returning:false,retreat:0,root:0})
  const sim=realm?.sim??g
  sim.rivals=pack
  if(realm)realm.syncActors()
  else g.actors=[h,...pack]
  for(let i=0;i<40;i++)realm?realm.step(.05):g.tick(.05)
  assert.equal(distance(h,point),0)
  for(const [i,a] of pack.entries()){
    const d=distance(a,h)
    assert.ok(d>=[1.59,1.59,1.99,2.79][i],`${online} ${a.species} distance ${d}`)
    for(const b of pack.slice(0,i))assert.ok(distance(a,b)>1.2)
  }
}
{
 const realm=new Realm(),g=realm.join('p1','Ari'),h=g.hero
 Object.assign(h,{x:-10,z:-17})
 const npc=realm.sim.rivals.find(a=>!a.species&&!a.dormant&&!a.merchant)
 assert.ok(npc)
 Object.assign(npc,{x:h.x,z:h.z,foe:h.id,root:0,hp:50})
 const ally={...npc,foe:null}
 const player={...npc,player:true}
 for(let i=0;i<12;i++)g.spaceMonsters(.05,[npc,ally,player])
 assert.ok(distance(h,npc)>=1.59)
 assert.equal(distance(h,ally),0)
 assert.equal(distance(h,player),0)
}
