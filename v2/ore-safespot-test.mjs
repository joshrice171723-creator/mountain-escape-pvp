import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {Game} from './game.js'
import {gridSweep} from './navigation.js'
import {meleeContact,shotClear} from './combat-grid.js'
import {restoreOreTimers,miningState} from './mining.js'

let seed=73
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
for(const mode of ['Solo','Realm']){
  for(const depleted of [false,true]){
    const g=mode==='Solo'?new Game():new Realm(null,()=>false,{encounters:true}).join('test','Scout')
    g.save=()=>{}
    const h=g.hero
    g.levels.ranged=65
    h.equipped={weapon:'bow1'}
    h.quiver={id:'arrow',n:1000}
    g.stats()
    h.hp=h.maxHp
    g.worldTick=0
    // Move ordinary melee spider to the Old West iron seam in memory only.
    const spiders=g.rivals.filter(a=>a.density?.wallSite)
    const a=spiders[0],i=g.rivals.indexOf(a)
    const home={x:-58.5,z:-91.5}
    Object.assign(a,home,{home,foe:h.id})
    Object.assign(h,{x:-54.5,z:-91.5,aggro:{},cd:0})
    assert.equal(a.style,'melee')
    if(depleted)restoreOreTimers(g.resourceRealm??g,{oldWest:Date.now()+8000})
    const spent=()=>miningState(g).nodes.find(n=>n.id==='oldWest').seconds>0
    assert.equal(spent(),depleted)
    assert(gridSweep(h,h.x,h.z,h.x,h.z)&&gridSweep(a,a.x,a.z,a.x,a.z))
    const tick=()=>{
      g.worldTick++
      g.tickActor(h,.6)
      g.tickActor(a,.6)
      g.tickStrikes(.6)
    }
    const start=a.hp
    let shots=0
    for(let t=0;t<10&&a.hp>0;t++){
      const hp=h.hp
      tick()
      if(!a.hp)break
      assert(shotClear(h,a,6))
      const before=g.pendingStrikes.length
      // Exercise legal contact across the rock independently of accuracy luck.
      const random=Math.random
      try{Math.random=()=>.1;g.fight(h,a,.6,true)}finally{Math.random=random}
      if(g.pendingStrikes.length>before){
        assert.equal(g.pendingStrikes.at(-1).style,'ranged')
        shots++
      }
      g.bot(a,i,.6)
      assert.equal(a.foe,h.id)
      assert(!meleeContact(a,h))
      assert(h.hp>=hp)
      assert(a.x<=-57.5&&!a.returning)
      assert.equal(a.z,-91.5)
    }
    assert.equal(spent(),depleted)
    assert(a.hp<start&&shots>=2)
    assert.equal(a.x,-57.5)
    const damage=start-a.hp
    assert(a.hp>0)
    // A single open step north exposes the archer to a flank.
    assert(gridSweep(h,h.x,h.z,h.x,-90.5))
    h.z=-90.5
    let flank=0
    while(!meleeContact(a,h)&&flank++<12){
      tick()
      const {x,z}=a
      g.bot(a,i,.6)
      assert(gridSweep(a,x,z,a.x,a.z))
    }
    assert(meleeContact(a,h))
    console.log({mode,depleted,shots,damage,flank})
  }
}
