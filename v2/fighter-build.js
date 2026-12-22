import {START_HP,maxHealth,rescaleHealth,xpForLevel,skillProgress,combatLevel,MAX_LEVEL,MAX_XP,trainingShares,earnedPoints,killXP,pvpDeath} from './progression.js'

const tracks={
  melee:['strength','attack','strength','defence','hitpoints','strength'],
  ranged:['ranged','defence','ranged','hitpoints','ranged'],
  magic:['magic','hitpoints','magic','defence','magic']
}
export function nextBuildSkill(style,levels,spent,variant){
  const order=tracks[style]||tracks.melee
  for(let i=0;i<order.length;i++){
    const key=order[(spent+variant+i)%order.length]
    if(levels[key]<MAX_LEVEL)return key
  }
  return Object.keys(levels).find(key=>levels[key]<MAX_LEVEL)
}
function update(a){
  const t=a.training
  while(t.points){
    const focus={support:'prayer',tank:'defence',pure:'strength',control:'magic',ranged:'ranged'}[a.combatPreference]
    const key=focus&&t.allocations.filter(k=>k===focus).length<16&&t.levels[focus]<MAX_LEVEL?focus:
      nextBuildSkill(t.style,t.levels,earnedPoints(t.xp,t.pvpResetVersion)-t.points,a.variant)
    if(!key)break
    t.levels[key]++
    t.allocations.push(key)
    t.points--
  }
  const base=Object.fromEntries(Object.keys(t.levels).map(k=>[k,skillProgress(t.skills[k]).level]))
  a.level=combatLevel(base)
  a.playerDefence=t.levels.defence*1.5
  const hp=maxHealth(t.levels.hitpoints)
  a.hp=Math.min(hp,a.hp+Math.max(0,hp-a.maxHp))
  a.maxHp=hp
}
export function restoreFighterHealth(a){
  const t=a.training
  if(!t?.levels||!t.skills||a.species)return
  const level=skillProgress(t.skills.hitpoints).level
  if(level<START_HP){
    t.skills.hitpoints=12*xpForLevel(START_HP)
    t.levels.hitpoints+=START_HP-level
    a.level=combatLevel(Object.fromEntries(Object.entries(t.skills).map(([k,u])=>[k,skillProgress(u).level])))
  }
  const hp=maxHealth(t.levels.hitpoints)
  if(hp!==a.maxHp)a.hp=rescaleHealth(a.hp,a.maxHp,hp)
  a.maxHp=hp
}
export function initFighter(a){
  const style=a.style,n=a.level
  // Give veterans a trained base build at their camp difficulty. No free
  // money or item upgrades. PvP bonuses never enter the combat formula.
  const melee=style==='melee',base=Math.min(MAX_LEVEL,Math.max(1,Math.round(n*(melee?1.08:1.15))))
  const levels={attack:melee?base:1,strength:melee?base:1,defence:base,hitpoints:Math.max(START_HP,base),prayer:Math.ceil(n*.3),magic:1,ranged:1}
  if(!melee)levels[style]=Math.min(MAX_LEVEL,Math.round(base*1.2))
  const xp=xpForLevel(Math.max(1,Math.floor(n*.85)))
  a.training={style,levels,xp,allocations:[],points:earnedPoints(xp),skills:Object.fromEntries(Object.entries(levels).map(([k,v])=>[k,xpForLevel(v)*12]))}
  update(a)
}
function gain(t,key,units){
  const old=skillProgress(t.skills[key]).level
  t.skills[key]=Math.min(MAX_XP*12,t.skills[key]+units)
  const delta=skillProgress(t.skills[key]).level-old
  if(!delta)return false
  t.levels[key]+=delta
  return true
}
export function trainFighterCast(a,xp){
  if(a.training&&xp>0&&gain(a.training,'magic',12*xp))update(a)
}
export function trainFighter(a,damage,style=a.style,stance=a.stance){
  if(!a.training||!damage)return
  let changed=false
  for(const [k,share] of Object.entries(trainingShares(style,stance)))if(gain(a.training,k,share*damage))changed=true
  if(changed)update(a)
}
export function buryFighterBone(a,xp){
  if(a.training&&gain(a.training,'prayer',12*xp))update(a)
}
export function fighterDeath(a){
  const t=a.training
  pvpDeath(t,a.maxHp,a.skull>0,t.skills)
  update(a)
  a.hp=0
}
export function fighterKill(a,victim,bountyHp=victim.maxHp){
  const t=a.training
  if(!t)return
  if(victim.species)return
  const xp=Math.min(MAX_XP,t.xp+killXP(bountyHp))
  t.points+=earnedPoints(xp,t.pvpResetVersion)-earnedPoints(t.xp,t.pvpResetVersion)
  t.xp=xp
  update(a)
}
export function chooseStance(a,b){
  const t=a.training
  if(!t)return
  if(a.id==='r0'&&a.level<=2){a.stance='balanced';return}
  const low=a.hp<a.maxHp*.37
  const finish=b.hp<b.maxHp*.35
  const aim=t.levels[a.style==='melee'?'attack':a.style]
  a.stance=low&&!finish?'defensive':finish?'aggressive':
    aim<(b.playerDefence||b.rank||1)?'accurate':
    a.variant%3===0?'balanced':'aggressive'
}
