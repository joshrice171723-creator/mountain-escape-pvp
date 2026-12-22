import assert from 'node:assert/strict'
import {Game} from './game.js'
import {Realm} from './realm.js'
import {shortcuts,pilotWet} from './pilot-ground.js'
import {shortcutLanding,linkTicks,gridLinks} from './grid-links.js'
import {logSuccess,buildBalanceLog} from './pond-log.js'
import {agilityThreshold} from './district-agility.js'

const realm=new Realm(null,()=>false,{iceMembers:new Set(['p1','p2'])})
realm.sim.rivals=[]
const solo=new Game({server:true,shared:false})
const online=realm.join('p1','Runner')
const observer=realm.join('p2','Watcher')
let trials=0
for(const r of shortcuts){
  assert.equal(logSuccess(r.level-1,r.level),0)
  assert.equal(logSuccess(r.level,r.level),70)
  assert.equal(logSuccess(r.level+15,r.level),85)
  assert.equal(logSuccess(r.level+30,r.level),100)
  assert.equal(logSuccess(99,r.level),100)
  assert.equal(gridLinks.filter(l=>l.id===r.id||l.id===r.id+':return').length,2)
  const beams=[]
  buildBalanceLog(r.travel_XZY,(...args)=>beams.push(args))
  assert(beams.every(row=>row.flat().every(Number.isFinite)))
  assert.equal(beams[0][2],.43)
  for(const g of [solo,online])for(const reverse of [false,true]){
    const landings=r.shortcut_XZY.map(p=>shortcutLanding(...p))
    const [start,end]=reverse?landings.reverse():landings
    if(g===solo){g.iceMember=true;g.actors=[g.hero];g.rivals=[]}
    const h=g.hero
    Object.assign(h,start,{upper:false,dead:0,root:0})
    Object.assign(observer.hero,start)
    g.agilityLevel=r.level-1
    g.agilityXP=agilityThreshold(g.agilityLevel)
    assert(!g.useShortcut(r.id))
    for(const [level,roll,fall] of [[r.level,.699,false],[r.level,.70,true],[r.level+15,.84,false],[r.level+15,.85,true],[99,.999,false]]){
      Object.assign(h,start,{hp:100,maxHp:100,hurt:0})
      g.agilityLevel=level
      g.agilityXP=agilityThreshold(level)
      assert(g.useShortcut(r.id),r.id+' start')
      assert(!g.useShortcut(r.id))
      let ticks=0,splashes=0
      const random=Math.random
      try{
        Math.random=()=>roll
        while(g.shortcut&&ticks++<20){
          g.tick(.6,false)
          if(!g.shortcut)break
          assert(Number.isFinite(h.shortcutY))
          if(h.logPose==='fall'){
            splashes++
            assert.equal(h.hp,90)
            assert(pilotWet(h.x,h.z),r.id+' fell on land')
            const saved=g.character().hero
            assert.equal(saved.logPose,undefined)
            assert.equal(saved.shortcutY,undefined)
            assert.equal(saved.hp,90)
            assert.equal(saved.x,start.x)
            assert.equal(saved.z,start.z)
          }else assert.equal(h.logPose,'balance')
          if(g===online&&ticks===2){
            const seen=realm.snapshot('p2').rivals.find(a=>a.id==='p1')
            assert.equal(seen?.logPose,'balance')
          }
        }
      }finally{Math.random=random}
      assert(!g.shortcut)
      assert.equal(splashes,Number(fall),r.id+' fall count')
      assert.equal(h.hp,fall?90:100)
      assert.equal(h.logPose,undefined)
      assert.equal(h.shortcutY,undefined)
      const dst=fall?start:end
      assert.deepEqual([h.x,h.z],[dst.x,dst.z])
      if(!fall)assert.equal(ticks,linkTicks(r.action_s))
      trials++
    }
  }
}
console.log(trials,'Solo and Realm log attempts passed across',shortcuts.length,'ponds')


