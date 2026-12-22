import assert from 'node:assert/strict'
import {Game,SKILLS,SPELLS} from './game.js'
import {Realm} from './realm.js'
import {xpForLevel} from './progression.js'
import {beginRound,endRound,STEP} from './gameplay-clock.js'

globalThis.localStorage={getItem:()=>null,setItem(){},removeItem(){}}
const original=Math.random
function setup(mode){
  const r=mode==='Realm'?new Realm():null
  const g=r?r.join('p1','Caster'):new Game(),owner=r?r.join('p2','Target'):g
  const a=g.hero,b=r?owner.hero:g.rivals.find(v=>v.id==='r95')
  const games=[...new Set([g,owner])]
  for(const game of games){
    for(const key in SKILLS){
      game.levels[key]=80
      game.skillXP[key]=xpForLevel(80)*12
    }
    game.stats()
    game.hero.hp=game.hero.maxHp
  }
  Object.assign(a,{x:5.5,z:-80.5})
  Object.assign(b,{x:7.5,z:-80.5})
  assert(g.actors.includes(b))
  a.bag=['staff1',...['rune','fireRune','voidRune'].flatMap(k=>Array(60).fill(k))]
  assert(g.use(0))
  let tick=0
  const direct=[],poison=[]
  function step(cast){
    beginRound(games,++tick)
    g.tickActor(a,STEP)
    owner.tickActor(b,STEP)
    if(cast){
      assert(g.setSpell(cast))
      g.fight(a,b,STEP)
    }
    endRound(games)
    for(const e of owner.events)if(e.actorId===b.id&&e.type==='damage'){
      assert(e.amount>0)
      if(e.style==='magic')direct.push(tick)
      else{
        assert.equal(e.amount,3)
        poison.push(tick)
      }
    }
    for(const game of games)game.events.length=0
  }
  return {g,owner,b,step,direct,poison}
}
try{
  for(const mode of ['Solo','Realm'])for(const id of ['venom','blight']){
    const {step,b,direct,poison}=setup(mode)
    // Use real cooldowns, projectiles, spell costs and damage with controlled successful rolls.
    Math.random=()=>.1
    const last=12,expiry=last+SPELLS[id].poison/STEP
    for(let i=1;i<=expiry;i++){
      step(i<last?id:null)
      if(i===last)assert.equal(b.poison,SPELLS[id].poison)
      if(i===expiry-1)assert(b.poison>0)
    }
    Math.random=original
    assert.deepEqual(direct,[2,4,6,8,10,12])
    assert.equal(b.poison,0)
    const expected=[]
    for(let i=7;i<=expiry;i+=5)expected.push(i)
    assert.deepEqual(poison,expected,mode+' '+id)
  }
  // A refresh between pulses extends expiry without adding a partial final hit.
  const pair=setup('Solo')
  Math.random=()=>.1
  pair.step('venom');pair.step();pair.step('venom');pair.step()
  for(let i=0;i<20;i++)pair.step()
  assert.deepEqual(pair.direct,[2,4])
  assert.deepEqual(pair.poison,[7,12,17,22])
  assert.equal(pair.b.poison,0)
  Math.random=original

  // The shorter spell cannot shorten Blight. A cure must discard the old pulse.
  const {owner,b,step,direct,poison}=setup('Realm')
  Math.random=()=>.1
  step('blight');step();step('venom');step()
  assert(Math.abs(b.poison-22.8)<1e-8)
  assert(owner.use(b.bag.push('antidote')-1))
  assert.equal(b.poison,0)
  step('venom');step()
  for(let i=0;i<20;i++)step()
  assert.deepEqual(direct,[2,4,6])
  assert.deepEqual(poison,[11,16,21,26])
  assert.equal(b.poison,0)
}finally{Math.random=original}

// Committed contacts isolate spider poison from attack timing and grid positions.
const g=new Game(),h=g.hero
const spider=g.rivals.find(a=>a.form==='spider'&&a.biome==='pine')
Object.assign(h,{x:5.5,z:-80.5,hp:30})
const bite=()=>g.queueHit({a:spider,b:h,style:'melee',rolled:1})
const tick=n=>{for(let i=0;i<n;i++)g.tickActor(h,STEP)}
bite()
assert.equal(h.poison,6)
tick(3);bite();tick(2)
assert.equal(h.hp,25)
assert(Math.abs(h.poison-3)<1e-8)
h.hp=2
tick(5)
assert.equal(h.hp,1)
assert.equal(h.poison,0)
h.hp=30
bite()
const afterBite=h.hp
h.immortal=true
tick(5)
assert.equal(h.hp,afterBite)
h.immortal=false
Object.assign(h,{x:g.merchant.x,z:g.merchant.z})
assert(g.inTown)
tick(5)
assert.equal(h.hp,afterBite)
assert.equal(h.poison,0)
console.log('Solo PvE and Realm PvP poison cadence, expiry, antidote, spider and protection checks passed.')
