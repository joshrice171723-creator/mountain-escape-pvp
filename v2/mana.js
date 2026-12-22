export const MAX_MANA=100

export function manaState(saved={}){
  const mana=Number.isFinite(saved.mana)?Math.min(MAX_MANA,Math.max(0,saved.mana)):MAX_MANA
  const masteryCooldowns=Object.fromEntries(Object.entries(saved.masteryCooldowns??{})
    .filter(([id,time])=>/^[A-Za-z0-9_-]{1,48}$/.test(id)&&Number.isFinite(time)&&time>0))
  const masteryLoadout=Array.isArray(saved.masteryLoadout)?saved.masteryLoadout.filter(id=>id==='Vanish'||typeof id==='string'&&/^[A-Z0-9]{3,9}$/.test(id)).slice(0,10):null
  return {mana,masteryCooldowns,masteryLoadout}
}

// Use elapsed game time only. Split a tick that crosses the combat timeout.
export function tickMana(game,dt){
  if(game.hero.hp<=0||game.mana>=MAX_MANA||!Number.isFinite(dt)||dt<=0)return
  const combat=game.inDuel()?dt:Math.min(dt,Math.max(0,game.combatTimer))
  game.mana=Math.min(MAX_MANA,game.mana+combat*1.5+(dt-combat)*4)
}

export function spendMana(game,cost){
  if(!Number.isFinite(cost)||cost<0||!Number.isFinite(game.mana)||game.mana+1e-9<cost)return false
  game.mana=Math.max(0,game.mana-cost)
  return true
}
