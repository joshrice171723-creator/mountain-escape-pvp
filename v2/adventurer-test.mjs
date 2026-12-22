import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {walkable} from './navigation.js'
const r=new Realm(),g=r.join('p1','Guest')
assert.equal(g.adventurers.length,9)
assert.equal(g.travelers.length,6)
const moved=new Set(),worked=new Set(),resumed=new Set()
for(let i=0;i<1200;i++){
  r.sim.travelTick(.05)
  for(const a of g.adventurers){
    assert.ok(walkable(a.x,a.z),a.name)
    if(a.moving){
      moved.add(a.id)
      if(worked.has(a.id))resumed.add(a.id)
    }
    if(a.skillPose){
      assert.equal(a.moving,false)
      assert.equal(a.skillPose.action,a.role==='Prospector'?'mine':'cut')
      assert.ok(Math.hypot(a.x-a.skillPose.x,a.z-a.skillPose.z)<1.2)
      if(!worked.has(a.id)){
        Object.assign(g.hero,{x:a.x,z:a.z})
        const peer=r.snapshot('p1').adventurers.find(b=>a.id===b.id)
        assert.ok(peer.adventurer&&!peer.player&&!peer.merchant)
        assert.deepEqual(peer.skillPose,a.skillPose)
        assert.equal(peer.equipped.weapon,a.equipped.weapon)
        g.visitTraveler(a.id)
        assert.ok(!g.goal)
      }
      worked.add(a.id)
    }
  }
}
assert.equal(moved.size,9)
assert.equal(resumed.size,6)
assert.equal(r.players.size,1)
console.log('Adventurer tests passed')
