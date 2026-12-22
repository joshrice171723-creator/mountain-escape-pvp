import {shortcutLanding,linkTicks} from './grid-links.js'
import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {pilotShortcut} from './pilot-ground.js'

const realm=new Realm()
// Replace roaming actors with a controlled second player for landing tests.
realm.sim.rivals=[]
let g=realm.join('p1','Runner')
const peer=realm.join('p2','Pursuer')
const place=(player,[x,z])=>Object.assign(player.hero,{x,z,upper:false,route:null})
const at=(player,[x,z])=>Math.hypot(player.hero.x-x,player.hero.z-z)<.00001
const pad=p=>{const {x,z}=shortcutLanding(...p);return [x,z]}
const advance=n=>{for(let i=0;i<n;i++)g.tick(.6,false)}
assert.equal(g.agilityLevel,1)
assert(!g.useShortcut('AG06A',99))
assert(!g.useShortcut('AG99A'))
for(const [id,required] of [['AG06A',21],['AG10A',32]]){
  const {route}=pilotShortcut(id,required,false)
  const ticks=linkTicks(route.action_s)
  for(const reverse of [false,true]){
    const [start,end]=(reverse?route.shortcut_XZY.slice().reverse():route.shortcut_XZY).map(pad)
    g.agilityLevel=required
    g.agilityXP=20*(g.agilityLevel-1)**2
    place(g,[start[0]+2.1,start[1]])
    assert(!g.useShortcut(id),'Accepted off-pad entry')
    place(g,start)
    g.agilityLevel=required-1
    g.agilityXP=20*(g.agilityLevel-1)**2
    g.hero.boosts={agility:99}
    assert(!g.useShortcut(id,99),'A boost or extra argument unlocked '+id)
    g.agilityLevel=required
    g.agilityXP=20*(g.agilityLevel-1)**2
    const blocker={x:end[0],z:end[1],hp:10,species:'wolf'}
    g.actors.push(blocker)
    assert(!g.useShortcut(id),'NPC on landing')
    g.actors.pop()
    place(peer,[0,3])
    g.hero.root=1
    assert(!g.useShortcut(id))
    g.hero.root=0
    realm.social.duels.active.set('p1',{})
    assert(!g.useShortcut(id),'Duel entry')
    realm.social.duels.active.delete('p1')
    g.combatTimer=8
    g.agilityHit()
    g.target(peer.hero.id)
    assert.equal(g.targetId,peer.hero.id)
    const incoming={a:peer.hero,b:g.hero}
    realm.sim.pendingStrikes.push(incoming)
    assert(g.useShortcut(id),'Immediate escape with target and pending strike')
    assert.equal(g.targetId,null)
    assert.equal(g.combatTimer,8,'Escape cleared combat')
    assert.equal(realm.sim.pendingStrikes.pop(),incoming,'Escape erased pending strike')
    advance(1)
    g.hero.root=1
    advance(1)
    assert(!g.shortcut&&at(g,start),'Root did not stop travel')
    g.hero.root=0
    for(const level of [required+30,99]){
      place(g,start)
      g.agilityLevel=level
      g.agilityXP=20*(g.agilityLevel-1)**2
      const xp=g.xp
      assert(g.useShortcut(id),id+' entry '+level+' '+g.events.at(-1)?.text)
      assert(at(g,start)&&!g.useShortcut(id),'Instant or duplicate crossing')
      advance(ticks-1)
      assert(g.shortcut&&!at(g,end))
      assert(Number.isFinite(realm.snapshot('p2').rivals.find(a=>a.id==='p1').shortcutY))
      advance(1)
      assert(at(g,end)&&!g.shortcut&&g.hero.shortcutY==null)
      assert.equal(g.xp,xp)
      assert.equal(g.agilityLevel,level)
    }
    place(g,start)
    place(peer,start)
    peer.agilityLevel=required
    peer.agilityXP=20*(peer.agilityLevel-1)**2
    assert(g.useShortcut(id))
    assert(peer.useShortcut(id),'Players can stack on a landing')
    peer.finishShortcut(false)
    advance(2)
    assert(!at(g,start)&&!at(g,end))
    const profile=realm.profile('p1')
    assert(at(profile,start)&&profile.hero.shortcutY==null)
    realm.leave('p1')
    g=realm.join('p1','Runner',profile)
    assert(at(g,start)&&!g.shortcut&&g.agilityLevel===99)
    assert(g.useShortcut(id))
    advance(2)
    g.hero.hp--
    g.emit('damage',g.hero,{amount:1,sourceId:peer.hero.id})
    advance(1)
    assert(g.shortcut&&!at(g,start),'Damage interrupted travel')
    advance(ticks-3)
    assert(at(g,end)&&!g.shortcut&&g.hero.shortcutY==null,'Damage changed arrival')
    place(g,start)
    assert(g.useShortcut(id),'Damage delayed the next escape')
    advance(2)
    g.actors.push(blocker)
    advance(ticks)
    g.actors.pop()
    assert(at(g,start)&&!g.shortcut,'Landing became blocked in transit')
    place(peer,[0,3])
  }
}
const {route}=pilotShortcut('AG10A',32,false)
place(g,pad(route.shortcut_XZY[0]))
assert(g.useShortcut('AG10A'))
advance(2)
g.die(g.hero,peer.hero)
assert(!g.shortcut&&g.hero.hp===0&&at(g,pad(route.shortcut_XZY[0])))
assert(!g.useShortcut('AG10A'))
console.log('AG06A and AG10A both directions passed levels, combat escapes, roots, duels, stacking, damage, reconnect and death')
