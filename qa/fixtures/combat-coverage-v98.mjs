import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {Game,ITEMS} from './game.js'
import {Realm} from './realm.js'
import {xpForLevel,levelForXP,skillProgress,validBuild} from './progression.js'
import {jewelryEffects} from './jewelry.js'
import {PACK_SIZE} from './pack-size.js'

// Optional evidence directory. Use the game's item IDs, since material tiers are not ordered by level.
const gear=Object.fromEntries(Object.entries(ITEMS).filter(([,it])=>
  !['raw','food','potion','bones'].includes(it.slot)).map(([id,it])=>[id,{
    ...it,...(it.family?{effects:jewelryEffects({[it.slot]:id})}:{})
  }]))
const thresholds=Array.from({length:99},(_,i)=>{
  const level=i+1,xp=xpForLevel(level)
  assert.equal(levelForXP(xp),level)
  if(i){
    assert.equal(levelForXP(xp-1),i)
    assert.equal(skillProgress(xp*12-1).level,i)
  }
  assert.equal(skillProgress(xp*12).level,level)
  return {level,xp}
})
assert.equal(xpForLevel(99),1303444)
assert.equal(levelForXP(1303445),99)

const storage=new Map()
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}
const realm=new Realm()
realm.join('p1','Test')
const samples=[],failures=[]
function check(mode,name,actual,expected){
  try{assert.deepEqual(actual,expected)}
  catch{failures.push({mode,name,actual,expected})}
}
function train(g,level){
  for(const key of Object.keys(g.levels)){
    g.levels[key]=key==='hitpoints'?Math.max(10,level):level
    g.skillXP[key]=xpForLevel(g.levels[key])*12
  }
  g.stats()
  assert(validBuild(g))
}
for(const [mode,g] of [['Solo',new Game()],['Realm',realm.players.get('p1')]]){
  const h=g.hero
  h.bag=['vitalityRing']
  assert(g.use(0))
  check(mode,'wear',[h.hp,h.maxHp],[10,10])
  check(mode,'food bonus',g.mealHealing(7),8)
  g.stats()
  h.hp=h.maxHp
  const profile=structuredClone(g.character())
  profile.hero.id='hero'
  if(mode==='Realm')realm.join('p2','Return',profile)
  const restored=mode==='Realm'?realm.players.get('p2'):new Game()
  if(mode==='Solo')assert(restored.restoreCharacter(profile))
  check(mode,'restore equipped',[restored.hero.hp,restored.hero.maxHp],[10,10])
  profile.hero.hp=99999
  assert(restored.restoreCharacter(profile))
  assert(restored.hero.hp<=restored.hero.maxHp)
  assert(g.unequip('ring'))
  check(mode,'remove',[h.hp,h.maxHp],[10,10])
  g.stats()
  check(mode,'ordinary meal',g.mealHealing(7),7)
  assert(g.use(h.bag.indexOf('vitalityRing')))
  h.hp=0
  g.respawn()
  check(mode,'respawn with ring',[h.hp,h.maxHp],[10,10])
  assert(g.unequip('ring'))

  // V98: equal trained skills, balanced stance, zero armour and prayer, legacy arrows, basic spell.
  h.bag=['arrow']
  h.stance='balanced'
  for(const tier of [1,3,10,12])for(const family of ['sword','bow','staff']){
    const id=family+tier,w=ITEMS[id],level=w.requirement.level
    train(g,level)
    h.bag.push(id)
    assert(g.use(g.bag.length-1))
    if(family==='staff'){
      assert(g.setStyle('magic'))
      assert(g.setSpell('spark'))
    }
    assert.equal(h.style,w.style)
    const neutral={beastSkill:level,beastMagic:level,defence:0,stance:'balanced'}
    const result=g.combatStats(neutral)
    assert.equal(result.weakness,'',id)
    assert.equal(result.matchedBonus,0,id)
    assert.equal(result.openingGain,0,id)
    assert.equal(result.stance,'balanced',id)
    const seconds=w.stats['Seconds per hit'],speed=Math.round(seconds/.6)*.6
    // Independent expectations: no active prayer or temporary skill boosts.
    const prayer=0,n=Math.floor(level)
    const prayed=n+Math.max(prayer===5?1:0,Math.floor(n*prayer/100))
    const effective=prayed+9,defenceLevel=n+9
    const ranged=family==='bow',magic=family==='staff'
    const ammoBonus=ranged?Math.min(w.ammoCap,7):0
    const strengthBonus=(w.launcherPower??w.stats.Power??0)+ammoBonus
    const powerLevel=prayed+8+(family==='sword'?1:0)
    const spellPercent=(w.stats['Spell damage %']||0)+prayer
    const maxHit=magic?Math.max(1,Math.floor(2*(100+spellPercent)/100)):
      Math.max(1,Math.floor((powerLevel*(64+strengthBonus)+320)/640))
    const type=magic?'magic':ranged?'ranged':w.type||'crush'
    const accuracyBonus=w.stats[type+' accuracy']??w.stats.Accuracy??0
    const attackRoll=effective*Math.max(0,64+accuracyBonus)
    const defenceRoll=defenceLevel*64
    const accuracy=attackRoll>defenceRoll?1-(defenceRoll+2)/(2*(attackRoll+1)):
      attackRoll/(2*(defenceRoll+1))
    assert.equal(result.ammoId,ranged?'arrow':null,id)
    assert.equal(result.ammoBonus,ammoBonus,id)
    assert.equal(result.normalHit,maxHit,id)
    assert.equal(result.attackRoll,attackRoll,id)
    assert.equal(result.defenceRoll,defenceRoll,id)
    if(magic)assert.equal(result.spellPercent,spellPercent,id)
    else assert.equal(result.strengthBonus,strengthBonus,id)
    const dps=accuracy*(maxHit/2+1/(maxHit+1))/speed
    assert.equal(result.maxHit,maxHit,id)
    assert.equal(result.speed,speed,id)
    assert(Math.abs(result.accuracy-accuracy)<1e-10,id)
    assert(Math.abs(result.dps-dps)<1e-10,id)
    samples.push({mode,id,level,...result})
  }
  assert(g.unequip('weapon'))
  train(g,65)
  h.bag=['staff1','craftedBook4']
  assert(g.use(0)&&g.setStyle('magic'))
  const target={beastSkill:65},base=g.combatStats(target)
  h.boosts={magic:240}
  assert(!g.use(0))
  assert.deepEqual(g.bag,['craftedBook4'])
  assert(g.combatStats(target).accuracy>base.accuracy)
  train(g,70)
  assert(g.use(0))
  train(g,65)
  assert(h.inactive.includes('shield'))
  h.bag=Array(PACK_SIZE).fill('food')
  g.tickActor(h,240)
  assert(h.inactive?.includes('shield'))
  assert.equal(h.equipped.shield,'craftedBook4')
  assert.equal(h.bag.length,PACK_SIZE)
  const after=g.combatStats(target)
  check(mode,'expired magic boost, full bag',[after.accuracy,after.maxHit],[base.accuracy,base.maxHit])
}
const summary={items:Object.keys(gear).length,thresholds:thresholds.length,samples:samples.length,failures}
if(process.argv[2])writeFileSync(process.argv[2]+'/coverage.json',JSON.stringify({summary,gear,thresholds,samples},null,2))
console.log(JSON.stringify(summary))
assert.equal(failures.length,0)
