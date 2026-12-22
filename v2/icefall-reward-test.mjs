import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {bindIcefallRewards} from './icefall-reward.mjs'
import {Realm} from './realm.js'
import {iceAccess} from './ice-access.js'
const db=new DatabaseSync(':memory:')
function start(){
  const r=new Realm(null,()=>false,{iceMembers:new Set(['p1','p2','p4'])})
  bindIcefallRewards(db,r)
  for(const id of ['p1','p2','p3','p4']){
    const g=r.join(id,id)
    Object.assign(g.hero,{x:0,z:-1319,fireKey:true})
    assert.throws(()=>{g.fireKey=true})
  }
  return r
}
let r=start()
const party=['p1','p2','p2','p3']
const at={x:355,z:-1267}
const drop=r.finishIcefall('one',party,at)
assert.equal(r.sim.loot.filter(p=>p.fireKeyDrop).length,1)
assert.equal(r.fireKeys.size,0)
assert.equal(r.finishIcefall('one',party,at),null)
const [a,b,guest,outside]=[...r.players.values()]
drop.ttl=20
assert(!outside.takeAll(drop.id)&&!guest.takeAll(drop.id))
assert(!r.claimKey(a,drop))
Object.assign(a.hero,at,{x:360})
Object.assign(b.hero,at)
assert(a.takeAll(drop.id)&&b.takeAll(drop.id))
a.tick(.05,false)
assert(!a.fireKey)
b.tick(.05,false)
assert(b.fireKey)
assert.equal(a.pickUp(drop,{all:true}),false)
assert(!r.sim.loot.includes(drop))
assert.equal(r.fireKeys.size,1)
r=start()
for(const [id,g] of r.players){
  assert.equal(iceAccess(g,0,-1321,true),id==='p2')
  assert.equal(g.fireKey,id==='p2')
  assert(!g.bag.includes('fireKey'))
  g.hero.x=15
  assert(!iceAccess(g,15,-1321,true))
  assert(!iceAccess(g,0,-1321))
}
assert.equal(r.finishIcefall('one',party,at),null)
const again=r.finishIcefall('two',party,at)
assert(!r.players.get('p2').takeAll(again.id))
assert.equal(r.finishIcefall('three',['p2'],at),null)
assert(!r.fireKeys.has('p3')&&!r.fireKeys.has('p4'))
db.close()
console.log('First eligible pickup, party privacy, persistence, duplicate runs and gate checks passed')
