// Mirror the ordinary death sort without changing inventory or expanding ammo stacks.
export function travelRisk(game,items){
  const h=game.hero,ordinary=[],modified=[]
  function add(id,n=1){
    const item=items[id]
    if(!item||!Number.isSafeInteger(n)||n<1)return
    if(item.instanceId){modified.push(item.name);return}
    ordinary.push([id,n])
  }
  for(const id of Object.values(h.equipped||{}))add(id)
  for(const id of game.bag)add(id)
  if(h.quiver)add(h.quiver.id,h.quiver.n)
  for(const pack of Object.values(h.packs||{}))add(pack.id,pack.n)
  const skulled=h.skull>0,kept=new Map(),dropped=new Map()
  let remaining=skulled?0:3
  const sorted=ordinary.sort(([a],[b])=>items[b].price-items[a].price)
  for(const [id,count] of sorted){
    const protectedCount=Math.min(remaining,count)
    remaining-=protectedCount
    if(protectedCount)kept.set(id,(kept.get(id)||0)+protectedCount)
    if(protectedCount<count)dropped.set(id,(dropped.get(id)||0)+count-protectedCount)
  }
  const labels=group=>Array.from(group,([id,n])=>items[id].name+(n>1?' × '+n:''))
  return {skulled,kept:labels(kept),dropped:labels(dropped),modified,gold:game.gold}
}
