// The ordinary 'bones' id is also used by existing saves and market offers.
// All sizes are usable at Prayer 1. One creature still drops one set.
export const bones=[
  ['smallBones','Small bones',6,'Rats and small creatures'],
  ['bones','Bones',28,'Ordinary creatures'],
  ['largeBones','Large bones',105,'Large beasts and veteran guards'],
  ['giantBones','Giant bones',280,'Giants and deep mine creatures'],
  ['colossalBones','Colossal bones',540,'Elites and the strongest monsters'],
  ['wyrmBones','Wyrm bones',800,'Adult wyrms and dragons']
]
export function boneDrop(a){
  const level=a.level??a.beastSkill??(a.rank||1)*10
  if(a.dragonType==='baby')return 'largeBones'
  if(a.dragonType||a.species==='wyrm'&&(level>=55||a.form==='fireDragon'||a.form==='iceDragon'))return 'wyrmBones'
  if(a.boss||a.kind==='Boss'||a.card?.kind==='Silver'||a.eliteTier)return 'colossalBones'
  if(a.density?.iceSpider||/\b(rat|cricket|grub)\b/i.test(a.name)||level<=5)return 'smallBones'
  if(level>=78)return 'colossalBones'
  if(level>=50||level>=35&&a.form==='golem')return 'giantBones'
  if(level>=22||a.form==='golem'||a.species==='wyrm')return 'largeBones'
  return 'bones'
}
// Trivial prey cannot replace a meal. Even at 99 a kill heals less than trout.
export const prayerLimit=level=>Math.min(3,Math.ceil(level/40))
export const killHealing=(level,hp)=>Math.max(0,Math.min(prayerLimit(level),Math.floor((hp||0)/35)))
