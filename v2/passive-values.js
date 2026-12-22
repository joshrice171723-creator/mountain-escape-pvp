import {hasShield} from './apex-gear.js'
// Count confirmed attacks and paid casts, independent of the last mastery button.
export function recordMeleeHit(actor,damage){
 const p=actor.masteryPassives?.find(p=>p.id==='S05')
 if(!p)return
 if(damage>0&&p.hit)p.activeFor=4
 p.hit=damage>0
}
export function recordSpellCast(actor){
 const p=actor.masteryPassives?.find(p=>p.id==='M08')
 if(!p)return
 if(p.castWindow>0)p.activeFor=4
 p.castWindow=5
}
export function tickPassiveStreaks(actor,dt,inCombat){
 for(const p of actor.masteryPassives??[]){
  if(p.id!=='S05'&&p.id!=='M08')continue
  if(!inCombat||actor.hp<=0)p.hit=false
  if(p.activeFor>0)p.activeFor=actor.hp>0?Math.max(0,p.activeFor-dt):0
  if(p.castWindow>0)p.castWindow=actor.hp>0?Math.max(0,p.castWindow-dt):0
 }
}
export function passiveBonus(a,key,b,w){
 let best=0
 for(const p of a?.masteryPassives||[]){
  const id=p.id
  // Sacred thread and its replacements share the grace family with healing.
  const type=p.type==='grace'&&['P02','P08','P12'].includes(id)?'ward':p.type
  if(type!==key)continue
  if(p.branch.length>1&&(!a.masteryBranch?.id.startsWith(p.branch)||!/^\D+\d+$/.test(a.masteryBranch.id)))continue
  if(p.branch.length===1){
   if('AS'.includes(p.branch[0])&&a.style!=='melee'||p.branch==='M'&&a.style!=='magic'||p.branch==='R'&&a.style!=='ranged')continue
   if(['S02','S12'].includes(id)&&!w?.twoHanded||['A05','A11'].includes(id)&&w?.twoHanded)continue
   if(id==='S08'&&!(b?.hp<b?.maxHp*.3)||id==='D02'&&!hasShield(a)||id==='D05'&&b?.style==='magic'||id==='D08'&&b?.style==='melee')continue
   if(id==='S11'||id==='R11'&&a.moving||id==='R05'&&(!b||Math.hypot(a.x-b.x,a.z-b.z)<=12))continue
   if((id==='S05'||id==='M08')&&!(p.activeFor>0))continue
  }
  best=Math.max(best,p.power)
 }
 return best
}
