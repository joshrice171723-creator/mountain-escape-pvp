import assert from 'node:assert/strict'
import {gridCenter} from './navigation.js'
import {STEP} from './gameplay-clock.js'
import {stairTransfers} from './district-stair-transfer.js'
import {Game} from './game.js'
import data from './district-data.json' with {type:'json'}
import {Realm} from './realm.js'
import {towers,towerAt} from './district-towers-04.js'
import {towerLevelAt,towerRoute} from './district-stairs.js'

const fresh=()=>Object.assign(new Game({server:true,shared:true}),{iceMember:true})
function step(g,s,manual,goal){
  const h=g.hero,before={x:h.x,z:h.z,y:h.towerY??s.padY}
  g.worldTick=(g.worldTick??0)+1
  g.step(h,goal,0,STEP,manual)
  if(h.towerY!=null)assert(towerLevelAt(h.x,h.z,h.towerY))
  assert(h.tileTrail.length<=(g.running?2:1))
  const center=gridCenter(h,before.x,before.z)
  const distance=before.y===s.padY&&h.towerY==null?
    Math.min(Math.hypot(h.x-before.x,h.z-before.z),Math.max(Math.abs(h.x-center.x),Math.abs(h.z-center.z))):
    Math.hypot(h.x-before.x,h.z-before.z,(h.towerY??s.padY)-before.y)
  assert(distance<=(g.running?2:1)+.001,'Exceeded stair movement budget '+distance)
}
// A manual input chooses a direction. Turn only after reaching the flat landing.
function manualFlight(g,s,route){
  const h=g.hero
  for(let i=1;i<route.length;i++){
    const from=route[i-1],to=route[i]
    const dx=Math.sign(to.x-from.x),dz=Math.sign(to.z-from.z)
    if(dz&&from.y===to.y)continue // The incoming step already reached this flat landing.
    const arrived=()=>Math.abs((h.towerY??s.padY)-to.y)<.001&&
      (dx?Math.abs(h.x-to.x)<=.501:dz*(to.z-h.z)<=.751)
    for(let n=0;n<12&&!arrived();n++)step(g,s,true,{x:h.x+dx,z:h.z+dz})
    assert(arrived(),'Manual stair stalled '+JSON.stringify([h.x,h.z,h.towerY,to]))
  }
}
function travel(g,s,target){
  const h=g.hero,y=target.y??s.padY
  g.walk(target.x,target.z,false,y===s.padY?undefined:y+.08)
  assert(g.goal,'Missing tower destination')
  const goal=g.goal
  for(let tick=0;tick<180;tick++){
    if(Math.hypot(h.x-goal.x,h.z-goal.z)<.05&&Math.abs((h.towerY??s.padY)-y)<.001)return tick
    step(g,s,false,goal)
  }
  assert.fail('Stalled at '+[h.x,h.z,h.towerY]+' approaching '+[goal.x,goal.z,y])
}
assert.equal(towers.length,6)
for(const {s,width,depth,district} of towers) {
  const row=data.districts.find(d=>d.district===district)
  if(row){
    const site=row.survey.construction.structures.find(p=>p.kind==='tower')
    const [w,n,e,b]=site.bounds_XZ
    const inner=[w+site.thickness,n+site.thickness,e-site.thickness,b-site.thickness]
    const actual=[s.xMin,s.zNorth,s.xMin+width,s.zNorth+depth]
    assert(inner.every((v,i)=>Math.abs(v-actual[i])<1e-6),district+' inner footprint')
    assert(Math.abs(site.top_Y-1.2-s.deckY)<1e-6,district+' deck elevation')
  }
  const outer={x:s.xMin+width-.25,z:s.zNorth+depth-.25,y:s.deckY}
  assert.equal(towerAt(outer.x,outer.z)?.district,district)
  assert.equal(towerLevelAt(outer.x+.5,outer.z,s.deckY),null)
  assert.equal(towerLevelAt(outer.x,outer.z+.5,s.deckY),null)
  const route=towerRoute(s),foot=stairTransfers.find(t=>t.s===s).foot
  const deck={x:s.xMax+1,z:s.zSouth+.45,y:s.deckY}
  let normal
  for(const boosted of [false,true]) {
    const g=fresh(),h=g.hero
    g.running=false
    g.ownerMobility=false
    Object.assign(h,foot)
    manualFlight(g,s,route)
    const copy=fresh()
    assert(copy.restoreCharacter(g.character()))
    assert.equal(copy.hero.towerY,s.deckY)
    manualFlight(g,s,route.slice().reverse())
    g.ownerMobility=g.running=boosted
    travel(g,s,foot)
    assert.equal(h.towerY,undefined)
    const duration=travel(g,s,deck)
    if(boosted)assert(duration<normal)
    else normal=duration
    travel(g,s,outer)
    const southDeck={x:s.xMin+.6,z:s.zSouth+.45,y:s.deckY}
    travel(g,s,southDeck)
    travel(g,s,route.at(-1))
    travel(g,s,southDeck)
    travel(g,s,deck)
    // A click below the deck at identical XZ must use the stair return.
    travel(g,s,{x:deck.x,z:deck.z})
    assert.equal(h.towerY,undefined)
    travel(g,s,deck)
    travel(g,s,foot)
    assert.equal(h.towerY,undefined)
    Object.assign(h,{x:deck.x,z:deck.z,towerY:deck.y})
    h.hp=0
    g.respawn()
    assert.equal(h.towerY,undefined)
  }
}
const briar=towers.find(t=>t.district==='Briar Vale').s
const realm=new Realm()
const player=realm.join('p1','Tower')
realm.join('p2','Observer')
Object.assign(player.hero,{x:briar.xMax+1,z:briar.zSouth,towerY:briar.deckY})
const peer=()=>realm.snapshot('p2').rivals.find(a=>a.id==='p1')
assert.equal(peer().towerY,briar.deckY)
const saved=realm.profile('p1')
const restored=fresh()
assert(restored.restoreCharacter(saved))
assert.equal(restored.hero.towerY,briar.deckY)
saved.hero.towerY+=1
assert(restored.restoreCharacter(saved))
assert.equal(restored.hero.towerY,undefined)
player.teleportTo()
assert.equal(peer().towerY,undefined)
console.log('Six towers passed at both speeds, including deck routes, reconnect, respawn and peer heights.')
