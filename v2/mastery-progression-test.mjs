import assert from 'node:assert/strict'
import {Game,actor} from './game.js'
import {Realm} from './realm.js'
import {xpForLevel,earnedPoints,validBuild} from './progression.js'
import {tickMastery} from './mastery.js'
import {beginRound,endRound,STEP} from './gameplay-clock.js'

// Disposable party and XP fixtures. Allocate points and resolve impacts through Game.
globalThis.localStorage={getItem:()=>null,setItem(){},removeItem(){}}
const realm=new Realm()
const results=[]
function build(mode,skill,gate,passive){
  const g=mode==='Solo'?new Game():realm.join(skill,skill)
  const bracket=g.hero.level
  g.xp=xpForLevel(99)
  g.points=earnedPoints(g.xp)
  for(let i=0;i<gate-1;i++)g.train(skill)
  assert.equal(g.setMasteryLoadout([passive]),false)
  g.train(skill)
  assert(g.setMasteryLoadout([passive]))
  while(g.points>0){
    const n=g.points
    g.train(skill)
    assert.equal(g.points,n-1)
  }
  assert(validBuild(g))
  assert.equal(g.hero.level,bracket)
  Object.assign(g.hero,{x:26.5,z:-49.5})
  return g
}
function prayer(mode){
  const g=build(mode,'prayer',11,'P02'),h=g.hero
  let ally
  if(mode==='Solo'){
    ally=actor('ally','Ally',27.5,-49.5,99)
    g.actors.push(ally)
    g.social={party:[ally]}
  }else{
    const member=realm.join('ally','Ally')
    member.gainSkill('hitpoints',12*xpForLevel(99))
    ally=member.hero
    Object.assign(ally,{x:27.5,z:-49.5})
    const team=new Set([h.id,ally.id])
    for(const id of team)realm.social.parties.set(id,team)
  }
  const enemy=actor('enemy','Enemy',28.5,-49.5,540)
  assert.equal(ally.maxHp,99)
  const outcomes=[]
  for(const loadout of [[],['P02'],['P08'],['P12'],['P05'],['P11'],['P02','P08','P12'],['P12','P05','P11']]){
    assert(g.setMasteryLoadout(['P01','P03',...loadout]))
    ally.hp=ally.maxHp
    assert(g.useMastery('P01',ally.id))
    g.resolveStrike({a:enemy,b:ally,style:'melee',rolled:35})
    const damage=ally.maxHp-ally.hp
    tickMastery(g,STEP)
    assert(g.useMastery('P03',ally.id))
    outcomes.push([35-damage,ally.hp-ally.maxHp+damage])
    for(let i=0;i<25;i++)tickMastery(g,STEP)
    g.mana=100
  }
  results.push([mode+' [shield absorbed, HP healed]',outcomes,[[8,10],[9,10],[9,10],[10,10],[8,11],[8,11],[10,10],[10,11]]])
}
function streaks(mode,magic){
  const g=magic?build(mode,'magic',46,'M08'):build(mode,'strength',26,'S05')
  const h=g.hero
  let b=actor('wolf','Wolf',28,-49,5000)
  Object.assign(b,{species:'wolf',style:'melee',home:{x:b.x,z:b.z}})
  g.actors=[h,b]
  g.rivals=[b]
  for(const key of ['attack','strength','magic','hitpoints'])g.gainSkill(key,12*xpForLevel(99))
  h.bag=['sword1','staff1',...Array(80).fill('rune'),...Array(40).fill('fireRune'),...Array(40).fill('voidRune')]
  if(magic)assert(g.setSpell('earth2'))
  assert(g.setStyle(magic?'magic':'melee'))
  const trigger=magic?'M01':'S01',passive=magic?'M08':'S05'
  assert(g.setMasteryLoadout([trigger,passive]))
  g.targetId=b.id
  const max=()=>g.combatStats(b).maxHit
  const base=max(),boost=Math.round(base*(magic?1.09:1.08))
  assert(boost>base)
  let tick=0
  function round(action){
    beginRound([g],++tick)
    g.tickActor(h,STEP)
    tickMastery(g,STEP)
    if(action==='mastery')assert(g.useMastery(trigger,b.id))
    else if(action)g.fight(h,b,STEP)
    endRound([g])
    if(action)assert.equal(h.attackTick,tick)
  }
  const wait=n=>{for(let i=0;i<n;i++)round()}
  const act=action=>{
    while(h.cd>0)round()
    // Deterministic hit and miss rolls. No mocked eligibility, damage or cooldown logic.
    const old=Math.random,prior=b.hp
    const rolls=action==='max'?[.01,.999,.999]:[]
    Math.random=()=>rolls.shift()??(action==='hit'?.01:.999)
    try{round(action)}finally{Math.random=old}
    if(!magic)assert.equal(b.hp<prior,action==='hit'||action==='max')
    return max()
  }
  const values=[act('mastery')]
  wait(10)
  values.push(act('hit'))
  if(magic)wait(9)
  values.push(act('miss'),act('hit'))
  if(!magic)values.push(act('hit'))
  g.stats() // Rebuilding equipment must retain a live streak.
  if(mode==='Realm'){
    const snapshot=realm.snapshot(h.id,0,false)
    const view=Object.create(g)
    view.hero=snapshot.hero
    assert.equal(view.combatStats(b).maxHit,boost)
  }
  wait(6)
  values.push(max())
  wait(1)
  values.push(max())
  // Repeat on a legal Wilderness rival or second Realm player and resolve a max roll.
  wait(9)
  b.hp=0 // End the wolf fixture before changing single-combat targets.
  if(mode==='Realm'){
    const peer=realm.join('peer'+h.id,'Peer')
    for(const key of ['attack','strength','magic','hitpoints'])peer.gainSkill(key,12*xpForLevel(99))
    b=peer.hero
    Object.assign(b,{x:27.5,z:-49.5})
  }else{
    b=actor('peer','Peer',27.5,-49.5,99)
    b.level=h.level
    g.actors=[h,b]
    g.rivals=[b]
  }
  assert(g.canFight(b))
  assert(g.actors.includes(b))
  g.targetId=b.id
  const rivalBase=max(),rivalBoost=Math.round(rivalBase*(magic?1.09:1.08))
  act('miss')
  act('hit')
  if(!magic)act('hit')
  while(h.cd>0||g.pendingStrikes.length)round()
  const hp=b.hp
  act('max')
  while(g.pendingStrikes.length)round()
  assert.equal(hp-b.hp,rivalBoost)
  assert(h.skull>0)
  assert(b.hp>0)
  results.push([mode+' '+passive+' PvP hit',hp-b.hp,rivalBoost])
  h.hp=0
  tickMastery(g,STEP)
  h.hp=h.maxHp
  assert.equal(max(),rivalBase)
  results.push([mode+' '+passive+' max hit',values,magic?[base,base,base,boost,boost,base]:[base,base,base,base,boost,boost,base]])
}
for(const mode of ['Solo','Realm']){
  prayer(mode)
  streaks(mode,false)
  streaks(mode,true)
}
for(const [label,actual] of results)console.log(label,JSON.stringify(actual))
for(const [label,actual,expected] of results)assert.deepEqual(actual,expected,label)
