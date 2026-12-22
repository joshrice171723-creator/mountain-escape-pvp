// Each realm owns its stock. Only a successful harvest takes one unit.
export function stock(min,max){
  const realms=new WeakMap()
  function pool(g){
    const key=g.resourceRealm||g
    if(!realms.has(key))realms.set(key,new Map())
    return realms.get(key)
  }
  function seconds(g,node){
    const map=pool(g),entry=map.get(node.id)
    if(!entry?.until)return 0
    const left=Math.ceil((entry.until-Date.now())/1000)
    if(left>0)return left
    map.delete(node.id)
    return 0
  }
  function take(g,node,delay,low=min,high=max){
    if(seconds(g,node))throw Error('Depleted resource')
    const map=pool(g)
    let entry=map.get(node.id)
    if(!entry){
      entry={left:low+Math.floor((g.resourceRoll??Math.random)()*(high-low+1))}
      map.set(node.id,entry)
    }
    if(--entry.left===0)entry.until=Date.now()+delay
    return entry.left
  }
  return {seconds,take,pool}
}
