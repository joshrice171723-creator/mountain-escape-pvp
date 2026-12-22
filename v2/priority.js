// Only pipeline behind a read-only poll. Never bypass earlier player commands.
// Servers apply commands once by controller/sequence, including HTTP retries.
export function canAdvance(pending,queue,op){
  return pending?.actions.length===0&&queue.length===1&&
    (op==='move'||op==='target'||op==='walk'||op==='use'||['special','toggleSpecial','toggleStrafe','breakAway','chainSpecial','setWard','eat','equipOffhand','unequip','setStyle','setSpell','setStance'].includes(op)||op==='useShortcut'||op==='tryObstacle'||op==='petDragon')
}
