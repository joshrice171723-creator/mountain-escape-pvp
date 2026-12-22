import {baseItemId} from './gear-instances.js'
const apex=[
  ['eternalLight','Eternal Light','staff','healing',{magic:140,prayer:145},false],
  ['cataclysmStaff','Cataclysm staff','staff','destruction',{magic:185},true],
  ['worldbreaker','Worldbreaker','greataxe','Titan',{strength:185},true],
  ['twinFangs','Twin Fangs','dagger','Assassin',{attack:145,strength:140},true],
  ['aegis','Aegis','shield','Guardian',{defence:145,hitpoints:140},false],
  ['horizonGreatbow','Horizon greatbow','bow','Deadeye',{ranged:185},true],
  ['bloodboundScythe','Bloodbound scythe','greataxe','Blood',{strength:140,hitpoints:135},true],
  ['judgmentHammer','Judgment hammer','hatchet','Templar',{defence:140,prayer:140},false],
  ['frostweaver','Frostweaver','staff','ice',{defence:135,magic:140},false],
  ['divineConduit','Divine Conduit','staff','support',{prayer:185},false]
]

// These PvP weapons have their own power, aim and interval. A change to
// ordinary level-99 gear must not retune an existing specialist build.
const apexStats={staff:[81,58,2.4],greataxe:[152,49,2.9],dagger:[90,100,1.8],
  bow:[117,64,3],hatchet:[109,53,2.1]}
export function registerApex(item,items){
  for(const [id,name,family,page,gates,twoHanded] of apex){
    const base=items[family+'12']
    const stats={...base.stats}
    if(base.slot==='weapon'){
      const [Power,Accuracy,seconds]=apexStats[family]
      Object.assign(stats,{Power,Accuracy,'Seconds per hit':family==='staff'&&id!=='cataclysmStaff'?3:seconds})
    }
    const [[skill,level]]=Object.entries(gates)
    const flags={requirement:{skill,level,pvp:true,gates},page,twoHanded,
      type:id==='judgmentHammer'?'crush':base.type,baseInterval:stats['Seconds per hit']}
    const icon=id==='judgmentHammer'?'hammer:g':base.icon
    const grip=base.slot==='shield'?'Shield':twoHanded?'Two hands':'One hand'
    const desc=grip+' · '+page+' page'+(id==='eternalLight'?' and Surge':'')+'.'
    item(id,name,18000,base.slot,icon,desc,13,base.style,stats,flags)
  }
}

const collections=[
  ['Solace','eternalLight','magic','prayer','+10% healing'],
  ['Titan','worldbreaker','strength',null,'+8% heavy melee power'],
  ['Guardian','aegis','defence','hitpoints','+8% armor'],
  ['Templar','judgmentHammer','defence','prayer','+5% self healing'],
  ['Assassin','twinFangs','attack','strength','+5 accuracy'],
  ['Deadeye','horizonGreatbow','ranged',null,'Standard weapon range'],
  ['Archmage','cataclysmStaff','magic',null,'+5% spell power'],
  ['Oracle','divineConduit','prayer',null,'+5% barriers'],
  ['Bloodforged','bloodboundScythe','strength','hitpoints','+5% damage below 60% health']
]
export const armorBoxes=collections.flatMap(([role,linked],index)=>['Entry','Veteran'].map((grade,i)=>({
  tier:101+index*2+i,title:role+' '+grade+' Set',
  pieces:['helm','armor','gloves','legs','boots','cape'].map(slot=>'kit'+role+grade+slot).concat(linked)
})))
const slots={helm:'helm',armor:'plate',legs:'legs',gloves:'gloves',boots:'boots',cape:'cape'}
const pieces=new Map()
export const specialistStock=apex.map(([id])=>({id,price:18000,role:'Apex'}))
for(const [role,,first,second,bonus] of collections){
  for(const [slot,base] of Object.entries(slots)){
    for(const veteran of [false,true]){
      const id='kit'+role+(veteran?'Veteran':'Entry')+slot
      const gates={[first]:veteran?(second?115:110):105}
      if(second)gates[second]=veteran?110:105
      const price=veteran?14000:10000
      pieces.set(id,{role,slot,base,gates,bonus,veteran,price})
      specialistStock.push({id,price,role})
    }
  }
}

const shieldVariants={buckler:'Buckler',towerShield:'Tower shield',arcaneShield:'Arcane shield',dragonShield:'Dragon shield',glacialShield:'Glacial shield'}
for(const id of Object.keys(shieldVariants))specialistStock.push({id,price:14000,role:'Shield'})
export function registerCollections(item,items){
  for(const [id,name] of Object.entries(shieldVariants)){
    const base=items.shield12
    const stats={...base.stats}
    if(id==='towerShield')stats.Accuracy=-4
    item(id,name,14000,'shield',base.icon,'Use shared special energy to defend.',13,null,stats,
      {shieldKind:id,requirement:{skill:'defence',level:105,pvp:true}})
  }
  for(const [id,{role,slot,base,gates,bonus,veteran,price}] of pieces){
    const source=items[base+(veteran?12:11)]
    const [[skill,level]]=Object.entries(gates)
    const name=role+(veteran?' veteran ':' entry ')+base
    const desc='Two pieces: '+bonus+'. Requires '+Object.entries(gates).map(([s,n])=>s+' '+n).join(' + ')+'.'
    item(id,name,price,slot,source.icon,desc,13,null,{...source.stats},
      {collection:role,requirement:{skill,level,pvp:true,gates}})
  }
}

const shields=new Set()
export function registerShields(items){
  for(const [id,it] of Object.entries(items)){
    if(it.slot==='shield'&&!it.book&&!it.offhand&&!it.focus)shields.add(id)
  }
}
export function hasShield(actor,unarmored=false){
  return !unarmored&&!actor?.inactive?.includes('shield')&&shields.has(baseItemId(actor?.equipped?.shield))
}
export function collectionBonuses(actor,unarmored=false){
  const counts={},gear=actor?.equipped
  const active=slot=>!unarmored&&!actor?.inactive?.includes(slot)&&baseItemId(gear?.[slot])
  for(const slot of Object.keys(slots)){
    const piece=pieces.get(active(slot))
    if(piece?.slot===slot)counts[piece.role]=(counts[piece.role]||0)+1
  }
  const weapon=active('weapon')
  const linked=collections.find(([role,id])=>counts[role]===6&&active(id==='aegis'?'shield':'weapon')===id)?.[0]??null
  const {Solace=0,Titan=0,Guardian=0,Templar=0,Assassin=0,Deadeye=0,Archmage=0,Oracle=0,Bloodforged=0}=counts
  const hp=actor?.maxHp>0?actor.hp/actor.maxHp:1
  const heavy=actor?.style==='melee'&&/^(greatSword|greataxe|warhammer|worldbreaker|bloodboundScythe|bastionHammer|faultMaul)/.test(weapon)
  const ranged=actor?.style==='ranged',magic=actor?.style==='magic'
  const blood=Bloodforged>=6&&hp<.10?.20:Bloodforged>=5&&hp<.25?.15:
    Bloodforged>=4&&hp<.40?.10:Bloodforged>=2&&hp<.60?.05:0
  return {counts,linked,heavy,
    damage:1+Math.max(blood,heavy&&Titan>=2?.08:0,magic&&Archmage>=2?.05:0),
    armor:Guardian>=2?1.08:1,accuracy:Assassin>=2||ranged&&Deadeye>=3?5:0,
    projectileSpeed:ranged&&Deadeye>=4?1.10:1,
    healing:Solace>=2?1.10:1,selfHealing:Templar>=2?1.05:1,
    leech:Templar>=6?.05:Bloodforged>=3?.02:0,barrier:Oracle>=2?.05:0,
    prayerEfficiency:Templar>=3?.05:0,spellSaving:Solace>=3?.10:0}
}
