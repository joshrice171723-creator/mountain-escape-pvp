import {boneDrop} from './burial.js'
import {MATERIALS} from './equipment.js'

const relics={
  wolf:['thornHowl','Thornhowl','bow:c','ranged',90,11,74,105,7,4],
  golem:['faultMaul','Faultline maul','hammer:f','melee',80,10,79,81,1.8,7],
  wyrm:['nightSpire','Nightspire','staff:g','magic',99,12,36,27,10,5]
}

export function registerRelics(item){
  for(const [species,[id,name,icon,style,Level,tier,Power,Accuracy,Range,ticks]] of Object.entries(relics)){
    item(id,name,6000,'weapon',icon,'A very rare trophy from a high-ranking '+species+'.',
      tier,style,{Level,Power,Accuracy,Range,'Seconds per hit':ticks*6/10},
      {monsterOnly:true,rarity:'Very rare',baseInterval:ticks*6/10,twoHanded:id!=='nightSpire',legacyShield:id!=='nightSpire'})
  }
}

// Existing bars give a predictable return between rare equipment rolls.
// No loot from a private objective or unmined Wyrm seam enters this table.
const mineMaterials={Foreman:'steelBar',Keeper:'mithrilBar',Sentinel:'runiteBar'}
const supplies={wolf:['arrow','food'],golem:['bolt','fireRune'],wyrm:['voidRune','rune']}
const gear=['sword','bow','crossbow','staff','dagger','shortSword','greatSword','greataxe','hatchet','squareShield','roundShield',
  'helm','shield','armor','medHelm','fullHelm','plate','chain','legs','boots','gloves','cape']

const extendedGear=[...gear,'sunAnvil','daybreakBow','sunRod']
const infernalGear=[...gear,'warhammer10']
export const gearPoolSizes=[gear.length,extendedGear.length,infernalGear.length]

export function monsterDrops(a,random=Math.random,meta={}){

  const {species,rank}=a
  const x=a.home?.x??a.x
  const zone=Math.abs(x-700)<=26?2:Math.abs(x-500)<=26?1:0
  const drops=[boneDrop(a)]
  if(a.density?.iceSpider||a.card?.kind==='Training'||a.density?.kind==='training'&&species!=='wyrm')return drops
  if(a.mineSlot){
    const bar=mineMaterials[a.name]??(a.card?.kind==='Vein guard'?['ironBar','steelBar','blacksteelBar','mithrilBar'][Math.min(3,Math.floor(a.level/18))]:null)
    if(bar)drops.push(bar)
  }
  if(a.dragonType){
    const n={baby:1,twin:2,hydra:3}[a.dragonType]
    drops.push(...Array(n*5).fill('fireRune'),...Array(n*3).fill('voidRune'))
  }
  if(a.name==='Skyhold Warden')return [...drops,'food','food',...Array(6).fill('fireRune')]
  if(a.boss){
    meta.rarity='Very rare'
    const reward=a.boss==='selene'?'wyrm':a.boss==='kaia'?'golem':species
    meta.gear=relics[reward][0]
    return [...drops,meta.gear,...Array(20).fill(reward==='wolf'?'arrow':reward==='wyrm'?'voidRune':'fireRune')]
  }
  const supply=supplies[species][random()<.65?0:1]
  drops.push(...Array(supply==='food'?1:2+rank+zone+1).fill(supply))

  // Cumulative per-kill thresholds for very rare, rare, uncommon and common gear.
  const roll=random()*(a.density?.kind==='prize'?.45:a.density?.kind==='loot'?.8:1)
  const grade=roll<.005?3:roll<.03?2:roll<.10?1:roll<.25?0:-1
  if(grade<0)return drops
  meta.rarity=['Common','Uncommon','Rare','Very rare'][grade]
  // Material order follows level requirements. Legacy ID suffixes are out of order.
  // Trail guards inherit rank from patrol space. In the first combat band,
  // keep gear within the other starter guards' range without reducing supplies or bounty.
  const starterGuard=a.districtRole==='reinforcement'&&a.summitStage?.startsWith('reinforcement-')&&
    a.level<=10&&!a.eliteTier&&!a.dragonType&&!a.mineSlot&&!a.encounterId
  const gearRank=starterGuard?Math.min(rank,3):rank
  const ceiling=Math.min(gearRank<7?7:11,gearRank+zone+1)
  const relic=relics[species]
  if(grade===3&&roll<.0025&&MATERIALS[ceiling].level>=relic[4]){
    drops.push(relic[0])
  }else{
    const material=MATERIALS[Math.max(0,ceiling-3+grade)]
    const choices=material.level===70?extendedGear:material.tier===10?infernalGear:gear
    meta.poolSize=choices.length
    const key=choices[Math.floor(random()*choices.length)]
    drops.push(gear.includes(key)?key+material.tier:key)
  }
  meta.gear=drops.at(-1)
  return drops
}

