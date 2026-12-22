const nearby=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<=12
function opinion(a,id){
  return a.relationships[id]??={score:0,hunts:0}
}
export function jointHunt(realm,victim,killer){
  if(!victim.species)return
  for(const a of realm.sim.roster??[]){
    if(!a.hp||!a.aggro[victim.id]||!nearby(a,victim))continue
    for(const [id,g] of realm.players){
      if(!g.hero.hp||!g.hero.aggro[victim.id]||!nearby(g.hero,victim)||(killer!==a&&killer!==g.hero))continue
      const rel=opinion(a,id),day=Math.floor(Date.now()/86400000)
      if(rel.day!==day)Object.assign(rel,{day,gains:0})
      if(rel.gains>=12)continue
      rel.score=Math.min(100,rel.score+4)
      rel.gains+=4
      rel.hunts++
      a.memories.push({id,day,hunt:victim.id})
      if(a.memories.length>12)a.memories.shift()
    }
  }
}
export function friendDecision(g,a){
  const rel=opinion(a,g.hero.id)
  if(a.hp&&g.hero.hp&&nearby(a,g.hero)&&!a.foe&&rel.score>=12&&rel.hunts>=2)return true
  g.log(a.name+' declined. Complete hunts together and ask nearby when safe.')
  return false
}
export function inviteRival(s,g,a){
  if(s.duels?.busy(a.id)){g.log(a.name+' is in the arena.');return false}
  const id=g.hero.id,rel=opinion(a,id),party=s.parties.get(id)??new Set([id])
  const rescue=a.foe&&a.hp<a.maxHp*.5&&a.foe!==id&&g.hero.aggro[a.foe]
  if(!s.canLead(id)||s.parties.has(a.id)||party.size>=5||!a.hp||!g.hero.hp||!nearby(a,g.hero)||
    a.returning||a.foe&&!rescue||!a.bag.includes('food')||(!rescue&&rel.score<8)||party.has(a.foe)){
    g.log(a.name+' declined. Check trust, supplies and nearby danger.')
    return false
  }
  party.add(a.id)
  for(const member of party){
    s.parties.set(member,party)
    const peer=s.players.get(member)
    if(peer?.targetId===a.id)peer.target(null)
    if(peer?.hero.foe===a.id)peer.hero.foe=null
    peer?.log(a.name+' joined the party.')
  }
  return true
}

// Practice partners use visible terms and their own supplies. They cannot risk a player's property.
export function challengeDecision(g,challenger,rules,style){
  if(rules.stake||rules.ranked||!g.hero.hp||!challenger.hero.hp)return 'decline'
  if(rules.version!==2)return rules.style==='any'||rules.style===style?'accept':'decline'
  if(!rules.styles.includes(style)||Math.abs(g.hero.level-challenger.hero.level)>rules.levelGap)return 'decline'
  if(rules.fixed&&style!==challenger.hero.style&&(style==='melee'||challenger.hero.style==='melee'))return 'decline'
  if(rules.food&&rules.bestOf>1&&g.bag.filter(id=>id==='food').length<Math.ceil(rules.bestOf/2))return 'counter'
  return 'accept'
}
