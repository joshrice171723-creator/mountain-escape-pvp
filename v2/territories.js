import data from './district-data.json' with {type:'json'}

// Keep the original owner keys and ordering. The construction schedule is
// authoritative for banner placement, radius and capture time.
export const TERRITORIES=[
  ['west','07'],['ember','04'],['frost','17'],['red','10'],['sunspire','12'],['sunwall','14']
].map(([id,districtId])=>{
  const d=data.districts.find(d=>d.routes[0].route_id.startsWith(districtId+'-'))
  const {banner_XZ:[x,z],radius,capture_seconds:duration}=d.survey.construction.defense
  return {id,districtId,name:d.site,x,z,radius,duration,guards:id==='sunspire'?8:0}
})
const ownershipSeconds=20*60,cacheCooldown=20*60
const reset=zone=>{zone.challenger=null;zone.seconds=0}
const first=group=>group.values().next().value

export class Territories {
  constructor(social,saved={},clock=Date.now){
    this.social=social
    this.clock=clock
    this.lastTick=clock()
    this.guards=null
    this.pending=new Map((saved?.pending??[]).map(r=>[r.captureId,r]))
    const offline=Math.max(0,(this.lastTick-(saved?.savedAt??this.lastTick))/1000)
    this.zones=TERRITORIES.map(t=>{
      const receipt=saved?.captures?.[t.id]
      const sequence=Number.isSafeInteger(receipt?.sequence)&&receipt.sequence>0?receipt.sequence:0
      const remaining=Math.max(0,(receipt?.remaining??(saved?.[t.id]?ownershipSeconds:0))-offline)
      const cooldown=Math.max(0,(receipt?.cooldown??0)-offline)
      return {owner:remaining?saved[t.id]:null,challenger:null,seconds:0,contested:false,
        ownerUntil:this.lastTick+remaining*1000,cacheUntil:this.lastTick+cooldown*1000,
        ownerTicks:remaining,cacheTicks:cooldown,
        remaining,cooldown,cacheAwarded:!!receipt?.cacheAwarded,lastOwner:receipt?.ownerId??null,
        sequence,captureId:sequence?t.id+'-'+sequence:null,guardsAlive:t.guards}
    })
  }
  // The server stops simulation when the last session leaves. Ownership and
  // cooldowns follow elapsed time, but only simulated presence earns a claim.
  // Reading a snapshot between ticks must not age the next tick twice.
  age(dt=0){
    const now=this.clock()
    const skipped=now-this.lastTick>dt*1000+1000
    if(dt>0)this.lastTick=now
    let changed=false
    for(const zone of this.zones){
      if(skipped){reset(zone);zone.contested=false}
      const heldFor=Math.min(zone.ownerTicks,(zone.ownerUntil-now)/1000+dt)
      zone.expiredOwner=zone.owner?.id
      zone.expiredFor=Math.max(0,dt-heldFor)
      zone.ownerTicks=Math.max(0,zone.ownerTicks-dt)
      zone.cacheTicks=Math.max(0,zone.cacheTicks-dt)
      zone.cooldown=Math.max(0,Math.min(zone.cacheTicks,(zone.cacheUntil-now)/1000))
      zone.remaining=Math.max(0,Math.min(zone.ownerTicks,(zone.ownerUntil-now)/1000))
      if(zone.cooldown<1e-8)zone.cooldown=0
      if(zone.owner&&zone.remaining<=1e-8){
        zone.owner=null
        zone.remaining=0
        changed=true
      }
    }
    return changed
  }
  serialize(){
    this.age()
    const result={captures:{},savedAt:this.clock(),pending:Array.from(this.pending.values(),r=>({...r}))}
    this.zones.forEach(({owner,sequence,captureId,lastOwner,remaining,cooldown,cacheAwarded},i)=>{
      const {id}=TERRITORIES[i]
      result[id]=owner?{...owner}:null
      // A monotonic per-fort receipt also invalidates every older transaction.
      if(sequence||owner)result.captures[id]={sequence,captureId,ownerId:lastOwner??owner?.id,
        remaining,cooldown,cacheAwarded}
    })
    return result
  }
  owns(g,owner){
    if(!owner||!g)return false
    const id=g.hero.id,group=this.social.parties.get(id)
    return owner.id===id||!!group&&first(group)===owner.id
  }
  active(party){
    return party?.size>=2&&this.social.parties.get(first(party))===party
  }
  // Keep Realm.combatModifiers compatible without granting combat power.
  bonus(){return 0}
  snapshot(g){
    this.age()
    const {players,parties,invites,leaders}=this.social
    const id=g.hero.id,party=parties.get(id)
    const person=id=>({id,name:players.get(id).hero.name})
    const label=id=>{
      const leader=players.get(id)
      if(!leader)return null
      return leader.hero.name+(this.active(parties.get(id))?'’s party':'')
    }
    const invite=invites.get(id)
    return {
      bonus:this.bonus(g),
      members:Array.from(party??[],person),
      invite:!party&&invite?.until>Date.now()&&players.has(invite.id)?person(invite.id):null,
      candidates:party?.size>=5?[]:[...players.keys()].filter(key=>key!==id&&!parties.has(key)&&
        !leaders.has(key)&&!invites.has(key)&&(!party||first(party)===id||!this.social.companions.has(key))).map(person),
      territories:this.zones.map(({owner,challenger,seconds,contested,guardsAlive,captureId,remaining,cooldown,cacheAwarded},i)=>({
        ...TERRITORIES[i],owner:owner?.name??null,challenger:label(challenger),contested,
        ours:this.owns(g,owner),progress:Math.min(99,Math.floor(seconds*100/TERRITORIES[i].duration)),
        seconds,guardsAlive,captureId,remaining,cooldown,cacheAwarded
      }))
    }
  }
  // Server-only settlement. Never take a claimant or reward amount from a client.
  settle(i,sequence){
    const t=TERRITORIES[i],zone=this.zones[i]
    if(!zone||sequence!==zone.sequence+1||zone.contested||zone.seconds<t.duration-1e-8)return false
    const leader=this.social.players.get(zone.challenger)?.hero
    if(!leader||leader.id===zone.owner?.id)return false
    const party=this.social.parties.get(leader.id)
    zone.owner={id:leader.id,name:leader.name}
    zone.captureId=t.id+'-'+sequence
    zone.sequence=sequence
    zone.lastOwner=leader.id
    zone.ownerUntil=this.clock()+ownershipSeconds*1000
    zone.remaining=zone.ownerTicks=ownershipSeconds
    zone.cacheAwarded=zone.cooldown<=0
    if(zone.cacheAwarded){
      zone.cacheUntil=this.clock()+cacheCooldown*1000
      zone.cooldown=zone.cacheTicks=cacheCooldown
      this.pending.set(zone.captureId,{captureId:zone.captureId,ownerId:leader.id,site:t.name})
    }
    reset(zone)
    for(const id of party??[leader.id]){
      const reward=zone.cacheAwarded?'Supply cache awarded to '+leader.name+'.':'Supply cache on cooldown.'
      this.social.players.get(id)?.log?.('Captured '+t.name+' for 20 minutes. '+reward)
    }
    return true
  }
  deliver(players){
    let changed=false
    for(const [key,receipt] of this.pending){
      const g=players.get(receipt.ownerId)
      // Bank delivery avoids dropping supplies or exceeding pack capacity.
      // The realm persists this receipt and the character in one transaction.
      if(!g?.stash||!g.usedSlots||g.usedSlots(g.stash)>48)continue
      g.stash.push('food','food')
      this.pending.delete(key)
      changed=true
      g.log?.(receipt.site+' cache delivered. Two roast trout are in your bank.')
    }
    return changed
  }
  tick(players,dt){
    if(!Number.isFinite(dt)||dt<0)return false
    let changed=this.age(dt)
    this.zones.forEach((zone,i)=>{
      const t=TERRITORIES[i]
      let claimant=null,hostile=false,captured=false
      const challengers=t.guards?[]:null
      zone.contested=false
      for(const [id,{hero:h}] of players){
        if(h.player===false||h.species||h.districtRole==='rival'||h.dormant||h.inactive||
          !(h.hp>0)||h.dead)continue
        const party=this.social.parties.get(id)
        const leader=this.active(party)?first(party):id
        const key=party?.has(zone.owner?.id)?zone.owner.id:leader
        if(challengers&&key!==zone.owner?.id)challengers.push(h)
        if(!((h.x-t.x)**2+(h.z-t.z)**2<=t.radius**2))continue
        if(key!==zone.owner?.id)hostile=true
        if(claimant===null)claimant=key
        else if(claimant!==key)zone.contested=true
      }
      if(!zone.contested){
        if(!hostile)reset(zone)
        else{
          if(zone.challenger!==claimant){reset(zone);zone.challenger=claimant}
          // The former owner cannot accrue a new claim while still holding the site.
          zone.seconds+=claimant===zone.expiredOwner?Math.min(dt,zone.expiredFor):dt
          if(this.settle(i,zone.sequence+1)){changed=true;hostile=false;captured=true}
        }
      }
      if(t.guards&&this.guards)zone.guardsAlive=this.guards.update(hostile,captured?[]:challengers,captured)
    })
    return this.deliver(players)||changed
  }
}
