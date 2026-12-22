// Visibility affects new targets only. Released projectiles retain normal impact checks.
const hidden=new WeakMap(),revealed=new WeakMap(),controllers=new WeakMap()
export function concealedFrom(viewer,actor){
  if(!actor||actor===viewer||!hidden.has(actor)||actor.hp<=0)return false
  return !hidden.get(actor).allies.has(viewer?.id)
}
export function breakConcealment(actor){
  hidden.delete(actor)
}
export function revealActor(actor){
  breakConcealment(actor)
  revealed.set(actor,4)
}
function clearLock(game,target){
  if(game.targetId===target.id)game.targetId=null
  if(game.goal?.id===target.id)game.goal=null
}
export function vanish(game,seconds=3){
  const h=game.hero
  if(game.inDuel()||revealed.has(h)||hidden.has(h)||h.hp<=0)return false
  const allies=new Set(game.social?.party?.map(member=>member.id)??[])
  hidden.set(h,{left:seconds,hp:h.hp,allies})
  game.targetId=null
  h.foe=null
  for(const rival of game.rivals){
    if(!concealedFrom(rival,h))continue
    if(rival.foe===h.id)rival.foe=null
    const observer=controllers.get(rival)
    if(observer)clearLock(observer,h)
  }
  return true
}
export function tickVisibility(game,dt){
  const h=game.hero
  controllers.set(h,game)
  const veil=hidden.get(h)
  if(veil){
    if(h.hp<veil.hp||h.hp<=0||game.inDuel()||(veil.left-=dt)<=1e-8)breakConcealment(h)
    else veil.hp=h.hp
  }
  if(revealed.has(h)){
    const left=revealed.get(h)-dt
    if(h.hp<=0||left<=1e-8)revealed.delete(h)
    else revealed.set(h,left)
  }
  if(game.targetId||game.goal?.player){
    const target=game.rivalIndex&&!game.goal?.id?game.rivalIndex.get(game.targetId)??game.rivals.find(actor=>actor.id===game.targetId):
      game.rivals.find(actor=>actor.id===game.targetId||actor.id===game.goal?.id)
    if(concealedFrom(h,target))clearLock(game,target)
  }
}
