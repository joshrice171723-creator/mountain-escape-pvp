// Isolated Solo storage plus actual Realm character import and export.
import assert from 'node:assert/strict'
import {Game,SKILLS,ITEMS} from './game.js'
import {Realm} from './realm.js'
import {START_HP,MAX_XP,xpForLevel,validBuild,rescaleHealth,pvpDeath} from './progression.js'
import {killHealing} from './burial.js'
import {tickPrayer} from './prayers.js'
const store=new Map()
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
const realm=new Realm(null,()=>false,{encounters:true})
const base=new Game({server:true})
const example=structuredClone(base.character())
assert.equal(START_HP,10)
assert.equal(xpForLevel(10),116)
assert.deepEqual([base.hero.hp,base.hero.maxHp,base.trainedLevel('hitpoints')],[10,10,10])
const legacy=(level,hp,extra=0)=>{
  const s=structuredClone(example)
  delete s.healthRules
  s.levels.hitpoints=level+extra;s.skillXP.hitpoints=xpForLevel(level)*12
  s.hero.hp=hp;s.hero.maxHp=45+5*(level+extra)
  if(extra){
    s.allocations=Array(extra).fill('hitpoints')
    s.xp=xpForLevel(extra);s.points=0
  }
  s.stash=['sword3','food','smallBones'];s.bankGold=182
  return s
}
for(const [level,hp,plus,next,actual] of [[1,50,0,10,10],[1,25,0,10,5],[20,72,0,20,10],[20,1,0,20,1],[20,0,0,20,0],[20,145,0,20,20],[1,80,6,16,16],[99,270,0,99,50],[99,640,20,119,119]]){
  const old=legacy(level,hp,plus),copy=structuredClone(old)
  const clean=base.readCharacter(old)
  assert(clean)
  assert(validBuild(clean));assert.deepEqual(old,copy)
  assert.deepEqual([clean.hero.maxHp,clean.hero.hp,clean.levels.hitpoints],[next,actual,next])
  assert.deepEqual(clean.stash,old.stash)
  assert.deepEqual(clean.allocations,old.allocations)
  assert.equal(clean.bankGold,old.bankGold)
  assert.equal(base.readCharacter(clean).hero.hp,actual)
}
assert.equal(rescaleHealth(0,540,99),0)
assert.equal(rescaleHealth(535,540,99),98)
const old=legacy(20,72)
const normal=new Game()
assert(normal.save())
const key=[...store.keys()].find(k=>JSON.parse(store.get(k))?.rivals)
assert(key)
store.set(key,JSON.stringify({...JSON.parse(store.get(key)),...old,healthRules:undefined}))
const solo=new Game(),online=realm.join('import','Return',structuredClone(old))
for(const [mode,g] of [['Solo',solo],['Realm',online]]){
  const h=g.hero
  assert.equal(g.saveIssue,'')
  assert.deepEqual([h.hp,h.maxHp,g.trainedLevel('hitpoints')],[10,20,20])
  assert.equal(g.bankGold,182)
  const save=g.save.bind(g);g.save=()=>true
  g.gainSkill('hitpoints',12*MAX_XP)
  assert.deepEqual([h.hp,h.maxHp,g.trainedLevel('hitpoints')],[89,99,99])
  assert.equal(g.gainSkill('hitpoints',12),undefined)
  const bracket=h.level
  g.xp=MAX_XP;g.points=99
  for(let i=0;i<99;i++){
    g.train('hitpoints')
    assert.deepEqual([h.hp,h.maxHp,h.level,g.trainedLevel('hitpoints')],[90+i,100+i,bracket,99])
  }
  g.train('hitpoints');assert.equal(h.maxHp,198);assert(validBuild(g))
  g.levels.prayer=99;g.skillXP.prayer=12*MAX_XP
  h.bag=['vitalityRing','food','trailBite'];assert(g.use(0))
  assert.equal(h.maxHp,198);assert.equal(h.hp,188)
  assert.equal(g.mealHealing(ITEMS.food.stats.Healing),8)
  g.worldTick=42
  assert(g.eat());assert.equal(h.hp,196)
  assert(g.eat());assert.equal(h.hp,198);assert(!g.eat())
  assert(g.unequip('ring'));assert.equal(h.maxHp,198)
  assert.equal(g.mealHealing(7),7)
  h.hp=188;h.blessing='mend';h.wardCharge=100
  for(let i=0;i<10;i++)tickPrayer(g,h,.6)
  assert.equal(h.hp,189)
  h.hp=0;tickPrayer(g,h,6)
  assert.equal(h.hp,0);assert.equal(h.blessing,null)
  h.hp=117
  g.save=save
  assert(g.save())
  const rejoin=mode==='Solo'?new Game():realm.join('return','Return2',realm.profile('import'))
  assert.equal(rejoin.saveIssue,'')
  assert.deepEqual([rejoin.hero.hp,rejoin.hero.maxHp,rejoin.trainedLevel('hitpoints')],[117,198,99])
  assert.deepEqual(rejoin.allocations,g.allocations)
  assert.deepEqual(rejoin.stash,g.stash)
  assert(validBuild(rejoin))
  const skillXP=structuredClone(g.skillXP)
  const loss=pvpDeath(g,h.maxHp,false,g.skillXP)
  g.stats();assert.equal(loss.loss,990);assert.equal(h.maxHp,197)
  assert.deepEqual(skillXP,g.skillXP);assert(validBuild(g))
  console.log(mode,'legacy 72/145 → 10/20, trained 99, allocated 198, recovered 117/198, one PvP level lost → 197')
}
assert.equal(killHealing(43,20),0)
assert.equal(killHealing(43,80),2)
assert.equal(killHealing(99,500),3)
