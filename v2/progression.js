// Source formula supplied for https://oldschool.runescape.wiki/w/Experience.
// Round down to published whole XP before rounding the 10% threshold up.
export const MAX_LEVEL = 99
export const MAX_PVP_LEVEL = 2*MAX_LEVEL
const thresholds = [0, 0]
let sum = 0
for (let x = 1; x < MAX_LEVEL; x++) {
  sum += Math.floor(x + 300 * 2 ** (x / 7))
  thresholds.push(Math.ceil(Math.floor(sum / 4) / 10))
}
export const MAX_XP = thresholds[MAX_LEVEL]

function whole(value, min, max) {
  return Math.min(max, Math.max(min, Math.floor(value) || min))
}

export function xpForLevel(level) {
  return thresholds[whole(level, 1, MAX_LEVEL)]
}

export function levelForXP(xp) {
  const total = whole(xp, 0, MAX_XP)
  let low = 1, high = MAX_LEVEL
  while (low < high) {
    const mid = Math.ceil((low + high) / 2)
    if (thresholds[mid] <= total) low = mid
    else high = mid - 1
  }
  return low
}

// Trained Hitpoints and PvP investment are the only sources of maximum HP.
// A single shared level may already include both, so never add allocations twice.
export const START_HP=10
export const maxHealth=level=>whole(level,1,MAX_PVP_LEVEL)
export function rescaleHealth(hp,previous,next){
  if(!(hp>0))return 0
  if(!(previous>0))return Math.min(next,Math.ceil(hp))
  if(hp>=previous)return next
  return Math.max(1,Math.min(next-1,Math.round(hp*next/previous)))
}
// Upgrade a validated profile on read. Leave its inventory, prior allocations,
// and original save object untouched. World actors migrate separately.
export function upgradeHealth(s){
  if(s.healthRules===1)return s
  const trained=skillProgress(s.skillXP?.hitpoints).level
  const levels={...s.levels,hitpoints:s.levels.hitpoints+Math.max(0,START_HP-trained)}
  const skillXP={...s.skillXP,hitpoints:Math.max(s.skillXP?.hitpoints||0,12*xpForLevel(START_HP))}
  const maxHp=maxHealth(levels.hitpoints)
  const hp=rescaleHealth(s.hero.hp,s.hero.maxHp??legacyMaxHealth(s.levels.hitpoints),maxHp)
  return {...s,levels,skillXP,hero:{...s.hero,hp,maxHp},healthRules:1}
}
// Only for a character written before the one-point health scale.
export const legacyMaxHealth=level=>45+5*level

// Snapshot maximum health before a death can revoke Hitpoints bonuses.
export function killXP(maxHp) {
  return Number.isFinite(maxHp)?Math.max(0,Math.floor(maxHp)):0
}

// A voluntary reset removes the initial point only while the record has zero XP.
export function earnedPoints(xp,resetVersion=0){
  return resetVersion===1&&xp===0?0:levelForXP(xp)
}
const combatSkills=['attack','strength','defence','hitpoints','prayer','ranged','magic']
export function validBuild(g){
  if(g.pvpResetVersion!==undefined&&![0,1].includes(g.pvpResetVersion))return false
  const history=g.allocations
  if(!Array.isArray(history)||history.length+(g.points??0)!==earnedPoints(g.xp,g.pvpResetVersion))return false
  if(history.some(k=>!combatSkills.includes(k)))return false
  return combatSkills.every(k=>g.levels[k]===skillProgress(g.skillXP?.[k]).level+history.filter(v=>v===k).length)
}
export function pvpBuildLevel(g,key){
  if(!combatSkills.includes(key))return 0
  const base=skillProgress(g.skillXP?.[key]).level
  return validBuild(g)?g.levels[key]:Math.min(g.levels[key]??1,base)
}
export function canAllocate(g,key){
  return combatSkills.includes(key)&&g.hero.hp>0&&g.points>0&&validBuild(g)&&g.levels[key]<MAX_PVP_LEVEL
}

// next is cumulative XP. At cap the bar stays full for the last interval.
export function progress(xp) {
  const total = whole(xp, 0, MAX_XP)
  const level = levelForXP(total)
  const maxed = level === MAX_LEVEL
  const start = thresholds[maxed ? level - 1 : level]
  const next = xpForLevel(level + 1)
  return {level, into: total - start, needed: next - start, next,
    remaining: next - total, maxed}
}

// Scale the classic strongest-style formula to Riftmarch's 1–99 combat range.
export function combatLevel({attack,strength,defence,hitpoints,prayer,ranged,magic}){
  const base=defence+hitpoints+Math.floor(prayer/2)
  const best=Math.max(attack+strength,Math.floor(1.5*ranged),Math.floor(1.5*magic))
  return whole((10*base+13*best)*99/(10*247+13*198),1,MAX_LEVEL)
}
// Twelfths keep one point of damage divisible across training styles.
export function trainingShares(style,stance){
  // 12 units = 1 XP. A defensive spell awards 4/3 and 1.
  let focus
  if(style==='magic')focus=stance==='defensive'?{magic:16,defence:12}:{magic:24}
  else if(style==='ranged')focus=stance==='defensive'?{ranged:24,defence:24}:{ranged:48}
  else focus=stance==='balanced'?{attack:16,strength:16,defence:16}:
    {[{accurate:'attack',aggressive:'strength',defensive:'defence'}[stance]||'attack']:48}
  return {...focus,hitpoints:16}
}
export function trainingText(style,stance){
  const shares=trainingShares(style,stance)
  return Object.entries(shares).map(([k,u])=>k[0].toUpperCase()+k.slice(1)+' '+(u===16?'1⅓':u/12)).join(' · ')
}
export function skillProgress(units=0){
  const xp=units/12,p=progress(xp)
  return {...p,into:p.into+xp%1,remaining:Math.max(0,p.next-xp),xp}
}

// The victim's maximum HP determines both sides. A capped winner still has a
// nominal reward and a death never takes trained skill experience.
export function pvpDeath(record,maxHp,skulled,skills){
  const multiplier=skulled?20:5
  const loss=Math.min(record.xp,killXP(maxHp)*multiplier)
  const lostPoints=earnedPoints(record.xp,record.pvpResetVersion)-earnedPoints(record.xp-loss,record.pvpResetVersion)
  record.xp-=loss
  const history=record.allocations||[],removed={}
  for(let i=0;i<lostPoints;i++){
    const key=history.pop()
    if(!key){record.points=Math.max(0,record.points-1);continue}
    const base=skillProgress(skills[key]).level
    record.levels[key]=Math.max(base,record.levels[key]-1)
    removed[key]=(removed[key]||0)+1
  }
  return {loss,multiplier,lostPoints,removed}
}
