import {ITEMS} from './game.js'
import {gearRolls} from './underground-gear.js'
import {storeInBag,tickBodies,graveClaim,inReach} from './underground-graves.js'
import {tickCache,confirmCache} from './ashen-hall/rewards.js'
export {dungeonDeath,releaseGrave} from './underground-graves.js'

const players=r=>[...r.awardRealm.players.values()].filter(g=>g.run===r&&r.members.has(g.hero.id))
const living=r=>players(r).filter(g=>g.hero.hp>0)
const leader=r=>[...r.members][0]
const ids=list=>list.map(g=>g.hero.id)
const modes=['Need / Greed','Round robin','Random']
const runsFor=g=>g.dungeonRuns?.runs??(g.run?[g.run]:[])
export function initAwards(r,g,realm){
  r.awardRealm=realm
  r.awards={id:r.key+Date.now()+'-'+Math.random().toString(36).slice(2),seq:0,paid:[],graves:[],claims:[],
    mode:modes[0],cursor:0,goldCursor:0,locked:false}
  r.sealHolders={}
}
export function keepAwards(r){
  const now=Date.now()
  // A teammate leaving cannot forfeit a disconnected player's seat or cache share.
  if(r.offline?.size&&r.expires>now)return true
  if(r.awards?.graves.some(b=>!b.closed&&b.expires>now))return true
  // No settlement tick runs while a host is closed. Preserve a valid ballot
  // until it can choose a winner, even when the seat expired during shutdown.
  return !!r.awards?.claims.some(c=>c.winner||c.deadline>now||c.deadline&&
    c.votes.some(v=>v.choice==='Need'||v.choice==='Greed'))
}
export function recoveryRun(runs,g,d){
  const id=g.hero.id
  const now=Date.now()
  let seat
  for(const r of runs)if(r.d===d&&r.members.has(id)){
    if(r.awards.graves.some(b=>b.owner===id&&!b.closed&&b.expires>now)||r.awards.claims.some(c=>c.winner===id))return r
    // A traveler returning from another world starts on the surface. Reserve the
    // original seat without consuming it until all portal checks have passed.
    if(!seat&&r.offline?.has(id)&&(r.expires>now||players(r).length))seat=r
  }
  return seat
}
export function leaveAwards(g){
  const r=g.run,id=g.hero.id
  const seals=Object.keys(r.sealHolders).filter(key=>r.sealHolders[key]===id)
  if((seals.length||r.cache?.pending.has(id)||r.awards.claims.some(c=>c.eligible.includes(id)))&&!(g.confirmDeparture>Date.now())){
    g.confirmDeparture=Date.now()+10000
    g.log('Leaving returns carried seals and forfeits unclaimed cache shares. Won items stay reserved. Use the exit again within 10 seconds.')
    return false
  }
  delete g.confirmDeparture
  for(const key of seals)if(g.bag.includes(key))delete r.sealHolders[key]
  r.cache?.pending.delete(id)
  return true
}
// Only a current party with a member inside may fill an unreserved seat.
// The run's original grave and award eligibility lists never change.
export function joinActiveRun(runs,g,d,party){
  if(!party?.has(g.hero.id))return
  for(const r of runs){
    if(r.d!==d||!players(r).some(p=>party.has(p.hero.id)))continue
    const reserved=new Set([...r.members].filter(id=>party.has(id)||r.awardRealm.players.get(id)?.run===r||
      r.offline?.has(id)||r.cache?.pending.has(id)||Object.values(r.sealHolders).includes(id)||
      r.awards.graves.some(b=>!b.closed&&b.expires>Date.now()&&b.owner===id)||
      r.awards.claims.some(c=>c.winner===id||c.deadline&&c.eligible.includes(id))))
    for(const id of party)reserved.add(id)
    if(reserved.size>d.max)return false
    r.members=reserved
    r.party=party
    return r
  }
}
function eligibleNeed(g,item){
  const req=ITEMS[item]?.requirement
  return !req|| (req.pvp?g.meetsRequirement(item):g.levels[req.skill]>=req.level&&(!req.strength||g.levels.strength>=req.strength))
}
const randomMember=list=>list[Math.floor(Math.random()*list.length)]
function deliver(r,c){
  const g=r.awardRealm.players.get(c.winner)
  if(g?.run!==r||!g.hero.hp)return false
  const count=storeInBag(g,c.item,c.count)
  if(count){
    c.count-=count
    g.log('Received '+count+' × '+(ITEMS[c.item]?.name??'gold')+'.')
  }
  return c.count===0
}
function settle(r,c){
  const need=c.votes.filter(v=>v.choice==='Need')
  const pool=need.length?need:c.votes.filter(v=>v.choice==='Greed')
  c.winner=randomMember(pool)?.id
  c.open=!c.winner
  delete c.deadline
  if(c.winner)deliver(r,c)
}
function issue(r,eligible,item,count,gear,winner){
  const book=r.awards
  const c={id:book.id+':'+(++book.seq),eligible,item,count,votes:[]}
  if(winner!=null)c.winner=winner
  else if(eligible.length===1)c.winner=eligible[0]
  else if(gear&&book.mode===modes[0])c.deadline=Date.now()+30000
  else if(gear&&book.mode===modes[2])c.winner=randomMember(eligible)
  else c.winner=eligible[book.cursor++%eligible.length]
  if(c.winner&&deliver(r,c))return
  book.claims.push(c)
}
export function undergroundKill(g,a,killer,drops,roll,coins){
  const r=g.run,privateKill=r?.monsters.includes(a)
  if(!privateKill&&!a.mineSlot)return false
  for(let i=drops.length-1;i>=0;i--)if(drops[i]===roll.gear||drops[i]==='ledgerSignet')drops.splice(i,1)
  const gear=gearRolls(a)
  delete roll.gear
  delete roll.rarity
  if(!privateKill){
    if(killer!==g.hero){roll.distributed=true;return true}
    drops.push(...gear)
    if(gear.length){roll.gear=gear[0];roll.rarity=ITEMS[gear[0]].rarity??'Common'}
    return false
  }
  roll.distributed=true
  const book=r.awards
  if(book.paid.includes(a.id))return true
  book.paid.push(a.id)
  if(a.temporary||a.alarmGuard)return true
  book.locked=true
  const contributors=players(r).filter(p=>p.hero===killer||p.hero.aggro?.[a.id]>0||a.aggro?.[p.hero.id]>0||
    a.contributors?.has(p.hero.id))
  const eligible=[...r.members].filter(id=>contributors.some(p=>p.hero.id===id))
  if(!eligible.length)return true
  const total=coins+3+3*(a.rank||1)
  const extra=total%eligible.length
  eligible.forEach((id,i)=>{
    const n=Math.floor(total/eligible.length)+Number((i+eligible.length-book.goldCursor%eligible.length)%eligible.length<extra)
    if(n)issue(r,eligible,'coins',n,false,id)
  })
  book.goldCursor+=extra
  const materials=new Map()
  for(const item of drops)materials.set(item,(materials.get(item)??0)+1)
  for(const [item,n] of materials)issue(r,eligible,item,n,false)
  for(const item of gear)issue(r,eligible,item,1,true)
  if(r.d.index===5&&a.kind==='Boss'&&!book.keyIssued){
    book.keyIssued=true
    if(r.awardRealm.solo&&!g.fireKey){
      const pile={id:'iceKey'+book.id,x:a.x,z:a.z,items:[],gold:0,fireKeyDrop:true,ttl:60,expiresAt:Date.now()+60000}
      r.loot.push(pile)
      soloKey(g,r)
    }else r.awardRealm.finishIcefall?.(book.id,eligible,a,r)
  }
  return true
}
function soloKey(g,r){
  g.canTakeKey=p=>g.run===r&&r.loot.includes(p)&&p.fireKeyDrop&&!g.fireKey&&Date.now()<p.expiresAt
  g.claimKey=p=>{
    if(!g.canTakeKey(p)||g.hero.hp<=0||Math.hypot(g.hero.x-p.x,g.hero.z-p.z)>1.1)return false
    if(g.grantFireKey)g.grantFireKey()
    else g.fireKey=true
    r.loot.splice(r.loot.indexOf(p),1)
    g.log('Fire Gate Key bound to you.')
    g.save()
    return true
  }
}
function settleDue(r,now){
  const b=r.awards
  for(const c of b.claims)if(c.deadline<=now)settle(r,c)
  if(b.claims.some(c=>!c.count))b.claims=b.claims.filter(c=>c.count)
}
export function tickAwards(r){
  const now=Date.now(),b=r.awards
  tickBodies(r,now)
  for(const a of r.monsters)if(a.contributors&&!a.foe&&!a.engaged&&a.hp===a.maxHp)a.contributors.clear()
  if(!b.locked&&r.monsters.some(a=>a.foe||a.hp<a.maxHp))b.locked=true
  settleDue(r,now)
  if(r.d.index===7)tickCache(r,players(r))
}
export function awardAction(g,cmd){
  const r=g.run,id=g.hero.id
  if(!r||!r.members.has(id)||!cmd)return false
  const b=r.awards
  if(cmd.action==='release'&&!g.hero.hp){g.respawn();return true}
  if(cmd.action==='consent'&&!g.hero.hp){g.hero.reviveConsent=!g.hero.reviveConsent;return true}
  if(g.hero.hp<=0)return false
  if(cmd.action==='grave')return graveClaim(g,cmd)
  if(cmd.action==='cache')return confirmCache(g,r,cmd)
  if(cmd.action==='mode'&&!b.locked&&id===leader(r)&&modes.includes(cmd.choice)&&!r.monsters.some(a=>a.foe||a.hp<a.maxHp)){
    b.mode=cmd.choice
    for(const p of players(r))p.log('Party loot · '+b.mode+'. Locks on engagement.')
    return true
  }
  const c=b.claims.find(c=>c.id===cmd.id&&c.eligible.includes(id)&&c.count)
  if(!c)return false
  if(cmd.action==='vote'&&c.deadline>Date.now()&&!c.votes.some(v=>v.id===id)&&['Need','Greed','Pass'].includes(cmd.choice)){
    if(cmd.choice==='Need'&&!eligibleNeed(g,c.item))return false
    c.votes.push({id,choice:cmd.choice})
    if(c.votes.length===c.eligible.length)settle(r,c)
  }else if(cmd.action==='claim'&&(c.winner===id||c.open)){
    if(c.open){c.open=false;c.winner=id}
    if(!deliver(r,c))g.log('Free space in your bag. Your item is reserved.')
  }else return false
  b.claims=b.claims.filter(c=>c.count)
  g.save()
  return true
}
export function graveView(g){
  const r=g.run,id=g.hero.id,now=Date.now(),graves=[]
  for(const run of runsFor(g))for(const b of run.awards?.graves??[]){
    if(b.closed||now>=b.expires||b.owner!==id&&(!b.team.includes(id)||r!==run))continue
    const near=inReach(g,run,b)&&(b.owner===id||now>=b.opens)
    const gate=run.d.gates[0]
    graves.push({id:b.id,local:r===run,owner:b.owner===id,name:b.name,dungeon:run.d.name,portal:[gate.x,gate.z],floor:b.floor,x:b.x,z:b.z,opens:b.opens,expires:b.expires,
      rows:near?b.rows.map((v,index)=>({index,item:v.id,n:v.left,bound:v.bound,slot:v.slot})).filter(v=>v.n&&(!v.bound||b.owner===id)):[]})
  }
  return graves
}
export function awardView(g){
  const r=g.run,id=g.hero.id,graves=graveView(g)
  if(!r)return graves.length?{graves}:null
  const b=r.awards,claims=[]
  for(const c of b.claims){
    if(!c.count||!c.eligible.includes(id)||c.winner&&c.winner!==id||c.votes.some(v=>v.id===id)&&c.deadline)continue
    claims.push({id:c.id,item:c.item,count:c.count,deadline:c.deadline,need:!!c.deadline&&eligibleNeed(g,c.item)})
  }
  const ask=r.confirmSeal
  const cache=ask?.carriers.includes(id)&&!ask.accepted.includes(id)?{id:ask.id,text:ask.text}:null
  return {graves,claims,instanceKey:r.key,dungeonIndex:r.d.index,vaultSites:r.vaultView,brokenCover:r.brokenCover,mode:b.mode,modes:!b.locked&&leader(r)===id?modes:[],cache,
    seals:Object.entries(r.sealHolders).map(([key,id])=>ITEMS[key].name+' · '+(r.awardRealm.players.get(id)?.hero.name??'Reserved')),
    guards:r.guardDelay?.points,consent:g.hero.reviveConsent,allies:!g.hero.hp?ids(living(r)):[]}
}
export function awardWorld(runs){
  if(!runs?.runs)return []
  return [...runs.runs].filter(r=>r.awards).map(r=>({
    dungeon:r.d.index,key:r.key,members:[...r.members],offline:[...new Set([...(r.offline??[]),...ids(players(r))])],
    awards:r.awards,used:[...r.used],tick:r.tick,echo:r.echo,sealHolders:r.sealHolders,brokenCover:r.brokenCover,activations:[...r.activations],catches:[...(r.catches??[])],snuffReady:r.snuffReady,
    cache:r.cache&&{count:r.cache.count,pending:[...r.cache.pending]},guardDelay:r.guardDelay,
    loot:r.loot.filter(p=>p.fireKeyDrop&&p.expiresAt>Date.now()),
    // A shutdown disconnects the current occupants. Idle snapshots must not renew a seat.
    expires:r.expires!=null&&!players(r).length?r.expires:Date.now()+900000,
    monsters:r.monsters.map(({id,hp,maxHp,x,z,home,slot,temporary,encounterId})=>({id,hp,maxHp,x,z,home,slot,temporary,encounterId}))
  }))
}
export function restoreAwards(r,data,realm){
  r.awardRealm=realm
  Object.assign(r,{awards:data.awards,offline:new Set(data.offline),used:new Set(data.used),tick:data.tick,echo:data.echo,brokenCover:data.brokenCover,activations:new Map(data.activations),catches:new Set(data.catches),snuffReady:data.snuffReady,
    sealHolders:data.sealHolders??{},cache:data.cache&&{count:data.cache.count,pending:new Set(data.cache.pending)},guardDelay:data.guardDelay,expires:data.expires})
  for(const p of data.loot??[])if(p.fireKeyDrop&&p.expiresAt>Date.now()){
    if(realm.solo){r.loot.push(p);soloKey([...realm.players.values()][0],r)}
    else if(realm.restoreIcefallKey)realm.restoreIcefallKey(r,p)
    else (r.pendingKeys??=[]).push(p)
  }
  const now=Date.now()
  tickBodies(r,now)
  // Resolve the old roll before the first portal lookup, including surface returns.
  settleDue(r,now)
}
export function restoreAwardWorld(runs,data){
  if(!Array.isArray(data))return
  for(const entry of data)if(entry?.awards&&entry.members?.length<=5&&entry.monsters?.length&&typeof entry.key==='string'&&
    (entry.expires>Date.now()||keepAwards(entry)))runs.restoreAwardRun(entry)
}
export function awardObjective(r,g,item,n){
  if(!r?.awards||g.run!==r||!r.members.has(g.hero.id)||!ITEMS[item]||!Number.isSafeInteger(n)||n<=0)return false
  issue(r,[g.hero.id],item,n,false,g.hero.id)
  return true
}
export function missingSeals(r,g){
  if(!r||r.cache)return []
  const id=g.hero.id
  return Object.keys(r.sealHolders).filter(key=>r.sealHolders[key]===id&&!g.bag.includes(key)&&
    !r.awards.graves.some(b=>b.owner===id&&!b.closed&&b.rows.some(v=>v.left&&v.id===key)))
}
export function reconnectAwards(g){
  const r=g.run,id=g.hero.id
  if(!r)return
  for(const b of r.awards.graves)if(b.owner===id&&b.notices?.length){
    for(const message of b.notices)g.log(message)
    b.notices=[]
  }
  const bodies=r.awards.graves.filter(b=>b.owner===id&&!b.closed)
  if(!g.hero.hp&&!bodies.some(b=>!b.released)){g.respawn();return}
  // A player who respawned elsewhere cannot also accept the old resurrection.
  // Keep the tombstone's rows, original team and absolute recovery deadlines.
  if(g.hero.hp>0)for(const b of bodies)if(!b.released){
    b.released=true
    delete b.original
    if(!b.rows.length)b.closed=true
  }
  for(const key of missingSeals(r,g))if(!storeInBag(g,key,1)){
    g.log('Your seal is reserved. Free a slot and reconnect to collect it.')
    break
  }
}

// Only the host receives combat events. Contributions expire on a full reset.
export function recordContribution(g,type,target,extra){
  const run=g.run
  if(!run||!target)return
  if(type==='damage'&&extra.sourceId!=null){
    if(target.encounterId&&run.members.has(extra.sourceId)&&(extra.amount>0||extra.outcome==='blocked'))
      (target.contributors??=new Set()).add(extra.sourceId)
    if(target.player&&run.members.has(target.id)){
      const foe=run.monsters.find(a=>a.id===extra.sourceId)
      if(foe)(foe.contributors??=new Set()).add(target.id)
    }
  }else if(type==='heal'&&extra.amount>0&&target!==g.hero&&run.members.has(target.id)){
    for(const foe of run.monsters)if(foe.hp>0&&(foe.foe===target.id||target.aggro?.[foe.id]>0))
      (foe.contributors??=new Set()).add(g.hero.id)
  }
}
