// Only the server's final Icefall encounter may create a drop. Participant IDs
// come from that run, never from a browser message or the current party list.
export function bindIcefallRewards(db,realm){
  db.exec('CREATE TABLE IF NOT EXISTS icefall_rewards(run TEXT PRIMARY KEY, owner TEXT UNIQUE)')
  for(const {owner} of db.prepare('SELECT owner FROM icefall_rewards WHERE owner IS NOT NULL').iterate())
    realm.fireKeys.add(owner)
  const create=db.prepare('INSERT INTO icefall_rewards(run) VALUES(?) ON CONFLICT(run) DO NOTHING')
  const claim=db.prepare('UPDATE OR IGNORE icefall_rewards SET owner=? WHERE run=? AND owner IS NULL')
  const drops=new WeakMap()
  realm.finishIcefall=(run,participants,{x,z},instance)=>{
    if(typeof run!=='string'||!run.trim()||run.length>128||!Array.isArray(participants)||
       !Number.isFinite(x)||!Number.isFinite(z))return null
    const eligible=new Set(participants.filter(id=>realm.players.get(id)?.iceMember&&!realm.fireKeys.has(id)))
    if(!create.run(run).changes||!eligible.size)return null
    const pile={id:'iceKey'+(++realm.sim.serial),x,z,items:[],gold:0,fireKeyDrop:true,ttl:60,expiresAt:Date.now()+60000}
    drops.set(pile,{run,eligible,instance})
    if(instance){
      instance.awards.keyEligible=[...eligible]
      instance.loot.push(pile)
    }else realm.sim.loot.push(pile)
    for(const id of eligible)realm.players.get(id).log('Fire Gate Key dropped! First pickup binds it permanently.')
    return pile
  }
  realm.restoreIcefallKey=(instance,p)=>{
    const run=instance.awards.id,eligible=new Set(instance.awards.keyEligible)
    if(!db.prepare('SELECT 1 FROM icefall_rewards WHERE run=? AND owner IS NULL').get(run))return
    drops.set(p,{run,eligible,instance})
    instance.loot.push(p)
  }
  for(const instance of realm.dungeons?.runs??[]){
    for(const p of instance.pendingKeys??[])realm.restoreIcefallKey(instance,p)
    delete instance.pendingKeys
  }
  realm.canTakeKey=(g,p)=>(!drops.get(p)?.instance||g.run===drops.get(p).instance)&&!!g.iceMember&&!g.fireKey&&drops.get(p)?.eligible.has(g.hero.id)
  realm.claimKey=(g,p)=>{
    const h=g.hero
    if(!realm.canTakeKey(g,p)||h.hp<=0||p.expiresAt<=Date.now()||Math.hypot(h.x-p.x,h.z-p.z)>1.1)return false
    const {run,eligible,instance}=drops.get(p)
    if(!claim.run(h.id,run).changes)return false
    realm.fireKeys.add(h.id)
    drops.delete(p)
    const loot=(instance??realm.sim).loot
    if(loot.includes(p))loot.splice(loot.indexOf(p),1)
    for(const id of eligible)realm.players.get(id)?.log(id===h.id?'Fire Gate Key bound to you. Use it at the Ashfall gate.':h.name+' claimed the Fire Gate Key.')
    return true
  }
}
