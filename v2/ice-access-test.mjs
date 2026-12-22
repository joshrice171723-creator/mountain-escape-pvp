import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {GLIDER} from './glider.js'
import {ICE_GATES,ICE_PASSES,ICE_WALL_Z,ICE_CORRIDOR,ICE_GATE_HALF} from './ice-gates.js'
import {iceAccess} from './ice-access.js'
import {nearestGrid} from './navigation.js'

assert.equal(ICE_GATES.length,1)
assert.equal(ICE_PASSES.length,0)
const [gate]=ICE_GATES,wall=ICE_WALL_Z,end=ICE_CORRIDOR.at(-1)[1]
const realm=new Realm(null,g=>g.hero.id==='p3',{iceMembers:new Set(['p2'])})
for(const [id,member] of [['p1',false],['p2',true],['p3',true]]){
  const g=realm.join(id,'Traveler'),h=g.hero
  assert.equal(g.iceMember,member)
  assert.throws(()=>{g.iceMember=!member},TypeError)
  h.iceMember=true
  Object.assign(h,{x:gate,z:wall+1})
  realm.vesper.gateUntil=Date.now()-1
  assert.equal(iceAccess(g,gate,wall,true),false)
  realm.vesper.gateUntil=Date.now()+60000
  assert.equal(iceAccess(g,gate,wall,true),member)
  assert.equal(iceAccess(g,gate,end-1,true),false)
  assert.equal(iceAccess(g,gate,wall),false)
  assert.equal(iceAccess(g,-178,-952),false)
  assert.equal(iceAccess(g,-178,-952,'ownerMap'),id==='p3')
  for(const x of [-425,-213,277,198,425,gate-ICE_GATE_HALF-1,gate+ICE_GATE_HALF+1]){
    h.x=x
    assert.equal(iceAccess(g,x,wall,true),false)
  }
  Object.assign(h,{x:gate,z:wall})
  realm.vesper.gateUntil=0
  assert.equal(iceAccess(g,gate,wall+1,true),true)
  if(member){
    for(let z=wall;z>=end;z--){
      h.z=z
      assert.equal(iceAccess(g,gate,z-1,true),true)
      assert.equal(iceAccess(g,gate,z+1,true),true)
      assert.equal(iceAccess(g,gate+ICE_GATE_HALF+1,z,true),false)
      assert.equal(iceAccess(g,gate,end-20),false)
    }
    h.z=end-1
    assert.equal(iceAccess(g,gate,end,true),true)
    assert.equal(iceAccess(g,gate+1,end-1,true),true)
  }
  Object.assign(h,{x:GLIDER.x,z:GLIDER.z})
  assert(g.glide('frost'))
  g.finishShortcut(true)
  assert(h.z>wall)
}
Object.assign(realm.players.get('p2').hero,{x:-178,z:-952})
const profile=realm.profile('p2')
profile.iceMember=profile.hero.iceMember=profile.hero.immortal=true
const guest=realm.join('p4','Traveler',profile)
assert.equal(guest.iceMember,false)
assert.ok(guest.hero.z>0)
realm.leave('p2')
const rejoined=realm.join('p2','Traveler',profile).hero
assert.deepEqual({x:rejoined.x,z:rejoined.z},nearestGrid(rejoined,-178,-952))
console.log('Central ice gate, timer, sentry corridor, retreat, owner, flight and saved access passed')
