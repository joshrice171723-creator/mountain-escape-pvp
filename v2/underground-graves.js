import {ITEMS} from './game.js'
import {PACK_SIZE} from './pack-size.js'
import {baseItemId,legalSockets} from './gear-instances.js'
import {dungeonFloor,dungeonSight} from './dungeons.js'

export function storeInBag(g,id,count){
  const free=PACK_SIZE-g.usedSlots(g.bag)
  if(id==='coins'){
    if(!g.gold&&free<=0)return 0
    g.gold+=count
    return count
  }
  const n=ITEMS[id]?.stackable?(free>0||g.bag.includes(id)?count:0):Math.max(0,Math.min(free,count))
  for(let i=0;i<n;i++)g.bag.push(id)
  return n
}
function equip(g,slot,id){
  if(g.equipped[slot]||!g.meetsRequirement(id))return false
  const set={...g.equipped,[slot]:id}
  if(set.shield&&(ITEMS[set.weapon]?.twoHanded||ITEMS[set.shield]?.offhand&&ITEMS[set.weapon]?.style!=='melee'))return false
  if(set.ring2&&baseItemId(set.ring)===baseItemId(set.ring2)||!legalSockets(set))return false
  g.equipped[slot]=id
  return true
}
function sealReturn(r,row){
  if(!ITEMS[row.id]?.vaultKey||r.cache)return false
  delete r.sealHolders?.[row.id]
  return true
}
function finish(r,body,field){
  for(const row of body.rows)if(row.left){
    const result=field==='destroyed'&&sealReturn(r,row)?'returned':field
    row[result]+=row.left
    row.left=0
  }
  body.closed=true
  delete body.original
}
export function dungeonDeath(g,killer){
  const r=g.run,h=g.hero,now=Date.now(),rows=[]
  const add=(id,n,slot)=>{
    if(!n)return
    const bound=!!(ITEMS[id]?.bound||ITEMS[id]?.instanceId||ITEMS[id]?.tradeable===false)
    rows.push({id,slot,n,left:n,bound,restored:0,owner:0,team:0,destroyed:0,returned:0})
  }
  const original={bag:h.bag,equipped:h.equipped,quiver:h.quiver,packs:h.packs,gold:g.gold}
  for(const [slot,id] of Object.entries(h.equipped))add(id,1,slot)
  const counts=new Map()
  for(const id of h.bag)counts.set(id,(counts.get(id)??0)+1)
  for(const [id,n] of counts)add(id,n)
  if(h.quiver)add(h.quiver.id,h.quiver.n,'quiver')
  for(const [key,p] of Object.entries(h.packs??{}))add(p.id,p.n,'pack:'+key)
  add('coins',g.gold)
  const present=[...r.members].filter(id=>r.awardRealm.players.get(id)?.run===r)
  const team=present.filter(id=>id===h.id||g.sameParty?.(h.id,id))
  const body={id:r.awards.id+'-'+(++r.awards.seq),owner:h.id,name:h.name,team,x:h.x,z:h.z,floor:dungeonFloor(h.x,h.z),
    death:now,opens:now+600000,expires:now+660000,original,rows,released:false,receipts:[],notices:[]}
  r.awards.graves.push(body)
  Object.assign(h,{bag:[],equipped:{},quiver:null,autocast:false,moving:false,dead:.001,hp:0,foe:null,route:null,reviveConsent:false})
  delete h.packs
  g.gold=0
  g.targetId=g.goal=g.request=null
  g.stats()
  g.emit('death',h,{text:(killer?.name??'An enemy')+' defeated you. Your tombstone is private for 10 minutes. It expires after 11 minutes.',drops:[]})
  r.confirmSeal=null
  // A simultaneous lethal volley queues all deaths before the first callback.
  // Wait for every body to be recorded before releasing anyone.
  if(present.every(id=>activeBody(r.awardRealm.players.get(id)))){
    for(const id of present){
      const peer=r.awardRealm.players.get(id)
      if(peer?.run===r&&!peer.hero.hp)peer.respawn()
    }
  }
  g.save()
}
const activeBody=g=>g.run?.awards?.graves.find(b=>b.owner===g.hero.id&&!b.closed&&!b.released)
export function canRestore(g){
  const b=activeBody(g)
  return !!b&&!!b.original&&Date.now()<b.opens
}
export function restoreBody(g){
  if(!canRestore(g))return false
  const b=activeBody(g),{gold,...inventory}=b.original
  Object.assign(g.hero,inventory)
  g.gold=gold
  finish(g.run,b,'restored')
  g.stats()
  return true
}
export function releaseGrave(g){
  const b=activeBody(g)
  if(b){b.released=true;delete b.original;if(!b.rows.length)b.closed=true}
  g.hero.reviveConsent=false
  const r=g.run
  r.detachForTown(g)
  if(!r.offline?.size&&!r.expires)r.expires=Date.now()
  if(!g.run)g.respawn()
}
export function tickBodies(r,now){
  for(const b of r.awards.graves){
    if(b.closed)continue
    const owner=r.awardRealm.players.get(b.owner)
    if(now>=b.opens&&!b.released){
      if(owner?.run===r&&owner.hero.hp<=0)owner.respawn()
      else {b.released=true;delete b.original}
    }
    if(now>=b.expires){finish(r,b,'destroyed');owner?.log('Your tombstone expired.');continue}
    const alert=[630,600,570,540,300].find(t=>now>=b.death+t*1000)
    if(alert&&alert!==b.alert){
      b.alert=alert
      const msg=alert>=600?'Team recovery · '+Math.ceil((b.expires-now)/1000)+'s until destruction.':'Tombstone · '+Math.ceil((b.opens-now)/1000)+'s until team recovery.'
      for(const id of alert>=600?b.team:[b.owner])r.awardRealm.players.get(id)?.log(msg)
    }
  }
}
export function inReach(g,r,b){
  const h=g.hero
  return g.run===r&&h.hp>0&&r.members.has(h.id)&&b.released&&dungeonFloor(h.x,h.z)===b.floor&&
    Math.hypot(h.x-b.x,h.z-b.z)<=1.5&&dungeonSight(h.x,h.z,b.x,b.z)
}
export function graveClaim(g,c){
  const r=g.run,id=g.hero.id,b=r?.awards.graves.find(v=>v.id===c.id)
  if(!b||typeof c.request!=='string'||c.request.length>80||!c.request)return false
  if(b.receipts.some(v=>v.id===id&&v.request===c.request))return true
  const now=Date.now(),owner=b.owner===id
  if(!b.closed&&now>=b.opens&&!b.released)tickBodies(r,now)
  if(b.closed||now>=b.expires||!inReach(g,r,b)||!owner&&(now<b.opens||!b.team.includes(id)))return false
  if(c.index!==-1&&(!Number.isSafeInteger(c.index)||!Number.isSafeInteger(c.count)||c.count<=0))return false
  let transferred=0
  for(const [i,row] of b.rows.entries()){
    if(!row.left||!owner&&row.bound||c.index!==-1&&i!==c.index)continue
    let n=Math.min(row.left,c.index===-1?row.left:c.count)
    if(owner&&row.slot&&row.slot!=='quiver'&&!row.slot.startsWith('pack:')&&equip(g,row.slot,row.id))n=1
    else if(owner&&row.slot==='quiver'&&!g.hero.quiver)g.hero.quiver={id:row.id,n}
    else if(owner&&row.slot?.startsWith('pack:')&&!g.hero.packs?.[row.slot.slice(5)]){
      ;(g.hero.packs??={})[row.slot.slice(5)]={id:row.id,n}
    }else n=storeInBag(g,row.id,n)
    if(!n)continue
    row.left-=n
    row[owner?'owner':'team']+=n
    transferred+=n
    if(!owner){
      const message=g.hero.name+' recovered '+n+' × '+(ITEMS[row.id]?.name??'gold')+'.'
      b.notices.push(message)
      const recipient=r.awardRealm.players.get(b.owner)
      if(recipient){recipient.log(message);b.notices.pop()}
    }
  }
  if(!transferred){g.log('No accessible items fit. Check bag space and ownership.');return false}
  b.receipts.push({id,request:c.request})
  b.closed=b.rows.every(row=>!row.left)
  g.stats()
  g.save()
  return true
}
