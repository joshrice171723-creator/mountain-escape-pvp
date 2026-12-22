import {PACK_SIZE} from './pack-size.js'
export const arenaRanks=['Spectator','Vanguard','Champion','Legend']
export const victories=p=>(p?.duelWins||0)+(p?.arenaKills??p?.pvp??0)
export function earnedRank(p){
  const n=victories(p)
  return n>=50?3:n>=20?2:n>=5?1:0
}
export const regalia=[
  {id:'dawn',rank:1,title:'Dawn Sentinel',cape:'Sunrise mantle',color:'#e59336',price:500,floor:37},
  {id:'storm',rank:1,title:'Storm Herald',cape:'Tempest mantle',color:'#38bce8',price:750,floor:37},
  {id:'crown',rank:2,title:'Crown Duelist',cape:'Imperial mantle',color:'#ac72ea',price:1500,floor:45},
  {id:'zenith',rank:3,title:'The Undying Sun',cape:'Zenith mantle',color:'#ffe184',price:3000,floor:45}
]
export function atAtelier(h){
  if(!(h?.hp>0)||h.dead>0||!(Math.abs(h.x)<=4))return 0
  if(h.galleryY===37&&Math.abs(h.z-249)<=5)return 37
  if(h.galleryY===45&&Math.abs(h.z-115)<=5)return 45
  return 0
}

// Spending the last coin frees the stack's slot for the purchased item.
export function royalGearLock(g,offer,rank){
  if(rank<2)return 'Champion rank requires 20 victories.'
  if(!g.meetsRequirement(offer.id))return 'Skill requirement not met.'
  if(!(g.gold>=offer.price))return 'Not enough gold.'
  if(g.usedSlots(g.bag)-Number(g.gold===offer.price)>=PACK_SIZE||g.bag.length>=10000)return 'Inventory full.'
  return ''
}
