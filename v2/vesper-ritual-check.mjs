import assert from 'node:assert/strict'
import {iceAccess} from './ice-access.js'
export function ritual(game,dragon,step){
  const prison=game.prison,m=prison.mages,h=game.hero
  Object.assign(h,{x:-12.5,z:-848.5})
  assert(!prison.allowed(h,dragon))
  assert(!iceAccess(game,-13,-865,true))
  prison.start(h,m[2])
  assert.equal(prison.phase,'mages')
  assert.equal(m.filter(a=>a.foe===h.id).length,4)
  const last=m[prison.channel]
  assert(!prison.allowed(h,last))
  game.resolveStrike({a:h,b:last,rolled:999,style:'magic'})
  game.trapDamage(h,last,999)
  assert.equal(last.hp,last.maxHp)
  last.hp=0
  game.die(last,h)
  assert.equal(last.hp,last.maxHp)
  assert.equal(prison.living(),31)
  for(const a of m)if(a!==last)game.die(a,h)
  assert.equal(prison.phase,'break')
  assert(prison.sealed())
  const fire=game.events.find(e=>e.execution)
  assert.deepEqual([fire.impactX,fire.impactZ,fire.flight,fire.targetId],[last.x,last.z,.6,last.id])
  step()
  assert(!prison.sealed())
  assert.equal(prison.living(),0)
  assert(!prison.allowed(h,dragon))
  for(let i=0;i<4;i++)step()
  assert.equal(prison.phase,'ice')
  assert.equal(prison.living(),31)
  assert(m.every(a=>a.form==='iceMage'&&a.hp===a.maxHp))
  assert(prison.allowed(h,dragon))
}
