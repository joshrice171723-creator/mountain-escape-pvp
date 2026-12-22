import assert from 'node:assert/strict'
import {Game,ITEMS,SPELLS} from './game.js'
const g=new Game({server:true}),h=g.hero
const equip=(weapon,armor)=>{
  h.equipped={weapon,...(armor?{armor}:{})}
  g.stats()
  return g.combatStats()
}
const dagger=equip('dagger1')
assert.equal(dagger.type,'stab')
assert.equal(dagger.rawSpeed,1.45)
assert.equal(dagger.speed,1.2)
const great=equip('greatSword1')
assert.equal(great.rawSpeed,2.8)
assert.equal(great.speed,3)
const sword=equip('sword1','plate1')
assert.equal(sword.type,'slash')
assert.equal(sword.rawSpeed,1.95)
assert.equal(sword.speed,3*.6)
assert(sword.weight>dagger.weight)
assert(sword.resistances.slash>sword.resistances.crush)
assert(sword.resistances.stab>sword.resistances.magic)
g.levels.attack=40
const aim=g.combatStats()
assert(aim.accuracy>sword.accuracy)
assert.equal(aim.maxHit,sword.maxHit)
g.levels.strength=40
assert(g.combatStats().maxHit>aim.maxHit)
assert.equal(g.combatStats().accuracy,aim.accuracy)
assert.equal(equip('slateHammer').type,'crush')
g.levels.attack=g.levels.strength=1
// Style counters depend on actual gear and distance.
for(const [weapon,type] of [['sword1','slash'],['bow1','ranged'],['staff1','magic']]){
  equip(weapon)
  if(weapon==='staff1')assert(g.setStyle('magic'))
  const base=g.combatStats({style:'melee'}),weak=g.combatStats({style:'ranged'})
  const guard=g.combatStats({resistances:{[type]:100}})
  assert.equal(base.accuracy,weak.accuracy)
  assert.equal(base.maxHit,guard.maxHit)
  assert(guard.accuracy<base.accuracy)
}
equip('sword1')
assert(g.setStance('accurate'))
const precise=g.combatStats()
assert(g.setStance('aggressive'))
assert(g.combatStats().accuracy<precise.accuracy)
assert.equal(g.combatStats().maxHit,precise.maxHit) // same low-level breakpoint
h.gearPower=23
assert(g.combatStats().maxHit>precise.maxHit)
h.gearPower=0
assert(g.combatStats({stance:'defensive'}).accuracy<g.combatStats({stance:'balanced'}).accuracy)
assert.equal(g.setStance('bad'),false)
h.bag=['food','attackPotion']
h.hp=1
h.cd=.5
assert(g.eat())
assert.equal(h.cd,2.4)
assert.equal(h.mealDelay,1.8)
const before=g.combatStats().accuracy
assert(g.use(0))
assert(g.combatStats().accuracy>before)
const saved=g.readCharacter(g.character())
assert.equal(saved.hero.boosts.attack,300)
assert.equal(saved.hero.stance,'aggressive')
g.tickActor(h,300)
assert.equal(g.combatStats().accuracy,before)
g.levels.magic=99
for(const id of ['mend','recall']){
  h.cd=0
  h.bag=Object.entries(SPELLS[id].cost).flatMap(([key,n])=>Array(n).fill(key))
  h.z=-10
  assert(g.setSpell(id))
  assert.equal(h.bag.length,0)
  assert.equal(g.spell,'spark')
}
assert.equal(h.hp,10)
assert(h.z>0)
g.combatModifiers=()=>({damage:2,speed:.5,accuracy:.5})
assert.equal(g.combatStats().rawSpeed,.975)
assert.equal(g.combatStats().speed,1.2)
assert.equal(g.combatStats().accuracy,before/2)
assert(Object.values(ITEMS).filter(i=>i.slot==='weapon').every(i=>i.type&&i.stats['Seconds per hit']>0))
console.log('Combat calculator, stances, triangle, timers, spells and save checks passed')
const battle=new Game({server:true}),caster=battle.hero,target=battle.rivals[0]
battle.levels.magic=99;battle.iceMember=true
caster.equipped={weapon:'staff1'}
battle.stats()
battle.worldTick=1
Object.assign(caster,{x:53.5,z:-257.5})
Object.assign(target,{x:52.5,z:-257.5,maxHp:500,hp:500,level:caster.level})
const random=Math.random
try{
  Math.random=()=>.1
  for(const id of ['blight','weaken','glacier']){
    caster.bag=Object.entries(SPELLS[id].cost).flatMap(([key,n])=>Array(n).fill(key))
    // Inject three separate launches at the same boundary to isolate impact timing.
    caster.cd=0
    delete caster.attackTick
    assert(battle.setSpell(id))
    battle.fight(caster,target,.6)
    assert.equal(caster.bag.length,0)
  }
}finally{Math.random=random}
assert.equal(battle.pendingStrikes.length,3)
assert(!target.root&&!target.weaken&&!target.poison)
assert(battle.pendingStrikes.every(shot=>shot.dueTick===2))
battle.worldTick++
battle.tickStrikes(.6)
assert.equal(battle.pendingStrikes.length,0)
// Root counts down before movement. Impact plus five blocked movement ticks.
assert.equal(target.root,6*.6)
assert.equal(target.weaken,10)
assert.equal(target.poison,24)
const hp=target.hp
for(let i=1;i<=5;i++){
  battle.tickActor(target,.6)
  assert(target.root>0)
  if(i<5)assert.equal(target.hp,hp)
}
assert.equal(target.hp,hp-9) // 1.8% of this 500 HP test target
battle.tickActor(target,.6)
assert.equal(target.root,0)
assert.equal(battle.xp,0)
console.log('Poison, weaken, freeze, rune costs and kill-only XP passed')
import {MATERIALS} from './equipment.js'
assert.deepEqual(MATERIALS.map(m=>m.level),[1,5,10,20,30,40,50,60,70,80,90,99])
for(const {tier,level} of MATERIALS){
  for(const [id,time] of Object.entries({sword:1.95,shortSword:1.75,dagger:1.45,greatSword:2.8,greataxe:2.9,hatchet:2.1})){
    const item=ITEMS[id+tier]
    assert.equal(item.requirement.level,level)
    assert.equal(item.stats['Seconds per hit'],time)
  }
  assert.equal(ITEMS['hatchet'+tier].twoHanded,false)
  for(const id of ['shield','squareShield','roundShield']){
    const shield=ITEMS[id+tier]
    assert.equal(shield.slot,'shield')
    assert.equal(shield.requirement.level,level)
    assert.equal(shield.icon.split(':')[0],id)
  }
  const axe=ITEMS['greataxe'+tier]
  assert.equal(axe.type,'slash')
  assert.equal(axe.twoHanded,true)
  if(level>=60)assert.equal(axe.special.kind,'greataxe')
  assert.equal(g.shopItems.includes('greataxe'+tier),g.shopItems.includes('greatSword'+tier))
  const r=ITEMS['plate'+tier].resistances
  assert(r.slash>r.crush&&r.slash>r.magic)
}
for(const it of Object.values(ITEMS).filter(it=>it.slot==='weapon'&&it.style==='melee')){
  for(const kind of ['stab','slash','crush']){
    const bonus=it.stats[kind+' accuracy']
    assert(Number.isFinite(bonus))
    if(kind!==it.type)assert(bonus<=it.stats[it.type+' accuracy'])
  }
}
const testGame=new Game({server:true})
testGame.hero.equipped={weapon:'dagger1'}
testGame.stats()
const initial=testGame.combatStats()
assert.equal(initial.accuracyBonus,ITEMS.dagger1.stats['stab accuracy'])
assert.equal(initial.dps,initial.accuracy*(initial.minHit+initial.maxHit)/2/initial.speed)
console.log('All material levels, melee speeds, accuracy bonuses and plate protections passed')

