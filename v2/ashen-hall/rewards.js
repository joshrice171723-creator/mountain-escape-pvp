import {registerUndergroundGear} from '../underground-gear.js'
import {PACK_SIZE} from '../pack-size.js'

const seals=['Guard seal','Thief seal']

export function registerVaultLoot(item,items){
  registerUndergroundGear(items)
  for(const [i,id] of ['guardSeal','thiefSeal'].entries()){
    item(id,seals[i],0,'raw',i?'fireRune':'ring','Carry to the Ledger cache. Consumed on opening or leaving the Vault.',1,null,{},{requirement:null,monsterOnly:true})
    Object.assign(items[id],{bound:true,tradeable:false,vaultKey:true,stackable:false})
  }
  item('sealFragment','Seal fragment',400,'raw','fireRune','Black Ledger treasure. Sell to a merchant for 100 gold each.',1,null,{},{requirement:null,monsterOnly:true})
  items.sealFragment.stackable=true
  item('ledgerSignet','Ledger signet',2400,'ring','ring','The Cinder magistrate’s seal. Protects the hand that carries the ledger.',5,null,{Level:35,Defence:6},{monsterOnly:true,rarity:'Rare'})
}

import {alarmSpawns} from '../dungeon-encounters.js'
import {dungeonSight} from '../dungeons.js'
const keys=['guardSeal','thiefSeal']
const near=(g,p)=>Math.hypot(g.hero.x-p.x,g.hero.z-p.z)<=1.55&&dungeonSight(g.hero.x,g.hero.z,p.x,p.z)
const roster=r=>[...r.awardRealm.players.values()].filter(g=>g.run===r&&g.hero.hp>0&&r.members.has(g.hero.id))
const held=(r,party)=>keys.map(key=>party.find(g=>r.sealHolders[key]===g.hero.id&&g.bag.includes(key)))
function collect(g,r){
  if(!r.cache.pending.has(g.hero.id)){g.log('You have no pending share.');return false}
  if(!g.bag.includes('sealFragment')&&g.usedSlots(g.bag)>=PACK_SIZE){g.log('Free one bag slot. Your share is reserved.');return false}
  r.cache.pending.delete(g.hero.id)
  g.bag.push(...Array(r.cache.count).fill('sealFragment'))
  g.log('Received '+r.cache.count+' seal fragment(s).')
  g.save()
  return true
}
export function vaultGate(g,r,p){
  const report=text=>{g.log(text);return false}
  if(p.name==='Vault rappel')return g.agilityLevel>=60||report('Vault rappel requires Agility 60.')
  if(p.kind!=='objective'||g.hero.hp<=0||!near(g,p))return false
  const party=roster(r),id=g.hero.id
  if(seals.includes(p.name)){
    if(r.cache)return report('The cache is open.')
    const key=keys[seals.indexOf(p.name)]
    if(r.sealHolders[key])return report(p.name+' is already reserved.')
    if(g.usedSlots(g.bag)>=PACK_SIZE)return report('Free one bag slot to carry the seal.')
    r.sealHolders[key]=id
    g.bag.push(key)
    for(const peer of party)peer.log(g.hero.name+' took the '+p.name+'. Cache northwest · '+(PACK_SIZE-g.usedSlots(g.bag))+' bag spaces left.')
    g.save()
    return false
  }
  if(p.name!=='Ledger cache')return false
  if(r.cache){collect(g,r);return false}
  const owners=held(r,party)
  if(!owners.includes(g))return report('A living seal carrier must open the cache.')
  if(r.confirmSeal)return report('Awaiting a decision from the seal carriers.')
  const count=owners.filter(Boolean).length
  const carriers=[...new Set(owners.filter(Boolean).map(p=>p.hero.id))]
  const text=owners.map((owner,i)=>seals[i]+' · '+(owner?.hero.name??'absent')).join(' / ')+
    '. '+count+' fragment(s) each for '+party.map(p=>p.hero.name).join(', ')+
    (count===2?'. Two guards will attack.':'. Opening now forfeits the second fragment.')
  r.confirmSeal={id:r.awards.id+'-'+(++r.awards.seq),opener:id,carriers,accepted:[],text,gate:p,
    owners:owners.map(p=>p?.hero.id),party:party.map(p=>p.hero.id),until:r.tick+10}
  return false
}
export function confirmCache(g,r,cmd){
  const ask=r.confirmSeal,id=g.hero.id
  if(!ask||ask.id!==cmd.id||r.cache||!ask.carriers.includes(id)||ask.accepted.includes(id)||r.tick>=ask.until)return false
  if(cmd.choice!=='Open now'){r.confirmSeal=null;return true}
  ask.accepted.push(id)
  if(ask.accepted.length<ask.carriers.length)return true
  const party=roster(r),owners=held(r,party),opener=party.find(p=>p.hero.id===ask.opener)
  r.confirmSeal=null
  if(!opener||!near(opener,ask.gate)||party.length!==ask.party.length||
    party.some(p=>!ask.party.includes(p.hero.id)||p!==opener&&!opener.sameParty(opener.hero.id,p.hero.id))||
    owners.some((p,i)=>p?.hero.id!==ask.owners[i])||opener.usedSlots(opener.bag)>PACK_SIZE){
    g.log('The party or seals changed. Inspect the cache again.')
    return false
  }
  owners.forEach((p,i)=>{if(p)p.bag.splice(p.bag.indexOf(keys[i]),1)})
  r.sealHolders={}
  r.used.add(ask.gate.name)
  r.cache={count:owners.filter(Boolean).length,pending:new Set(ask.party)}
  if(r.cache.count===2)r.guardDelay={tick:r.tick+4,points:alarmSpawns.map(({x,z})=>({x,z}))}
  for(const peer of party)if(peer!==opener){peer.log('Claim your share in the northwest chamber.');peer.save()}
  return collect(opener,r)
}
export function tickCache(r,party){
  if(r.confirmSeal&&r.tick>=r.confirmSeal.until)r.confirmSeal=null
  if(!r.guardDelay||r.tick<r.guardDelay.tick)return
  const points=r.guardDelay.points
  while(points.length){
    const p=points[0]
    if([...party.map(g=>g.hero),...r.monsters].some(a=>a.hp>0&&Math.hypot(a.x-p.x,a.z-p.z)<1.5))return
    r.spawnAlarm(p)
    points.shift()
  }
  delete r.guardDelay
}
