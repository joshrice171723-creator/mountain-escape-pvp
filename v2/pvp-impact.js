// Only hits from the same release against the same target share a curve.
// Splitting one mastery into several parts must not bypass the single-hit limit.
export function pvpImpact(damage,guarded,burst,targetId){
  const group=burst&&burst.targetId===targetId?burst:null
  const threshold=group?.simultaneous?55:40
  const limit=raw=>{
    const excess=raw-threshold
    return excess<=0?raw:threshold+Math.floor(60*excess/(60+excess))
  }
  const before=group?.raw??0
  const after=before+damage
  if(group)group.raw=after
  // Round a protected combination once. Changing prayer mid-flight only
  // affects the new portion of the attack.
  const ward=n=>guarded?Math.max(n>0?1:0,Math.round(n*.6)):n
  return ward(limit(after))-ward(limit(before))
}
