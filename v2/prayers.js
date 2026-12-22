export const prayers=[
 ['melee','Blade','Protection',43,'sword','Block ordinary monster melee attacks. Reduce matching player, elite, dungeon and special hits by 40%. Floor hazards bypass protection.'],
 ['ranged','Volley','Protection',40,'bow','Block ordinary monster ranged attacks. Reduce matching player, elite, dungeon and special hits by 40%. Floor hazards bypass protection.'],
 ['magic','Arcane','Protection',37,'staff','Block ordinary monster magic attacks. Reduce matching player, elite, dungeon and special hits by 40%. Floor hazards bypass protection.'],
 ['focus','Focus','Offensive',5,'xp','Increase the attack roll by 8%.'],
 ['stone','Stoneguard','Defensive',12,'shield','Reduce incoming attack damage by 10%.'],
 ['mend','Renew','Restoration',20,'heart','Restore 1 health every 6 seconds.'],
 ['stride','Stride','Pursuit',30,'boots','Spend 30% less run energy.'],
 ['divine','Ascend','Divine',100,'prayer','Members · Deal 12% more attack damage.']
].map(([id,name,group,level,pic,desc],i)=>({id,name,group,level,pic,desc,slot:i<3?0:1}))
// Each path has three ranks. A stronger blessing costs more per second.
const paths=[
 ['edge','Edge','melee','sword',3,19,47],
 ['flight','Flight','ranged','bow',4,22,49],
 ['ember','Ember','magic','staff',6,24,52],
 ['bastion','Bastion','melee','shield',8,27,58],
 ['canopy','Canopy','ranged','cape',10,32,62],
 ['veil','Veil','magic','spells',14,36,67],
 ['wind','Tailwind',null,'boots',16,42,75]
]
// The third rank keeps its pure build effect. A fighter who also trains
// Defence unlocks the top version in that same slot.
const advanced={
  edge3:{level:70,aim:20,power:23,defence:25},
  flight3:{level:74,aim:20,power:23,defence:25},
  ember3:{level:77,aim:25,power:4,defence:25}
}
for(const [kind,label,style,pic,...levels] of paths){
 const guard=['bastion','canopy','veil'].includes(kind)
 levels.forEach((level,i)=>{
   const percent=(kind==='wind'?[15,35,45]:guard?[7,14,19]:style==='magic'?[1,2,3]:[5,10,15])[i]
   const id=kind+(i+1),high=advanced[id]
   const aim=guard||kind==='wind'||style==='melee'?0:[5,10,15][i]
   const base=kind==='wind'?'Spend '+percent+'% less run energy.':guard?'Reduce incoming '+style+' damage by '+percent+'%.':
     style==='magic'?'Magic accuracy +'+aim+'%, spell damage +'+percent+'%.':
     style==='ranged'?'Ranged accuracy and strength +'+percent+'%.':'Melee strength +'+percent+'%.'
   const desc=base+(high?' At Prayer '+high.level+' and Defence 70 instead gain +'+high.aim+'% accuracy, +'+high.power+'% '+(style==='magic'?'spell damage':'strength')+' and +25% Defence.':'')
   prayers.push({id,name:label+' '+['I','II','III'][i],level,slot:1,pic,desc,style,rank:i+1,aim,power:percent,
     group:kind==='wind'?'Pursuit':guard?'Defensive':'Offensive',factor:1+(guard||!style?-1:1)*percent/100,drain:[.45,.8,1.25][i]})
 })
}
prayers.sort((a,b)=>a.level-b.level)
const index=new Map(prayers.map(p=>[p.id,p]))
const none={aim:0,power:0,defence:0}
export function combatPrayer(game,actor){
  const p=index.get(actor.blessing)
  if(!p?.factor||p.group!=='Offensive')return none
  const high=advanced[p.id]
  const levels=actor===game.hero?game.levels:actor.training?.levels
  const qualified=high&&(levels?.prayer??actor.playerPrayer)>=high.level&&
    (levels?.defence??actor.playerDefence/1.5)>=70
  return qualified?{...high,style:p.style}:p
}
export function prayerFactor(id,style,group){
 const p=index.get(id)
 return p?.factor&&p.group===group&&p.style===style?p.factor:1
}
export const activePrayers=h=>[h.ward||null,h.blessing||null]
export const availablePrayer=(g,p)=>!!p&&(g.testUnlock||(g.levels.prayer>=p.level&&(p.id!=='divine'||g.iceMember)))
export function applyPrayer(g,input){
 const h=g.hero
 if(!h.hp)return false
 const next=activePrayers(h)
 if(Array.isArray(input)){
   if(input.length!==2)return false
   for(let i=0;i<2;i++){
     const id=input[i]
     if(id!==null&&!availablePrayer(g,prayers.find(p=>p.id===id&&p.slot===i)))return false
     next[i]=id
   }
 }else{
   const p=prayers.find(p=>p.id===input)
   if(!availablePrayer(g,p))return false
   next[p.slot]=next[p.slot]===input?null:input
 }
 if((h.wardCharge??100)<=0&&next.some((id,i)=>id&&id!==activePrayers(h)[i])){
   g.log('Prayer is empty.');return false
 }
 h.ward=next[0];h.blessing=next[1]
 if(h.blessing!=='mend')h.prayerHeal=0
 return true
}
export function tickPrayer(g,a,dt){
 if(a.hp<=0){a.ward=a.blessing=null;a.prayerHeal=0;return}
 if(a.ward&&!availablePrayer(g,index.get(a.ward)))a.ward=null
 if(a.blessing&&!availablePrayer(g,prayers.find(p=>p.id===a.blessing)))a.blessing=null
 const drain=6-3*Math.min(1,(g.levels.prayer||1)/99)
 const rate=(a.ward?drain:0)+(a.blessing?drain*(index.get(a.blessing)?.drain??(a.blessing==='divine'?1.4:.75)):0)
 // Keep the fractional charge on the actor through every channel switch.
 const charge=(a.wardCharge??100)+dt*(rate?-rate:3)
 a.wardCharge=charge<1e-9?0:Math.min(100,charge)
 if(a.blessing==='mend'){
   a.prayerHeal=(a.prayerHeal||0)+dt
   if(a.prayerHeal>=6-1e-8){a.prayerHeal=Math.max(0,a.prayerHeal-6);if(a.hp<a.maxHp)g.heal(a,1)}
 }else a.prayerHeal=0
 if(!a.wardCharge){a.ward=a.blessing=null;a.prayerHeal=0}
}
