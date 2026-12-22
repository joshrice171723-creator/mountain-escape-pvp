import {rollHit} from './hit-calculation.js'
import {ticks,STEP,period,recoveryTicks} from './gameplay-clock.js'
import {anyHitCell,applyRoot} from './combat-grid.js'
import {hasGlyph} from './glyphs.js'
import {modifierParry} from './gear-modifiers.js'
import {hasShield} from './apex-gear.js'
import {gearPalette} from './gear-colors.js'

// A main-hand technique plus a material effect. Energy belongs to the player and survives weapon swaps.
const costs={dagger:25,shortSword:30,hatchet:35,sword:40,bow:45,shortBow:35,heavyCrossbow:60,greataxe:45,staff:45,hammer:50,greatSword:50,crossbow:50}
const techniques={
  sword:['Cleave','Deal 25% extra damage.',{damage:1.25}],
  shortSword:['Feint','Gain 15 points of accuracy.',{aim:.15,recovery:.8}],
  hatchet:['Hook','Slow the target for 3s and deal 15% extra damage.',{slow:3,slowFactor:.75,damage:1.15}],
  greataxe:['Sunder','Break guard for 4s and deal 20% extra damage.',{fragile:4,damage:1.2}],
  greatSword:['Earthsplitter','Deal 40% extra damage.',{damage:1.4,recovery:1.2}],
  dagger:['Quickfang','Strike again sooner.',{recovery:.65}],
  hammer:['Shatter','Break guard for 6s and deal 15% extra damage.',{fragile:6,damage:1.15}],
  shortBow:['Scattershot','Fire two 60% arrows. Slow by 20% for 2s.',{shots:2,ammo:2,damage:.6,slow:2,slowFactor:.8}],
  bow:['Eagle Eye','Gain 20 accuracy points. Bypass 15% equipment resistance.',{aim:.2,pierce:.15,line:[1,.4]}],
  heavyCrossbow:['Siege bolt','Pierce three targets for 100%, 75%, 50%. Break guard for 3s.',{line:[1,.75,.5],fragile:3}],
  crossbow:['Anchor bolt','Root the target for 2s unless immune. Gain 15 points of accuracy.',{root:2,aim:.15}],
  staff:['Soul flare','Weaken enemy damage for 5s and recover 15% of damage dealt.',{weaken:5,leech:.15}]
}
const imbuements={
  70:['Siphon','Heal for 12% of damage dealt.',{leech:.12}],
  80:['Cinder','Deal 12% more damage.',{damage:1.12}],
  90:['Star','Gain 18 points of accuracy.',{aim:.18}],
  99:['Epoch','Deal 10% more damage.',{recovery:.75,damage:1.1}]
}
const relics={
  riftFang:['Riftstep','Slow the target for 2s.',{slow:2}],
  riftArc:['Twilight','',{recovery:.8}],
  riftRod:['Hollow','Gain 10 points of accuracy.',{aim:.1}],
  sunAnvil:['Sunfall','Slow the target for 3s.',{slow:3}],
  daybreakBow:['Daybreak','Break guard for 4s.',{fragile:4}],
  sunRod:['Solar','Deal 20% more damage.',{damage:1.2}],
  thornHowl:['Thorn','Root the target for 1.5s unless immune.',{root:1.5}],
  faultMaul:['Fault','',{}],
  nightSpire:['Night','Break guard for 5s.',{fragile:5}]
}
export function prepareSpecials(items){
  for(const [id,it] of Object.entries(items)){
    const grade=it.requirement?.level

    if(it.book)continue
    if(it.slot==='shield'){
      const kind=it.shieldKind||it.icon.split(':')[0]
      const factors=shieldProfiles[kind]
      if(factors&&!it.aimByStyle){
        it.weight=factors[5]
        it.resistances=Object.fromEntries(['stab','slash','crush','ranged','magic'].map((type,i)=>[type,Math.round(it.stats.Defence*factors[i])]))
      }
      if(!(grade>=20))continue
      const profile=guards[kind]||guards.shield
      const [name,cost,time,desc]=profile
      it.shieldSpecial={name,cost,time,desc,kind:guards[kind]?kind:'shield'}
      if(it.shieldKind)it.desc=name+' ('+cost+'): '+desc
      continue
    }
    if(it.slot!=='weapon'||!(grade>=20))continue
    const kind=id.startsWith('shortBow')||['riftArc','reedArc','foxArc','thornHowl'].includes(id)?'shortBow':id.startsWith('heavyCrossbow')?'heavyCrossbow':it.icon.split(':')[0].replace(/^knife$/,'dagger')
    if(!techniques[kind])continue
    // The entry dagger keeps Quickfang. A trained assassin earns two
    // independent cuts on one contact, then waits a normal attack cycle.
    if(kind==='dagger'&&grade>=60){
      it.special={name:it.name+' · Split fang',kind,color:gearPalette(it.icon)[3],
        desc:'Two separate rolls against slash defence. +15% attack roll and +15% max hit per cut.',
        cost:25,cooldown:30,damage:1.15,attackPercent:115,guardType:'slash',hits:2,recovery:1}
      continue
    }
    if(id==='faultMaul'){
      it.special={name:'Faultline · Aftershock',kind,color:gearPalette(it.icon)[3],
        desc:'Add a blow at contact. At 100 energy, use ×2 as a swing comes ready for three independent rolls. During recovery only the paid blows land.',
        cost:50,cooldown:30,damage:1,instant:true,recovery:1}
      continue
    }
    const [move,base,fx]=techniques[kind]
    const [affix,extra,bonus]=relics[id]||imbuements[it.requirement.level]||[it.name.split(' ')[0],'',{}]
    const prefix=id.startsWith('under')?it.name:affix
    const color=gearPalette(it.icon)[3]
    it.special={name:prefix+' '+move,kind,color,desc:(base+' '+extra).trim(),cost:costs[kind],cooldown:24,
      ...fx,...bonus,aim:(fx.aim||0)+(bonus.aim||0),leech:Math.min(.2,(fx.leech||0)+(bonus.leech||0)),
      damage:(fx.damage||1)*(bonus.damage||1),recovery:(fx.recovery||1)*(bonus.recovery||1)}
    const spec=it.special
    if(grade>=60&&kind==='sword')spec.cost=25
    if(grade>=60&&kind==='hammer'){
      spec.cost=50
      spec.damage=1.5*(bonus.damage||1)
      spec.desc='On hit, break guard for 6s. +50% max hit. '+extra
    }
    if(grade>=60&&kind==='shortBow'){
      spec.cost=55;spec.damage=bonus.damage||1;spec.attackPercent=85
      spec.desc='Two arrows one tick apart. Separate rolls at 85% attack accuracy. Slow by 20% for 2s. '+extra
    }
    spec.recovery=Math.max(.6,spec.recovery)
    if(spec.recovery!==1){
      const speed=it.stats['Seconds per hit']
      spec.desc+=' Base recovery: '+(period(speed)*STEP).toFixed(1)+'s → '+(recoveryTicks(speed,spec.recovery)*STEP).toFixed(1)+'s.'
    }
    if(grade<60){
      const hits=spec.shots||1
      spec.damage=(spec.damage+1/hits)/2
      for(const key of ['slow','root','fragile','weaken'])if(spec[key])spec[key]/=2
      const parts=[]
      if(spec.damage!==1)parts.push('Max hit '+Number((100*spec.damage).toFixed(1))+'%'+(spec.shots?' per shot':'')+'.')
      if(spec.aim)parts.push('Accuracy +'+Math.round(spec.aim*100)+' points.')
      if(spec.pierce)parts.push('Ignore '+Math.round(spec.pierce*100)+'% of equipment resistance.')
      for(const [key,name] of [['slow','Slow'],['root','Root'],['fragile','Break guard'],['weaken','Weaken']])
        if(spec[key])parts.push(name+' for '+spec[key]+'s.')
      if(spec.leech)parts.push('Recover '+Math.round(spec.leech*100)+'% of damage dealt.')
      if(spec.shots)parts.unshift('Fire '+spec.shots+' arrows.')
      if(spec.line&&kind==='heavyCrossbow')parts.push('Pierce up to three targets.')
      if(spec.recovery!==1)parts.push('Recovery '+(period(it.stats['Seconds per hit'])*STEP).toFixed(1)+'s → '+(recoveryTicks(it.stats['Seconds per hit'],spec.recovery)*STEP).toFixed(1)+'s.')
      spec.desc=parts.join(' ')
    }
  }
}
export function cancelSpecial(a){
  a.specialQueued=false
  delete a.doubleStrike
  delete a.specialWeapon
}
export function applySpecial(game,a,b,fx,amount){
  if(fx.leech)game.heal(a,Math.ceil(amount*fx.leech))
  if(fx.root)applyRoot(b,fx.root)
  if(fx.slow)b.slowFactor=b.slow>0?Math.min(b.slowFactor??.5,fx.slowFactor??.5):fx.slowFactor??.5
  for(const key of ['slow','weaken','fragile'])if(fx[key])b[key]=Math.max(b[key]||0,fx[key])
}

// Stab, slash, crush, ranged, magic and carried weight.
const shieldProfiles={
  shield:[1.6,1.6,1.6,1.7,.8,4],roundShield:[1.2,1.7,1.8,1,.6,3],
  squareShield:[1.7,1.2,1,2.2,.5,5],towerShield:[2.1,2.2,2,2.3,.4,8],
  buckler:[.9,1.1,.9,.8,.4,2],arcaneShield:[1.1,1.1,1.1,1.2,1.3,4],
  dragonShield:[1.1,1.1,1.1,1.2,.8,4],glacialShield:[1.1,1.1,1.1,1.2,.8,4]
}
const guards={
  shield:['Brace',35,3,'Reduce the next hit by 40% within 3s.'],
  squareShield:['Deflect',35,2,'Deflect one projectile within 2s.'],
  roundShield:['Bash',30,0,'Push a nearby opponent back 2 units on clear ground.'],
  buckler:['Parry',25,.6,'Parry one hit within 0.6s.'],
  towerShield:['Bulwark',50,4,'Halve frontal physical damage and movement speed for 4s.'],
  arcaneShield:['Absorb',40,5,'Absorb magic damage up to 20% of maximum health for 5s.'],
  dragonShield:['Fire ward',40,5,'Halve fire damage for 5s.'],
  glacialShield:['Ice ward',45,5,'Halve ice damage for 5s.']
}
export function activateShield(game,a,item,target,push){
  const id=a.equipped?.shield,fx=item?.shieldSpecial
  if(!id||!fx||!hasShield(a)||!a.hp||a.shieldTime>0||!(a.specialEnergy>=fx.cost)||a.inactive?.includes('shield'))return false
  if(a===game.hero&&(!game.meetsRequirement(id)||game.duelRules?.()?.unarmored))return false
  if(fx.kind==='roundShield'&&!push?.(a,target,hasGlyph(a,3)?3:2))return false
  a.specialEnergy-=fx.cost
  a.shieldTime=fx.time
  a.shieldMove=fx.kind==='towerShield'?.5:1
  a.shieldSource=id
  a.shieldKind=fx.kind
  a.shieldPool=Math.ceil(.2*a.maxHp)
  return true
}

export function shieldDamage(a,b,amount,style,element,projectile,origin=a){
  if(!(amount>0)||b.inactive?.includes('shield'))return amount
  if(!(b.shieldTime>0)||b.shieldSource!==b.equipped?.shield)return amount
  if(!['melee','ranged','magic'].includes(style))return amount
  const kind=b.shieldKind
  if(kind==='buckler'||kind==='shield'||kind==='squareShield'&&projectile){
    b.shieldTime=0
    if(kind==='buckler')modifierParry(a,b,amount)
    return kind==='shield'?Math.round(amount*.6):0
  }
  if(kind==='arcaneShield'&&style==='magic'){
    const saved=Math.min(b.shieldPool,amount)
    b.shieldPool-=saved
    return amount-saved
  }
  const school=String(element).toLowerCase()
  const front=(origin.x-b.x)*Math.sin(b.yaw)+(origin.z-b.z)*Math.cos(b.yaw)>=0
  if(kind==='towerShield'&&front&&style!=='magic'||kind==='dragonShield'&&school==='fire'||
     kind==='glacialShield'&&(school==='ice'||school==='frost'))return Math.round(amount*.5)
  return amount
}

// Secondary bolts follow the same contact checks as the primary projectile.
export function queueSiege(game,strike,flight,reach,allowed,stats){
  const {a,b,duel,special}=strike
  if(duel||!special?.line||special.kind==='bow'&&!hasGlyph(a,7))return
  const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)
  if(!length)return
  const candidates=[]
  for(const t of game.actors){
    if(t===a||t===b||!(t.hp>0)||game.isDuel(a,t)||game.sameParty(a.id,t.id))continue
    const x=t.x-a.x,z=t.z-a.z,along=(x*dx+z*dz)/length
    if(along<=length||!anyHitCell(t,(u,v)=>Math.hypot(u-a.x,v-a.z)<=reach&&
      Math.abs((u-a.x)*dz-(v-a.z)*dx)/length<=.75))continue
    if((game.prison&&!game.prison.allowed(a,t))||!allowed(t))continue
    candidates.push({t,along})
  }
  candidates.sort((u,v)=>u.along-v.along)
  for(const [i,{t,along}] of candidates.slice(0,special.line.length-1).entries()){
    const {accuracy,maxHit}=stats(t)
    const hit=Math.random()<accuracy+special.aim
    const rolled=hit?rollHit(Math.max(1,Math.floor(maxHit*special.damage*special.line[i+1]+1e-9))):0
    if(!a.species&&!t.species&&!t.skull&&!t.aggro?.[a.id]&&!a.aggro?.[t.id])a.skull=120
    if(a.aggro)a.aggro[t.id]=15
    const travel=ticks(flight*along/length)
    game.pendingStrikes.push({...strike,b:t,targetId:t.id,rolled,critical:hit&&Math.random()<(a.jewels?.crit||0),
      remaining:travel*.6,dueTick:game.worldTick+travel})
  }
}
