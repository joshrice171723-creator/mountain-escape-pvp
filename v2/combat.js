import {pvpImpact} from './pvp-impact.js'
import {effectiveLevel,physicalMax,spellMax,hitChance,meanHit} from './hit-calculation.js'
import {combatPrayer} from './prayers.js'
import {boostPoints} from './magic.js'
import {armorProfile} from './armor-profiles.js'
import {projectileFor,prepareLauncher} from './ammunition.js'
import {monsterMeleeType,creatureProfile,weaknessText} from './creature-armor.js'
import {period} from './gameplay-clock.js'
import {specialistResistance} from './specialist-effects.js'
import {offenseArmor,offenseAim} from './mastery-offense.js'
import {passiveBonus} from './passive-values.js'
export const stances=['accurate','aggressive','defensive','balanced']
const types=['stab','slash','crush','ranged','magic']
export function prepareEquipment(items){
  for(const [id,it] of Object.entries(items)){
    const icon=it.icon.split(':')[0]
    if(it.slot==='weapon'){
      if(it.style==='ranged'){
        if(/siege bow|warbow/i.test(it.name))it.twoHanded=true
        prepareLauncher(id,it,items)
      }
      it.type??=it.style!=='melee'?it.style:
        /hammer|mace|maul|anvil|club/i.test(icon)?'crush':
        /dagger|knife|spear|rapier|shortSword|pick/i.test(icon+' '+it.name)?'stab':
        /hammer|mace|maul|anvil|club/i.test(icon+' '+it.name)?'crush':'slash'
      if(it.style==='magic'){
        // Staff power governs a physical bash. Only the explicit percentage
        // can raise a spell's base hit. The same stave can have different aim.
        if(id==='foxRod'||id==='riftRod'){
          it.supplies=id==='foxRod'?'fireRune':'rune'
          it.desc+=' Supplies '+(id==='foxRod'?'Fire':'Air')+' when a spell uses multiple rune types.'
        }
        const grade=it.requirement?.level||0
        const extra={underKilnfocus:2,underRedcrozier:3,underPrismaticfocus:2,sunRod:2,nightSpire:2}
        it.stats['Spell damage %']=grade>99?Math.floor((it.stats.Power||0)/5):
          (grade<50?0:grade<60?2:grade<70?5:grade<80?8:grade<90?10:grade<99?12:15)+(extra[id]||0)
        it.stats['crush accuracy']=Math.round(it.stats.Power*.9)
      }
      if(it.style==='melee'){
        const primary=it.stats.Accuracy||0
        const secondary=it.type==='stab'?'slash':it.type==='slash'&&(it.twoHanded||icon==='hatchet')?'crush':'stab'
        const other=/^(dagger|greatSword)\d+$/.test(id)?-4:-2
        for(const kind of types.slice(0,3)){
          it.stats[kind+' accuracy']=kind===it.type?primary:kind===secondary?it.secondaryAim??Math.floor(primary/2):other
        }
        if(!it.baseInterval)it.stats['Seconds per hit']=it.twoHanded?3.6:/dagger|knife/i.test(icon)?1.8:it.type==='crush'?3:2.4
      }
    }
    if(it.slot==='weapon'&&!it.baseInterval&&it.stats['Seconds per hit']){
      const base=it.baseInterval??=it.stats['Seconds per hit']
      const factor=base<=1.5?.91:base<1.8?.88:.81
      it.stats['Seconds per hit']=Math.round(base*factor*20)/20
    }
    const plate=icon==='plate',chain=icon==='chain'
    it.weight=it.twoHanded?6:plate?12:({armor:7,helm:3,shield:4,legs:5,boots:2,gloves:1,cape:1,weapon:it.offhand?1:3}[it.slot]||0)
    if(it.slot==='armor'){
      if(plate)it.aimByStyle={ranged:-6,magic:-10}
      else if(chain)it.aimByStyle={magic:-3}
      else if(it.stats['Ranged power']){it.weight=5;it.aimByStyle={ranged:3}}
      else if(it.stats['Magic power']){it.weight=3;it.aimByStyle={magic:4}}
    }
    if(icon==='medHelm')it.weight=1
    if(icon==='fullHelm')it.weight=5
    if(icon==='roundShield')it.weight=2
    if(icon==='squareShield')it.weight=5
    if(armorProfile(id,it,icon))continue
    const factors=icon==='medHelm'?[.8,.9,.7,.7,.9]:icon==='fullHelm'?[1.1,1.15,.95,1.15,.3]:
      icon==='roundShield'?[.8,1.3,1.2,.7,.55]:icon==='squareShield'?[1.3,.9,.7,1.4,.45]:plate?[1.3,1.6,.3,1.4,0]:chain?[.6,1.3,1,1,.7]:
      it.stats['Magic power']?[.6,.6,.6,.5,1.6]:it.stats['Ranged power']?[.7,.8,.8,1,1.4]:[1,1,1,1,.55]
    it.resistances=Object.fromEntries(types.map((t,i)=>[t,Math.round((it.stats.Defence||0)*factors[i])]))
  }
}
export function applyArmor(a,active,items){
  const worn=Object.values(active).map(id=>items[id])
  a.weight=worn.reduce((n,it)=>n+it.weight,0)
  a.resistances=Object.fromEntries(types.map(t=>[t,worn.reduce((n,it)=>n+it.resistances[t],0)]))
}
import {combatSet} from './sets.js'
import {collectionBonuses} from './apex-gear.js'
export function combatStats(game,items,spells,opponent,a,mastery=false,release,ammoId,display=true){
  const b=opponent||{rank:1},hero=a===game.hero
  const w=a.armed?items[a.equipped.weapon]:null,off=a.inactive?.includes('shield')?null:items[a.equipped?.shield]
  const style=a.style,stance=a.stance||'balanced'
  const creature=!!a.species&&!a.training&&!a.rosterId,beast=!!b.species&&!b.training&&!b.rosterId&&!b.player
  const profile=beast&&!creature?creatureProfile(b.name,b.form??b.species,b.mineSlot):null
  const bolt=style==='ranged'&&w?.ammo==='bolt'
  const boltWeak=bolt&&profile?.bolts
  const armorPierce=bolt&&(boltWeak||profile?.family==='plate'||profile?.family==='scales')?(w.heavyBolt?65:40):0
  const type=style==='magic'||style==='ranged'?style:w?.style==='magic'?'crush':
    w?.type||(creature?monsterMeleeType(a):'crush')
  const spellId=!mastery&&style==='magic'?(hero?game.spell:a.spell):null
  const mods=game.combatModifiers?.(a,b)||{}
  const vaultReview=hero&&game.vaultReview&&game.run?.d.index===7&&game.run.monsters.includes(b)
  const skill=k=>(vaultReview?78:hero?game.levels[k]:a.training?.levels[k]??a.beastSkill??a.rank??1)+boostPoints(a,k)
  const unarmored=hero&&game.duelRules?.()?.unarmored
  let accuracyBonus=w?.stats[type+' accuracy']??w?.stats.Accuracy??a.attackBonus??0
  if(!unarmored)for(const slot in a.equipped){
    if(!a.inactive?.includes(slot))accuracyBonus+=items[a.equipped[slot]]?.aimByStyle?.[style]||0
  }
  const attack=skill(style==='melee'?'attack':style)
  const equipmentMod=collectionBonuses(a,hero&&game.duelRules?.()?.unarmored)
  const j=a.jewels||{}
  const aim=attack+accuracyBonus+equipmentMod.accuracy+offenseAim(a,b)+passiveBonus(a,'aim')+(j.accuracy||0)+(off&&!off.offhand?off.stats.Accuracy||0:0)
  const power=(mastery==='AM01'||mastery==='TASM')?Math.floor((skill('strength')+skill('magic'))/2):skill(style==='melee'?'strength':style)
  const technique=release===undefined?(a.specialQueued&&a.specialWeapon===a.equipped?.weapon?w?.special:null):release
  const piercing=technique?.pierce||0,against=technique?.guardType??type
  const resistance=b.resistances?.[against]??b.defence??0
  // Piercing positive armour cannot make negative magic defence stronger.
  const armor=unarmored?0:resistance<0?Math.max(-63,resistance):Math.floor(resistance*specialistResistance(b)*
    (1-(a.jewels?.armorIgnore||0))*collectionBonuses(b).armor*offenseArmor(a,b,mastery)*(1+(b.jewels?.armor||0))*(1-piercing)*(1-armorPierce/100))
  const trained=b===game.hero?game.levels.defence:b.training?.levels.defence??(b.playerDefence!=null?b.playerDefence/1.5:b.beastSkill??b.rank??1)
  const blessing=combatPrayer(game,a),protection=combatPrayer(game,b)
  const aimPrayer=blessing.style===style?blessing.aim:0
  const defence=trained+boostPoints(b,'defence')
  const magicDefence=(b===game.hero?game.levels.magic:b.training?.levels.magic??b.playerMagic??b.beastMagic??b.beastSkill??trained)+boostPoints(b,'magic')
  const guardedDefence=Math.floor(defence*(100+(protection.defence||0))/100)
  const guardedMagic=protection.style==='magic'?Math.floor(magicDefence*(100+protection.aim)/100):magicDefence
  const defend=style!=='magic'?guardedDefence:beast?magicDefence:Math.floor((7*guardedMagic+3*guardedDefence)/10)
  const exposure=(b.fragile>0?2/3:1)*(1-(spells[spellId]?.pierce||0))*(spellId==='comet'?.75:1)
  const aimLevel=creature?attack+9:effectiveLevel(attack,aimPrayer,stance==='accurate'?3:stance==='balanced'?1:0)
  const defenceLevel=beast?defend+9:effectiveLevel(defend,0,b.stance==='defensive'?3:b.stance==='balanced'?1:0)
  const set=combatSet(a,unarmored)
  const spell=spells[spellId]
  const element=profile?.element&&spell?.school===profile.element?profile.percent:0
  const matchedBonus=element||(boltWeak?25:profile?.type===type?profile.bonus:0)
  const baseRoll=Math.floor(aimLevel*Math.max(0,64+aim-attack)*(technique?.attackPercent??100)/100*
    (set===12?1.45:set===11?1.15:1)*(a.blessing==='focus'?1.08:1))
  const opening=style==='melee'&&profile?.type===type?profile.floor||0:0
  const aimBonus=element||(boltWeak?20:opening?profile.bonus:0)
  const attackRoll=baseRoll+Math.floor(baseRoll*aimBonus/100)
  const defenceRoll=Math.floor(defenceLevel*(64+armor)*exposure)
  const chance=hitChance(attackRoll,defenceRoll)
  const accuracy=Math.min(1,Math.max(0,chance*(mods.accuracy??1)))
  const seconds=w?.stats['Seconds per hit']||(creature?1.8:style==='magic'?3:2.4)
  const rapid=style==='ranged'&&stance==='aggressive'&&period(seconds)>2
  const baseSpeed=(seconds-(rapid?.6:0))*(a.jewels?.modifierSpeed??1)*(mods.speed??1)
  const rawSpeed=set===8||set===11?Math.max(1,period(baseSpeed)-1)*.6:baseSpeed
  const gear=unarmored?0:a.gearPower||0
  const offHand=!unarmored&&w?.style==='melee'&&!w.twoHanded&&off?.offhand&&(!hero||game.meetsRequirement(a.equipped.shield))?
    .18*Math.min(1,off.stats.Power/Math.max(1,w.stats.Power)):0
  const prayer=blessing.style===style?blessing.power:0
  const powerBonus=gear+(j.power||0)+(style==='melee'?(j.physicalPower||0):0)
  const ammo=style==='ranged'&&w?.ammo?(ammoId??projectileFor(a,w.ammo)):null
  const ammoBonus=ammo?Math.min(w.ammoCap,items[ammo]?.stats['Ranged strength']??0):0
  const ammoRecovery=ammo&&!unarmored&&!a.inactive?.includes('cape')?items[a.equipped?.cape]?.recoverAmmo||0:0
  const strengthBonus=(w?.launcherPower??w?.stats.Power??0)+ammoBonus+powerBonus
  const spellPercent=(w?.stats['Spell damage %']||0)+powerBonus+prayer
  const normalHit=creature?Math.max(1,Math.round((power+7)*.115+gear*.13+(spell?.damage||0)*.12)):
    spell?spellMax(spell.damage,spellPercent):physicalMax(style,power,strengthBonus,stance,prayer)
  // Deliberate damage modifiers are separate from the normal roll.
  const baseHit=Math.max(1,Math.round(normalHit*(1+offHand)*(a.weaken>0?.75:1)*
    (spellId==='eclipse'&&b.hp<b.maxHp*.3?1.3:1)*(mods.damage??1)*(a.blessing==='divine'?1.12:1)))
  const kitHit=Math.max(1,Math.round(baseHit*equipmentMod.damage*(1+(j.damage||0)+(style==='melee'&&w?.twoHanded?(j.heavyDamage||0):0))*
    (1-passiveBonus(b,'guard',a)/100)*(set===9?1.25:set===11?1.15:set===12?1.05:1)))
  // Retain fractional mastery gains across rolls without fractional HP.
  const points=kitHit*passiveBonus(a,'power',b,w)
  const extraChance=points%100/100
  // Only matching melee hits can use the mine opening. Never add more
  // than the weapon's own hit cap, and keep the larger late-game bonus.
  const hitAt=n=>n+Math.max(Math.min(n,opening),Math.floor((element?spell.damage:n)*matchedBonus/100))
  const lowHit=hitAt(kitHit+Math.floor(points/100))
  const beforeOpening=kitHit+Math.ceil(points/100)
  const maxHit=hitAt(beforeOpening)
  const pvp=display&&!!((hero||a.player||a.training||a.rosterId)&&(b===game.hero||b.player||b.training||b.rosterId))
  const ward=b.ward===style&&b.wardCharge>0
  const preview=raw=>pvp?pvpImpact(raw,ward):raw
  const expected=cap=>{
    if(!pvp||!ward&&cap<=40)return meanHit(cap)
    let sum=preview(1)
    for(let n=1;n<=cap;n++)sum+=preview(n)
    return sum/(cap+1)
  }
  const average=expected(lowHit)*(1-extraChance)+expected(maxHit)*extraChance
  const minHit=1
  const windup=spell?.castTicks||0
  const speed=(period(rawSpeed)+windup)*.6
  return {set,windup,previewMax:preview(maxHit),previewLow:preview(lowHit),ammoBonus,ammoRecovery,ammoId:ammo,ammoName:items[ammo]?.name,
    weakness:profile?weaknessText(profile):'',matchedBonus,openingGain:opening?maxHit-beforeOpening:0,armorPierce,lowHit,extraChance,maxHit,minHit,accuracy,accuracyBonus,speed,baseSpeed,rawSpeed,attackRoll,defenceRoll,normalHit,
    strengthBonus:spell||creature?undefined:strengthBonus,spellPercent:spell&&!creature?spellPercent:undefined,
    targetArmor:b.species?b.resistances:undefined,resistances:a.resistances,dps:accuracy*average/speed,weight:a.weight,type,stance}
}





