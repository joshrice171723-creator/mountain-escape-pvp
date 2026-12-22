import assert from 'node:assert/strict'
import {Game} from './game.js'
import {Realm} from './realm.js'
import {advanceMine} from './mine-life.js'
import {meleeContact,shotClear} from './combat-grid.js'
import {mineWalkable} from './mines.js'

for(const g of [new Game(),new Realm(null,()=>false,{encounters:true}).join('test','Scout')]){
  const h=g.hero,events=[]
  g.emit=(type,a,event)=>{if(type==='attack')events.push(event)}
  g.queueHit=()=>{}
  const roster=g.rivals.filter(a=>a.mineSlot)
  assert.equal(roster.length,556)
  const rails=roster.filter(a=>a.card.rail&&a.id.endsWith('-1'))
  assert.equal(rails.length,62)
  for(const source of rails){
    const a={...source,foe:h.id}
    const [x,z]=a.card.pull[0]
    Object.assign(h,{x,z})
    assert.ok(shotClear(h,a,6))
    for(let tick=1;tick<=9;tick++){
      g.worldTick=tick
      advanceMine(g,a,.6)
      assert.ok(!meleeContact(a,h)&&!a.warning&&!a.mineWarning,a.id)
      assert.equal(events.length,0,a.id)
    }
    assert.notDeepEqual([a.x,a.z],[source.x,source.z],a.id)
  }
  for(const a of roster){
    const tile=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>({x:a.x+x,z:a.z+z}))
      .find(p=>mineWalkable(p.x,p.z)&&meleeContact(a,p))
    assert.ok(tile,a.id)
    Object.assign(h,tile)
    a.foe=h.id
    g.worldTick=1
    events.length=0
    advanceMine(g,a,.6)
    if(a.card.kind==='Silver'){
      assert.ok(a.warning?.circles.length,a.id)
      continue
    }
    assert.ok(!a.warning&&!a.mineWarning,a.id)
    assert.equal(events.length,1,a.id)
    assert.equal(events[0].style,a.card.style,a.id)
    assert.ok(!events[0].special)
    if(a.style==='melee'){
      assert.equal(events[0].flight,0)
      Object.assign(h,{x:a.x+2,z:a.z})
      g.worldTick=10
      a.cd=0
      advanceMine(g,a,.6)
      assert.equal(events.length,1,a.id)
      assert.ok(!a.warning&&!a.mineWarning,a.id)
    }
  }
  console.log(roster.length,'mine actors checked')
}

