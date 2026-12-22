// The inputs are live skill levels (including temporary boosts), not combat
// level. Never use weapon timing or target armour in the ordinary max hit.
// Reference examples and the rounding order are in hit-calculation-test.mjs.
export function effectiveLevel(level,prayerPercent=0,stance=0){
  const n=Math.floor(level)
  return n+Math.max(prayerPercent===5?1:0,Math.floor(n*prayerPercent/100))+8+stance
}
export function physicalMax(style,level,bonus,stance,prayerPercent=0){
  const extra=style==='ranged'?(stance==='accurate'?3:0):
    stance==='aggressive'?3:stance==='balanced'?1:0
  const effective=effectiveLevel(level,prayerPercent,extra)
  return Math.max(1,Math.floor((effective*(64+bonus)+320)/640))
}
export function spellMax(base,damagePercent=0){
  return Math.max(1,Math.floor(base*(100+damagePercent)/100))
}
export function hitChance(attackRoll,defenceRoll){
  const a=Math.max(0,Math.floor(attackRoll)),d=Math.max(0,Math.floor(defenceRoll))
  return a>d?1-(d+2)/(2*(a+1)):a/(2*(d+1))
}
// The accuracy check has already passed. A rolled zero becomes one.
export const rollHit=max=>Math.max(1,Math.floor(Math.random()*(max+1)))
export const meanHit=max=>max/2+1/(max+1)
