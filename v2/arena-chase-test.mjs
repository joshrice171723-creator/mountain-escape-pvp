import assert from 'node:assert/strict'
import {STEP,TICK_MS} from './gameplay-clock.js'
import {Realm} from './realm.js'
import {clearLine,clearShot,walkable} from './navigation.js'

const realm=new Realm(),social=realm.social
const shooter=realm.join('archer','Archer'),fighter=realm.join('fighter','Fighter')
const a=shooter.hero,b=fighter.hero
Object.assign(a,{x:0,z:81})
Object.assign(b,{x:1,z:81})
assert(social.command(shooter,['duel',b.id,{style:'any'}]))
assert(social.command(fighter,['acceptDuel',a.id,social.snapshot(b.id).duel.id]))
const now=Date.now
let time=shooter.duelRules().startsAt
Date.now=()=>time
try{
  social.tick()
  assert.equal(shooter.targetId,null)
  shooter.target(b.id)
  fighter.target(null)
  a.equipped.weapon='bow1'
  a.bag.push('arrow')
  shooter.stats()
  Object.assign(a,{x:3,z:194})
  Object.assign(b,{x:-3,z:194,autoRetaliate:true})
  assert.equal(a.style,'ranged')
  assert.equal(b.style,'melee')
  assert(!clearLine(a.x,a.z,b.x,b.z)&&clearShot(a.x,a.z,b.x,b.z))
  const attacked=id=>fighter.events.some(e=>e.type==='attack'&&e.actorId===id&&e.targetId===(id===a.id?b.id:a.id))
  function step(){
    const {x,z}=b
    time+=TICK_MS
    realm.step(STEP)
    assert(walkable(b.x,b.z)&&clearLine(x,z,b.x,b.z))
  }
  step()
  assert(attacked(a.id))
  assert.equal(fighter.targetId,a.id)
  shooter.walk(6,194)
  for(let i=0;i<7;i++){
    step()
    assert.equal(fighter.targetId,a.id)
  }
  assert(a.x>3&&Math.abs(b.z-194)>0.1)
  fighter.walk(-5,194)
  shooter.target(b.id)
  a.cd=0
  fighter.events.length=0
  step()
  assert(attacked(a.id))
  assert.equal(fighter.targetId,null)
  shooter.target(null)
  for(let i=0;i<60&&fighter.goal;i++)step()
  assert.equal(fighter.goal,null)
  assert.equal(fighter.targetId,null)
  shooter.target(b.id)
  a.cd=0
  for(let i=0;i<60&&!fighter.targetId;i++)step()
  assert.equal(fighter.targetId,a.id)
  shooter.walk(7,194)
  for(let i=0;i<140&&!attacked(b.id);i++){
    step()
    assert.equal(fighter.targetId,a.id)
  }
  assert(attacked(b.id))
  assert(a.x>6&&Math.hypot(a.x-b.x,a.z-b.z)<=1.8&&clearLine(a.x,a.z,b.x,b.z))
}finally{Date.now=now}
console.log('Duel retaliation, moving pursuit around low cover, walk override and melee contact passed')

