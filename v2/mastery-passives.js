import {MASTERIES,masteryEligible,masteryScale} from './mastery.js'
const byId=new Map(MASTERIES.map(r=>[r.id,r]))
export function defaultMasteryLoadout(g){
 const open=MASTERIES.filter(r=>r.implemented&&r.slot!=='passive'&&!['DP01M','DP03M','Vanish'].includes(r.id))
 .filter(r=>masteryEligible(g,r))
 return [...open.filter(r=>r.slot==='active').slice(0,6),...open.filter(r=>r.slot==='ultimate').slice(0,1)].map(r=>r.id)
}
export function acceptLoadout(g,ids,read=false){
 const result=[],limits={active:6,passive:3,ultimate:1}
 if(!Array.isArray(ids)||ids.length>10||new Set(ids).size!==ids.length)return read?[]:false
 for(const id of ids){
  const r=byId.get(id)
  if(id==='Vanish'&&ids.includes('AS03')){if(read)continue;return false}
  if(!r?.implemented||!masteryEligible(g,r)||--limits[r.slot]<0||(/^DP0[13]M$/.test(id)&&ids.includes(id.slice(0,-1)))){
   if(read)continue
   return false
  }
  if(r.slot==='passive'){
   // A gear or level change rebuilds stats mid-combo. Unequipping drops that passive's history.
   const prior=(id==='S05'||id==='M08')&&g.hero?.masteryPassives?.find(p=>p.id===id)
   result.push({...prior,id,branch:r.branch,type:r.effect_family,power:masteryScale(g,r)})
  }
 }
 return read?result:true
}
export {passiveBonus} from './passive-values.js'
