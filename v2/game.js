import {pvpImpact} from './pvp-impact.js'
import {registerLightArmor} from './armor-profiles.js'
import {registerProjectiles,projectile,projectileFor} from './ammunition.js'
import {fieldMotion} from './field-motion.js'
import {petSpot,petPrice} from './hatchling.js'
import {wallSites} from './wall-sites.js'
import {platformY,approachSample,dropPhase,onCourseFloor,activeCourse,arenaLanding,courseStep,updateCircuit,awardStation} from './circuits.js'
import {logSuccess} from './pond-log.js'
import {createMineActors,advanceMine,mineDeath,mineTimers,restoreMineTimers,inspectMine,crossMine,mineBlocks} from './mine-life.js'
import {encounterMitigation,healingThreat} from './dungeon-ai.js'
import {dungeonDeath,releaseGrave,undergroundKill,awardAction,awardWorld} from './underground-awards.js'
import {gantryHeight} from './wheelshaft-layout.js'
const combatGate=p=>p.mineNote||p.mineCrossing||p.kind==='objective'||p.requiredAgility>0
import {monsterDetect,configurePackAttack} from './monster-ranges.js'
import {shortcutLanding,linkTicks} from './grid-links.js'
import {nearestGrid} from './navigation.js'
import {combatDistance,extent,meleeContact,shotClear,combatLayer,applyRoot} from './combat-grid.js'
import {ticks,period,recoveryTicks} from './gameplay-clock.js'
export {meleeContact}
const runeCasts=new WeakMap()
import {isMineX,mineLine,mineClearance} from './mines.js'
import {greedyStep,monsterWidth,pursuitMode,holdPosition,sameOpenFloor,fitsApproach,withinDetour} from './monster-pursuit.js'
import {dungeonAt,dungeonFloor} from './dungeons.js'
import {assignGlyph,glyphLoadout,hasGlyph} from './glyphs.js'
import {glyphSpellHit,tickGlyphs} from './glyph-spells.js'
import {registerProfessionSources,professionDrops} from './profession-sources.js'
import {registerProfessions,professionData} from './professions.js'
import {weaponPoison,poisonCredit,clearPoisonSource,getLaunchMods,modifierHealing,modifyGear,applyGearModifiers,modifierImpact,modifierHit,tickModifierActor,tickGearModifiers} from './gear-modifiers.js'
import {fieldTrap,tickTraps,triggerStep,smokeBlocked,registerTrapItems} from './field-traps.js'
import {useSpecialist,tickSpecialistActor,tickSpecialists,specialistImpact,specialistSpeed,specialistAim} from './specialist-pages.js'
import {concealedFrom,breakConcealment} from './mastery-visibility.js'
import {instanceCatalog,legalSockets,uniqueInstances,applyEnchantBonuses,baseItemId} from './enchanting.js'
import {collectionImpact} from './sets.js'
import {offenseValid,tickOffenseActor} from './mastery-offense.js'
import {supportAccuracy,supportSpeed,tickAllySupport,markMasteryKill} from './mastery-support.js'
import {registerEnchanting,enchantingData} from './enchanting.js'
import {registerJewelry,jewelryEffects} from './jewelry.js'
import {recordMeleeHit,recordSpellCast} from './passive-values.js'
import {defaultMasteryLoadout,acceptLoadout,passiveBonus} from './mastery-passives.js'
import {activateShield,shieldDamage,queueSiege} from './specials.js'
import {MAX_MANA,manaState,tickMana} from './mana.js'
import {useMastery,tickMastery,masteryImpact} from './mastery.js'
import {tickHealing} from './mastery-healing.js'
import {applyPrayer,tickPrayer,prayerFactor} from './prayers.js'
import {PACK_SIZE} from './pack-size.js'
import {trunks as workTrees} from './trunks.js'
import {extraRocks as workRocks} from './ore-fields.js'
import {registerEndgame,endgamePair,collectionBonuses} from './endgame.js'
import {upgradeResources} from './resource-xp.js'
import {registerFish,fishingData} from './fishing.js'
import {registerWoodland,woodlandData} from './woodland.js'
import {registerMining,miningData,oreTimers,restoreOreTimers} from './mining.js'
export const craftData=s=>({resourceVersion:2,boxIssued:s.boxIssued===true,starterAxe:s.starterAxe===true,...fishingData(s),...woodlandData(s),...miningData(s),...enchantingData(s),...professionData(s)})
import {skirtDome} from './prison-site.js'
import {iceAccess} from './ice-access.js'
export function cleanAppearance(a){
  if(!a||typeof a!=='object')return
  const result={}
  for(const [key,max] of Object.entries({sex:1,hair:5,hairColor:7,eyes:6,beard:4,skin:6})){
    if(!Number.isInteger(a[key])||a[key]<0||a[key]>max)return
    result[key]=a[key]
  }
  return result
}
import {levelForAgility,agilityThreshold,recoveryRate,observeAgility,resetAgilityAttempt,sanitizeAgilityRewards} from './district-agility.js'
import {summitAllowed,summitName,requiredLevel,safeSummitReturn} from './district-high-gates.js'
import {towerLevelAt,towerTransit,towerRoute,stairFloor} from './district-stairs.js'
import {towerAt} from './district-towers-04.js'
import {stairRequest,stairArrival} from './district-stair-transfer.js'
import {districtPatrolGoal,districtPatrolSpeed,districtPursuitLimit,districtCanPursue,patrolMembers,districtReturnLimit} from './district-patrol.js'
import {suppressGuardRespawn} from './district-guards.js'
import {ordinaryLevel,eliteLevel,bandCap} from './depth-levels.js'
import {configureCreature,reapplyHome} from './district-activate.js'
import {clearWardenShelf,tickSummit,eliteEligible,eliteAttack,eliteDamage,eliteDefeat,awardElite} from './district-elites.js'
import {applyPilotRoster} from './pilot-roster.js'
import {inhabitant,spiderName,spiderType} from './habitats.js'
import {region,gridSweep} from './navigation.js'
import {stepPoint,claimTile,divert,settleTile,placeActor,prepareActor} from './tile-motion.js'
import {elevation} from './passes.js'
import {pilotClip,pilotShortcut,pilotUpper} from './pilot-ground.js'
import {prepareSpecials,cancelSpecial,applySpecial} from './specials.js'
import {zoneLevel} from './pvp-zones.js'
import {GLIDER,FLIGHTS,startGlide,advanceGlide} from './glider.js'
import {WAYPOINTS,nearWaypoint} from './waypoints.js'
import {fieldMob,fieldWander} from './north-camps.js'
import {galleryStep,useGallery,throwTomato} from './gallery.js'
import {inVenue,courtAt} from './duel-venue.js'
import {restoreFighterHealth,initFighter,trainFighter,trainFighterCast,fighterKill,fighterDeath,chooseStance,buryFighterBone} from './fighter-build.js'
import {creatureArmor,fieldHealth} from './creature-armor.js'
import {bones,killHealing} from './burial.js'
import {monsterDrops,registerRelics} from './drops.js'
import {registerVaultLoot} from './ashen-hall/rewards.js'
import {bosses,dragons,prepareBoss,refreshBoss,fightBoss} from './bosses.js'
import {GATES,instanceAt,validGateLanding} from './instances.js'
import {SHOP_SITES,department,INN,isInsideShop,isInsideInn} from './shop-sites.js'
import {rivalTrading} from './npc-shop.js'
import {setHit,tickBurn,clearSetEffects} from './sets.js'
import {rollHit} from './hit-calculation.js'
import {stances,prepareEquipment,applyArmor,combatStats} from './combat.js'
import {extraSpells,registerPotions,drinkPotion,restoreTonics} from './magic.js'
import {WILD_HALF,WILD_DEPTH,walkable,clampPoint,pathTo,wildLevel,clearLine,gridSize} from './navigation.js'
import {START_HP,maxHealth,legacyMaxHealth,upgradeHealth,rescaleHealth,xpForLevel,validBuild,canAllocate,pvpBuildLevel,MAX_LEVEL,MAX_XP,combatLevel,earnedPoints,killXP,pvpDeath,trainingShares,skillProgress} from './progression.js'
import {registerEquipment,registerArmory,weaponTiles,standardReach} from './equipment.js'

export const SKILLS={attack:'Attack',strength:'Strength',defence:'Defence',hitpoints:'Hitpoints',ranged:'Ranged',magic:'Magic',prayer:'Prayer'}
import {buildBook,spellAccess,membersOnly,spellCost} from './spell-schools.js'
export const SPELLS=buildBook({
  spark:{name:'Spark',level:1,cost:{rune:1},damage:0,desc:'Fire a simple bolt of arcane energy.'},
  flame:{name:'Ember',level:2,cost:{rune:1,fireRune:1},damage:4,desc:'Sear your target.'},
  frost:{name:'Frostbind',level:3,cost:{rune:3,fireRune:1},damage:3,desc:'On hit, halve movement speed for 2.5 seconds.'},
  drain:{name:'Soul siphon',level:5,cost:{rune:2,voidRune:1},damage:6,desc:'Recover one third of damage dealt, rounded up.'},
  nova:{name:'Void nova',level:8,cost:{rune:3,fireRune:2,voidRune:2},damage:15,desc:'Detonate a concentrated burst. Deals more damage after a successful setup.'},
  snare:{name:'Briar knot',level:14,cost:{rune:4,voidRune:3},damage:10,desc:'Root for 2 seconds. Grants 8 seconds of root immunity afterwards.'},
  frail:{name:'Sunder veil',level:22,cost:{rune:4,fireRune:3,voidRune:3},damage:12,desc:'Cut enemy defence by a third for 6 seconds.'},
  leech:{name:'Blood tide',level:36,cost:{rune:5,fireRune:3,voidRune:4},damage:19,desc:'Heal for 40% of the damage dealt.'},
  comet:{name:'Starfall',level:58,cost:{rune:6,fireRune:6,voidRune:5},damage:29,desc:'Pierce a quarter of enemy defence.'},
  eclipse:{name:'Eclipse',level:85,cost:{rune:8,fireRune:7,voidRune:7},damage:40,desc:'Deal 30% more damage against targets below 30% health.'},
  ...extraSpells
})
const defaultSlots=['spark','balm','flame']
function spellSlots(saved){
  return defaultSlots.map((id,i)=>typeof saved?.[i]==='string'&&Object.hasOwn(SPELLS,saved[i])?saved[i]:id)
}
import {booths,exchangeStops,arenaStop} from './town-sites.js'
const range={melee:1.8,ranged:9,magic:6}
const meleeReach=(a,b)=>range.melee+extent(a)+extent(b)
export function rivalWeapon(a,b){
  const far=dist(a,b)>4||a.root>0&&dist(a,b)>meleeReach(a,b)
  const order=far?['ranged','magic']:['melee','magic','ranged']
  const usable=id=>{
    const w=ITEMS[id]
    if(w?.slot!=='weapon'||w.requirement?.pvp||!qualifies(w,a.training.levels)||!compatibleHands({...a.equipped,weapon:id}))return false
    if(w.style==='magic'){
      const spell=SPELLS[a.spell]||SPELLS.spark
      return a.bag.includes('rune')||Object.entries(spellCost(spell,{equipped:{weapon:id}},ITEMS))
        .every(([key,n])=>count(a.bag,key)>=n)
    }
    const ammo=w.ammo&&projectileFor(a,w.ammo)
    return !ammo||a.bag.includes(ammo)||(a.quiver?.id===ammo&&a.quiver.n>0)
  }
  for(const style of [...order.filter(s=>s!==b.ward),b.ward]){
    if(!style)continue
    if(a.style===style&&usable(a.equipped.weapon))return -1
    const i=a.bag.findIndex(id=>ITEMS[id]?.style===style&&usable(id))
    if(i>=0)return i
  }
  return -1
}
let nextCast=0
// Preserve authored flight times. Apply projectile speed before rounding at launch.
export const spellFlight=distance=>Math.min(1.6,Math.ceil(7+distance*1.05)/20)
export function contactTime(style,weapon,distance,stance){
  if(style==='magic')return spellFlight(distance)
  if(style==='ranged'){
    const bolt=ITEMS[weapon]?.ammo==='bolt'
    // Release, then a 25 unit/s arrow or a 34 unit/s crossbow bolt.
    return Math.ceil(20*((bolt?.16:.21)+distance/(bolt?34:25)))/20
  }
  if(/^(greatSword|greataxe|warhammer)/.test(weapon)||stance==='defensive')return .30
  return stance==='accurate'||weapon?.startsWith('dagger')?.20:.25
}
export const ITEMS=instanceCatalog({})
function item(id,name,price,slot,icon,desc,tier,style,stats,flags={}){
  const skill=slot==='weapon'?(style==='melee'?'attack':style):['ammo','food','bones'].includes(slot)?null:'defence'
  const {Level,...bonuses}=stats
  if(slot==='weapon'&&(style==='magic'||style==='ranged'))bonuses.Range=weaponTiles(id,style)
  const requirement=skill?{skill,level:Level??[1,5,40][tier-1]}:null
  ITEMS[id]={name,price,slot,icon,desc,tier,style,stats:bonuses,requirement,offhand:false,twoHanded:false,...flags,stackable:slot==='ammo'}
}
item('toolBox','Tool Box',8,'tool','toolBox','Contains a tinderbox and knife. Use either on logs.',1,null,{},{requirement:null})
item('trailBite','Smoked trail bite',14,'food','food','Quick bite. Restore 3 health after a regular meal.',1,null,{Healing:3},{quick:true})
item('iceBite','Frostberry bite',38,'food','food','Quick bite. Eat after a regular meal.',1,null,{Healing:14},{quick:true})
for(const [id,name,xp] of bones){
  item(id,name,0,'bones',id,'Bury to gain '+xp+' Prayer XP.',1,null,{'Prayer XP':xp},{monsterOnly:true})
}
item('food','Roast trout',6,'food','food','Eat to restore up to 7 health.',1,null,{Healing:7})
for(const [id,name,price,tier,desc,bonus] of [
  ['bolt','Bolt',2,1,'One bolt per crossbow shot.',10],
  ['arrow','Arrow',1,1,'One arrow per bow shot.',7],
  ['rune','Air rune',1,1,'Powers Pebble and most spells.'],
  ['fireRune','Fire rune',3,2,'Powers Ember, Frostbind and Void nova.'],
  ['voidRune','Void rune',6,3,'Powers Soul siphon and Void nova.']
]){
  const stats={'Units per purchase':1}
  if(bonus)stats['Ranged strength']=bonus
  const detail=bonus?desc+' +'+bonus+' ranged strength, included in shot power.':desc
  item(id,name,price,'ammo',id,detail,tier,bonus?'ranged':'magic',stats)
}
item('valePendant','Vale necklace',95,'necklace','necklace','A blue stone in a brass setting.',1,null,{Defence:2})
item('watchRing','Watch ring',65,'ring','ring','A brass band set with garnet.',1,null,{Defence:1})
registerEquipment(item)
registerArmory(item)
registerLightArmor(item)
registerPotions(item)
registerRelics(item)
registerVaultLoot(item,ITEMS)
// Only named heavy weapons need a second skill. Ordinary grades remain Attack-only.
for(const [id,strength] of Object.entries({slateHammer:10,giltPick:20,sunAnvil:55,warhammer10:65,faultMaul:75})){
  ITEMS[id].requirement.strength=strength
}
registerEndgame(item,ITEMS)
registerJewelry(item)
registerEnchanting(item,ITEMS)
registerTrapItems(item,ITEMS)
registerFish(item)
registerWoodland(item,ITEMS)
registerMining(item)
registerProfessionSources(item,ITEMS)
registerProfessions(item,ITEMS)
registerProjectiles(item,ITEMS)
for(const it of Object.values(ITEMS))if(it.requirement?.level>=70)it.monsterOnly=true
for(const [id,it] of Object.entries(ITEMS))if(id.startsWith('grilledFish')&&it.slot==='food')it.quick=true
const quickBite=id=>ITEMS[id]?.quick
const stock=new Map([0,10,20,30,40,50,60].map(cap=>[cap,Object.keys(ITEMS).filter(id=>{
  const it=ITEMS[id]
  if(!cap||it.monsterOnly||it.slot==='bones')return false
  if(it.supplyLevel)return it.supplyLevel<=cap
  if(id.endsWith('PotionLarge'))return cap>=40
  if(id.endsWith('PotionMedium'))return cap>=20
  return (it.requirement?.level||0)<=cap
})]))
prepareEquipment(ITEMS)
prepareSpecials(ITEMS)
const gearSlots=['weapon','shield','helm','armor','legs','boots','gloves','cape','necklace','ring','ring2']
function compatibleHands({weapon,shield}){
  if(!shield)return true
  const main=ITEMS[weapon]
  return !main?.twoHanded&&(!ITEMS[shield]?.offhand||main?.style==='melee')
}

// Old shortbows and the Faultline maul allowed a second hand. Admit only
// those former combinations during load. They never grant active shield stats.
function savedSecondHand({weapon,shield}){
  const w=ITEMS[weapon]
  return !!(shield&&w?.legacyShield&&(!ITEMS[shield]?.offhand||w.style==='melee'))
}

// Keep original pile order in each search band. Collections change list length.
const lootViews=new WeakMap()
function botLoot(view){
  const {round,loot}=view
  if(!round||loot.length<16)return null
  let index=lootViews.get(loot)
  if(index?.round===round&&index.length===loot.length&&index.last===loot.at(-1))return index
  const bands=new Map(),ids=new Map()
  for(const pile of loot){
    if(!ids.has(pile.id))ids.set(pile.id,pile)
    const center=Math.floor(pile.x/8)
    for(let offset=-1;offset<=1;offset++){
      const key=center+offset
      let band=bands.get(key)
      if(!band)bands.set(key,band=[])
      band.push(pile)
    }
  }
  index={round,length:loot.length,last:loot.at(-1),bands,ids}
  lootViews.set(loot,index)
  return index
}
const trading=rivalTrading(ITEMS,gearSlots,compatibleHands,gear,qualifies)
const camps=[
  ['Pip',-1.5,-3.2,1,0,1],['Nessa',3.2,-5.6,1,1,0],['Rook',.9,-9,1,2,1],
  ['Jory',-7,-8,2,1,0],['Tarn',9,-10,2,0,1],['Vale',-12,-13,2,0,1],
  ['Ash',-4,-15,3,2,0],['Fen',4,-17,3,1,1],['Cora',12,-18,3,2,0],
  ['Vex',-9,-23,4,0,1],['Kael',0,-25,5,2,1],['Nyx',9,-24,4,1,0]
]
const names='Ari Bo Cy Dex Ela Fay Gil Hal Ivy Kai Lux Mae Ned Ora Pax Rin Sol Ty Una Wren Zin Beck Cole Dirk Eon Fox Gus Hope Ion Jas Kitt Lark Moss Nell Otto Pike Quinn Rae Sia Thorn Umi Vera Wolf Xan Yale Zed'.split(' ')
for(let row=0;row<8;row++){
  for(const col of [-4,-3,-2,-1,0,1,2,3,4]){
    if(row<3&&Math.abs(col)<2)continue
    const i=camps.length
    const rank=1+row+(i%2)
    camps.push([names[(i-12)%names.length]+(i>=12+names.length?' II':''),col*12+(row%3-1)*2,-5-11*row-(i%3),rank,i%3,+(i%3!==1||row%2===0)])
  }
}
// Stable camp IDs keep drops and respawns deterministic.
function beast(species,x,z,rank){
  const name={wolf:'Briar wolf',golem:'Stone golem',wyrm:'Rift Wyrm'}[species]
  camps.push([name,x,z,rank,0,0,species])
}
for(const [x,z,rank] of [[500,-33,3],[510,-44,5],[490,-53,6],[503,-60,8],[483,-35,4],[519,-34,4],[480,-49,6],[516,-57,7],[497,-45,5],[486,-61,8]])beast('golem',x,z,rank)
for(const [x,z,rank] of [[691,-36,7],[710,-37,7],[687,-49,8],[679,-25,6],[721,-25,6],[700,-35,8],[683,-59,8],[717,-59,9],[713,-48,8],[701,-61,9]])beast('wolf',x,z,rank)
for(const [x,z] of [[680,-39],[720,-39],[692,-58],[710,-59],[687,-28],[714,-29]])beast('golem',x,z,9)
beast('wyrm',700,-49,9)
const starterStart=camps.length
beast('wolf',-4.7,-6,1)
beast('wolf',5,-10,2)
beast('golem',-10,-17,3)
beast('golem',15,-22,4)
// Keep the original grid exclusions so existing rival IDs stay stable.
const gridExclusions=[[0,-1000],[-320,-600],[320,-800]]
const lairs=[[63,-974],[-320,-693],[260,-824]]
const dragonStart=camps.length
for(const [x,z] of lairs)beast('wyrm',x,z,9)
// Stagger camps across the wilderness. Keep a denser hunting route along the middle.
for(let row=0;row<28;row++)for(let col=-10;col<=10;col++){
  const x=col*40+Math.sin(row*7+col*5)*10,z=-18-row*40+Math.cos(col*7+row*3)*8-(row===27?10:0)
  if(Math.abs(x)<54&&z>-88||gridExclusions.some(([u,v])=>Math.hypot(x-u,z-v)<18))continue
  const rank=Math.min(9,1+Math.floor(-z/120))
  if((col+3*row)%13===0)camps.push([names[camps.length%names.length]+' the Exile',x,z,rank,camps.length%3,1])
  // Reuse four edge slots to cover the first road without changing save IDs.
  else if(Math.hypot(x+320,z+693)<18)beast('golem',x-18,z,rank)
  else if(row<2&&Math.abs(col)===9)beast('wolf',col<0?-5:7,-30-40*row-(col>0?19:0),rank)
  else beast((row+col)%2?'wolf':'golem',x,z,rank)
}
for(let row=0;row<26;row++){
  const z=-119-row*40,x=Math.sin(row*4)*12
  if(Math.abs(z+1000)>18)beast(row%2?'wolf':'golem',x,z,Math.min(9,1+Math.floor(-z/120)))
}
// Keep saved rival IDs while moving old camps off Skyhold's cliffs.
const relocatedCamps=[]
for(let i=starterStart;i<camps.length;i++){
  const [,x,z]=camps[i]
  if(x<281||x>369||z< -145||z> -9)continue
  camps[i][1]=x<325?x-60:x+43
  relocatedCamps.push(i)
}
applyPilotRoster(camps,starterStart)
const bossStart=camps.length
for(const b of bosses)camps.push([b.name,b.x,b.z,9,0,0,b.species])
const palette=['#ad5542','#498977','#665799','#bb7840','#55698e']
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const sameHeight=(a,b)=>a.towerY==null&&b.towerY==null ||
  a.towerY!=null&&b.towerY!=null&&Math.abs(a.towerY-b.towerY)<.1
const clear=(a,b)=>a.towerY!=null||b.towerY!=null
  ? sameHeight(a,b)&&towerTransit(a,b.x,b.z)!==false
  : clearLine(a.x,a.z,b.x,b.z,!!a.upper,a.gridOverlay?.removed)&&pilotUpper(b.x,b.z,a.x,a.z,!!a.upper)===!!b.upper
const covered=(a,b)=>!shotClear(a,b)
// A visible intermediate tile can start pursuit. Attacks still use the live target.
export function exposedRunStep(a,h,tick){
  const trail=h.tileTrail
  if(tick==null||h.tileTick!==tick||trail?.length!==2||trail[1].x!==h.x||trail[1].z!==h.z||
    a.mineSlot||a.encounterId||a.rosterId||a.boss||a.dragonType||a.upper||h.upper||
    a.towerY!=null||h.towerY!=null||h.shortcutY!=null||instanceAt(a.x)!=='wild')return false
  const p=trail[0]
  return Math.max(Math.abs(p.x-h.x),Math.abs(p.z-h.z))===1&&!safe(p)&&
    shotClear(a,{...p,gridOverlay:h.gridOverlay},monsterDetect(a))
}
const permanentAgility=n=>Number.isSafeInteger(n)&&n>=1&&n<=MAX_LEVEL?n:1
// Only a mesh hit can request an elevated route. Resolve its interpolated Y
// against the simulation surface before adding the destination to the route.
function towerPick(x,z,y){
  if(!Number.isFinite(y))return
  const s=towerAt(x,z)?.s
  if(!s)return
  const height=stairFloor(s,x,z,y)??s.deckY
  if(Math.abs(height-y)<=.09&&towerLevelAt(x,z,height))return height
}
function actorTower(a){
  if(a.towerY!=null)return towerAt(a.x,a.z)?.s
}
function towerLeg(s,a,b){
  const points=towerRoute(s).map(({x,z,y})=>y===s.padY?{x,z}:{x,z,towerY:y})
  const top=points.at(-1)
  // Take the eastern aisle around the open shaft to the southern deck.
  points.push({...top,x:s.xMax+.42},{...top,x:s.xMax+.42,z:s.zSouth+.42})
  const reaches=(p,q)=>{
    const floor=towerTransit(p,q.x,q.z)
    return floor!==false&&Math.abs((floor?.y??s.padY)-(q.towerY??s.padY))<.001
  }
  const end={x:b.x,z:b.z,towerY:b.towerY}
  if(reaches(a,end))return [end]
  // Both ends can lie on the same deck but on opposite sides of the
  // opening. Connect them by the shortest reachable section in either direction.
  const costs=[0]
  for(let i=1;i<points.length;i++)costs.push(costs[i-1]+dist(points[i-1],points[i]))
  const exits=points.map(p=>reaches(p,end))
  let best=Infinity,steps=[]
  points.forEach((p,i)=>{
    if(!reaches(a,p))return
    points.forEach((q,j)=>{
      if(!exits[j])return
      const cost=dist(a,p)+Math.abs(costs[i]-costs[j])+dist(q,end)
      if(cost>=best)return
      best=cost
      steps=i<=j?points.slice(i,j+1):points.slice(j,i+1).reverse()
    })
  })
  return steps.length?[...steps,end]:[]
}
function returnGuard(a){
  a.foe=a.route=a.dest=a.pickup=null
  a.aggro={}
  a.pursuing=false
  a.returning=true
  a.retreat=0
}
// The centres of cardinal contact positions differ by the sum of the half widths.
function contactGoals(a,b){
  const reach=(gridSize(a)+gridSize(b))/2,goals=[]
  for(let i=1-reach;i<reach;i++){
    for(const [dx,dz] of [[reach,i],[-reach,i],[i,reach],[i,-reach]]){
      const x=b.x+dx,z=b.z+dz
      const d=Math.max(Math.abs(a.x-x),Math.abs(a.z-z))
      goals.push({x,z,d,upper:!!b.upper})
    }
  }
  return goals.sort((p,q)=>p.d-q.d)
}
function actorPath(a,b,budget,game){
  // Access is part of the corridor key. Recheck the live gate on every step.
  let profile=a
  if(a===game.hero&&!a.upper&&!b.upper&&Math.abs(a.x)<=425){
    const level=permanentAgility(game.agilityLevel)
    const open=game.icefallTime?.()>0
    const sealed=!!game.prison?.sealed()
    const test={hero:{immortal:a.immortal},iceMember:game.iceMember,fireKey:game.fireKey,
      icefallTime:()=>open?1:0,prison:{sealed:()=>sealed},iceNotice:Infinity,log(){}}
    profile={routeOwner:a,agilityLevel:level,gridOverlay:{
      instance:'surface',revision:[+!!game.iceMember,+!!game.fireKey,+!!a.immortal,+open,+sealed].join(''),
      edge(x,z,u,v){
        test.hero.x=x;test.hero.z=z
        return summitAllowed(test.hero,u,v,level)&&iceAccess(test,u,v,true)
      }
    }}
  }
  const from=actorTower(a),to=actorTower(b)
  if(from&&from===to)return towerLeg(from,a,b)
  const foot=s=>({x:s.xMin+.75,z:s.zSouth-.75})
  const start=from?foot(from):a,end=to?foot(to):b
  if(budget&&(from||to||!clearLine(start.x,start.z,end.x,end.z,!!start.upper))&&budget.left--<=0)return null
  if(!from&&!to&&b.hp>0&&!b.merchant&&b.id!=null&&b.shortcutY==null&&b.galleryY==null){
    for(const goal of contactGoals(a,b)){
      if(!gridSweep(profile,goal.x,goal.z,goal.x,goal.z,goal.upper))continue
      if(!meleeContact({...goal,gridFootprint:gridSize(a)},b))continue
      const path=pathTo(a.x,a.z,goal.x,goal.z,!!a.upper,goal.upper,budget?128:Infinity,profile)
      if(path.reason==='waiting'||path.length)return path
    }
    return []
  }
  const ground=pathTo(start.x,start.z,end.x,end.z,!!start.upper,!!end.upper,budget?128:Infinity,profile)
  if(!from&&!to)return ground
  const down=from?towerLeg(from,a,start):[],up=to?towerLeg(to,end,b):[]
  if(from&&!down.length||to&&!up.length||!ground.length&&dist(start,end)>.001)return []
  return [...down,...ground,...up]
}
function eliteData(s){
  return {eliteTokens:Number.isSafeInteger(s.eliteTokens)&&s.eliteTokens>0?s.eliteTokens:0,
    eliteCosmetics:Array.isArray(s.eliteCosmetics)?[...new Set(s.eliteCosmetics.filter(k=>typeof k==='string'&&k.length<100))].slice(0,15):[]}
}
function agilityData(s){
  const agilityXP=Number.isSafeInteger(s.agilityXP)?clamp(s.agilityXP,0,agilityThreshold(99)):0
  return {agilityXP,agilityLevel:levelForAgility(agilityXP),agilityRewards:sanitizeAgilityRewards(s.agilityRewards),
    recoveryLock:Number.isFinite(s.recoveryLock)?clamp(s.recoveryLock,0,10):0}
}
import {gridVersion} from './grid-version.js'
import {restoreGrid} from './grid-save.js'
function restoreFloor(a){
  const floor=towerLevelAt(a.x,a.z,a.towerY)
  if(floor){a.towerY=floor.y;a.upper=false;return}
  delete a.towerY
  a.upper=a.upper===true&&pilotUpper(a.x,a.z,a.x,a.z,true)
  if(!walkable(a.x,a.z,a.upper))Object.assign(a,clampPoint(a.x,a.z),{upper:false})
}
import {soloKey as key} from './play-mode.js'
const backupKey=key+'-character'
const playerFields=['hero','pvpResetVersion','rested','gold','xp','points','kills','levels','skillXP','allocations','combatTimer','serial','kitClaimed','stash','bankGold','energy','running','spell']
function decode(text){
  try{return JSON.parse(text)}catch{return null}
}
const count=(list,id)=>list.reduce((n,v)=>n+(v===id),0)
const units=(n,id)=>Array(n).fill(id)
const positive=n=>Number.isSafeInteger(n)&&n>0
export const slots=list=>list.reduce((n,id,i)=>n+(!ITEMS[id].stackable||list.indexOf(id)===i),0)
const fits=(list,id,n,limit)=>slots(list)+(ITEMS[id].stackable?+!list.includes(id):n)<=limit
const visible=(p,a)=>!p.fireKeyDrop&&instanceAt(p.x)===instanceAt(a.x)&&p.ttl>0&&(p.ownerId===a.id||p.ttl<=30+1e-8)
const safe=a=>a.z>=0||inVenue(a)||instanceAt(a.x)==='mine'&&a.z>=-26
// Only returning AI uses these landing spots. Keep the spawn, the bank
// counter and its approach clear without changing shared-tile movement.
const townReturns=[2.5,4.5,6.5,1.5,3.5,5.5].flatMap(z=>
  [-6.5,6.5,-4.5,8.5,-8.5,-2.5,5.5,2.5,-5.5,7.5].map(x=>({x,z})))
function rivalLanding(game,a,index){
  const bank=game.townVault
  for(let n=0;n<townReturns.length;n++){
    const p=townReturns[(index*7+n)%townReturns.length]
    if(Math.hypot(p.x-bank.x,p.z-bank.z)<=2.3||!gridSweep(a,p.x,p.z,p.x,p.z,false)||
       !clearLine(.5,2.5,p.x,p.z))continue
    if(game.actors.some(b=>b!==a&&b.hp>0&&!b.dormant&&Math.abs(p.x-b.x)<.99&&Math.abs(p.z-b.z)<.99))continue
    return p
  }
  // Movement allows shared tiles. Never delay a respawn in a crowded town.
  return {x:.5,z:2.5}
}
const depth=a=>zoneLevel(instanceAt(a.x),a.z)
import {combatOpen,protectWinner,protectedWinner,startAttack} from './combat-areas.js'
const lawful=(a,b)=>(!a.catchOwner||a.catchOwner===b.id)&&(!b.catchOwner||b.catchOwner===a.id)&&instanceAt(a.x)===instanceAt(b.x)&&(a.species||b.species||instanceAt(a.x)==='wild')&&!a.merchant&&!b.merchant&&a.hp>0&&b.hp>0&&!safe(a)&&!safe(b)&&(a.species||b.species?true:Math.abs(a.level-b.level)<=Math.min(depth(a),depth(b)))
// Cosmetic workers never enter the combat, trading or resource systems.
let circuits
function makeAdventurers(){
  const jobs=[
    ['Soren','cut',-10,-4],['Kaia','cut',10,-5],['Edda','cut',-29,-11],
    ['Rook','mine',-59,-94],['Alva','mine',284,-646],['Venn','mine',-193,-800],
    ['Remy',null,1,-8],['Tala',null,-32,-214],['Corin',null,75,-435]
  ]
  circuits??=jobs.map(([,action,x,z])=>{
    const sites=action==='cut'?workTrees:action==='mine'?workRocks.map(([,x,z])=>[x,z]):
      [[x,z],[x+7,z-6],[x-4,z-10],[x-6,z+3]]
    const range=([u,v])=>Math.hypot(u-x,v-z)
    const stops=[]
    for(const [u,v] of sites.filter(p=>range(p)<18).sort((a,b)=>range(a)-range(b))){
      for(let i=0;i<8;i++){
        const angle=i*Math.PI/4
        const px=u+Math.sin(angle)*1.05,pz=v+Math.cos(angle)*1.05
        if(!walkable(px,pz)||stops.some(p=>Math.hypot(px-p.x,pz-p.z)<2||!clearLine(p.x,p.z,px,pz)))continue
        stops.push({x:px,z:pz,pose:action?{action,x:u,z:v}:null})
        break
      }
      if(stops.length===3)break
    }
    return stops
  })
  return jobs.map(([name,action],i)=>{
    const stops=circuits[i],start=stops[0]
    const role=action==='cut'?'Woodcutter':action==='mine'?'Prospector':'Scout'
    const weapon=action==='mine'?'giltPick':action?'galeKnife':'reedArc'
    return Object.assign(actor('adventurer'+i,name,start.x,start.z,1,i+2),{
      adventurer:true,role,stops,index:0,pause:i*.38,armed:true,armored:true,
      style:action?'melee':'ranged',equipped:{weapon,armor:action==='mine'?'basaltarmor':'pinearmor'}
    })
  })
}

// Refresh the duration without postponing the next three-second poison hit.
// A restored character has only the remaining duration, so derive its next hit as before.
const poisonDelays=new WeakMap(),recentSwings=new WeakMap()
function poisonDelay(a){
  if(!(a.poison>0))return 3
  const remainder=a.poison%3
  return poisonDelays.get(a)??(remainder>1e-8?remainder:3)
}
function applyPoison(a,seconds,weapon=false){
  if(!weapon)clearPoisonSource(a)
  poisonDelays.set(a,poisonDelay(a))
  a.poison=Math.max(a.poison||0,seconds)
}

export function actor(id,name,x,z,maxHp,variant=0){
  return {id,name,x,z,maxHp,hp:maxHp,variant,yaw:0,moving:false,attack:0,hurt:0,dead:0,style:'melee',autocast:false,quiver:null,skull:0,color:palette[variant%5],armed:false,armored:false,tier:0,level:1,cd:0,foe:null,aggro:{},bag:[],equipped:{},gold:0,slow:0,healCd:0,route:null}
}
function qualifies(item,levels){
  const r=item.requirement
  return !r||levels[r.skill]>=r.level&&(!r.strength||levels.strength>=r.strength)
}
function gear(a,levels,unlock=false,owner){
  // Keep legacy gear in its original slot, even with a full pack. Only qualified gear contributes.
  const eligibility=levels??a.training?.levels
  const parked=savedSecondHand(a.equipped)
  const active=eligibility||parked?Object.fromEntries(Object.entries(a.equipped).filter(([slot,id])=>
    !(parked&&slot==='shield')&&(!eligibility||(ITEMS[id].requirement?.pvp?!!owner&&owner.meetsRequirement(id):unlock||qualifies(ITEMS[id],eligibility))))):a.equipped
  if(eligibility||parked||a.inactive){
    const inactive=Object.keys(a.equipped).filter(slot=>!active[slot])
    a.inactive=inactive.length?inactive:undefined
  }
  const w=ITEMS[active.weapon]
  if(a.specialQueued&&a.specialWeapon!==active.weapon)cancelSpecial(a)
  applyArmor(a,active,ITEMS)
  a.jewels=jewelryEffects(Object.fromEntries(Object.entries(active).map(([slot,id])=>[slot,baseItemId(id)])))
  for(const slot of ['necklace','ring','ring2']){
    const effects=ITEMS[active[slot]]?.trophyEffects
    if(effects)for(const key in effects)a.jewels[key]+=effects[key]
  }
  if(!stances.includes(a.stance))a.stance=levels?'accurate':'balanced'
  a.armed=!!w
  a.armored=!!active.armor
  a.tier=w?.tier||0
  a.style=levels&&w?.style==='magic'&&!a.autocast?'melee':w?.style||'melee'
  a.defence=gearSlots.reduce((n,s)=>n+(ITEMS[active[s]]?.stats.Defence||0),0)
  const specialty={melee:'Melee power',magic:'Magic power',ranged:'Ranged power'}[a.style]
  a.gearPower=Object.values(active).reduce((n,id)=>n+(ITEMS[id].stats[specialty]||0),0)
  applyEnchantBonuses(owner,a,active)
  applyGearModifiers(a,active,ITEMS)
}
// Population IDs start after the immutable legacy roster. Respawns use
// the same constructor so rank, rewards and patrol limits cannot drift.
export function campCreature(site,i){
  const {x,z,kind,form,zone,camp}=site
  const prize=kind==='prize',training=kind==='training'
  const level=prize?eliteLevel(z,i):ordinaryLevel(z,training?i%7:5+i%5)
  const rank=Math.ceil(Math.min(level,bandCap(z))/10)
  const a=actor('r'+i,'',x,z,1,i+1)
  Object.assign(a,{rank,home:{x,z},density:site,districtRole:'camp',districtCamp:camp,districtId:zone,
    roam:i%4,think:i%8*.12,retreat:0,shopDelay:0,claimed:0,upper:false,returning:false,
    pickup:null,dest:null,root:0,poison:0,weaken:0,fragile:0,immunity:0,boosts:{},wait:0,
    gold:site.iceSpider?2+i%3:training?0:Math.ceil((level+3)*(prize?2.5:.8))})
  configureCreature(a,form,level,site.iceSpider?'frost':region(x,z))
  if(prize){
    a.name+=' Captain'
    Object.assign(a,{eliteTier:level>=bandCap(z)*1.9?'Gold':'Silver',eliteCycle:0,eliteStale:0,
      eliteWarning:null,eliteTarget:null,elitePrize:null,eliteSecond:false,eliteLast:null})
    a.hp=a.maxHp=Math.ceil(a.maxHp*1.5)
  }
  return a
}
import {installRivals as populate,planRivals,encounterChance,rivalSprint,willingToFight,retreatPoint} from './npc-roster.js'
import {rivalMastery} from './rival-mastery.js'
export function installRivals(sim,legacy){
  populate(sim,actor,ITEMS,gear,legacy)
  sim.canEngageRival=(a,b)=>lawful(a,b)&&!sim.sameParty(a.id,b.id)
}
function rival(i){
  let [name,x,z,rank,s,skull,species]=camps[i]
  const t=rank<4?1:rank<7?2:3
  const home=clampPoint(x,z)
  const a=actor('r'+i,name,home.x,home.z,12+rank*8,i+1)
  if(camps[i][7])a.pilotId=camps[i][7]
  Object.assign(a,{rank,home,claimed:0,shopDelay:0,shopTarget:null,level:rank*4-2+i%3,skull:skull*120,hostile:!!skull,
    roam:1+i%5,think:i%8*.12,retreat:0,dest:null,pickup:null,spell:['spark','flame','drain'][t-1]})
  if(species){
    if(i>=starterStart&&i<bossStart&&species!=='wyrm'){
      const slot=i<dragonStart?[0,0,2,2][i-starterStart]:i*7+Math.floor(-home.z/40)
      Object.assign(a,inhabitant(home,region(home.x,home.z),slot))
      if(a.form==='spider')a.lavaHits=0
      species=a.species
    }else a.species=species
    a.hostile=true
    a.healthRules=1
    gear(a)
    if(a.form==='skeleton'){
      if(a.biome==='pine')a.style='ranged'
      if(a.biome==='moor'||a.biome==='frost'){a.style='magic';a.spell=a.biome==='frost'?'frost':'spark'}
    }
    const rift=instanceAt(x)==='rift',mine=instanceAt(x)==='mine'
    a.gearPower=(species==='wyrm'?17:species==='golem'?4:1)+(rift?18:mine?6:0)
    if(rift||mine){
      a.name=rift?({wolf:'Void stalker',golem:'Abyssal sentinel',wyrm:'Elder Rift Wyrm'})[species]:'Ironbound golem'
      a.level=rift?(species==='wyrm'?99:70+(rank-6)*5+i%5):rank*5
      a.beastSkill=a.level
      a.hp=a.maxHp=fieldHealth(a.level,{heavy:species==='golem',dragon:species==='wyrm'})
      a.defence=rift?18:6
      a.resistances=creatureArmor(a.name,species,a.beastSkill)
    }
    if(!rift&&!mine){
      const boss=species==='wyrm',stone=species==='golem'
      const starter=Math.abs(x)<20&&z>-24
      // As in hosted worlds, the home tile sets the threat for this life.
      a.level=starter?rank:boss?eliteLevel(home.z,i):ordinaryLevel(home.z,i+(stone?2:0))
      a.depthRules=1
      a.beastSkill=a.level
      a.hp=a.maxHp=fieldHealth(a.level,{heavy:stone,dragon:boss})
      a.defence=Math.floor(a.level/(stone||boss?4:8))
      a.resistances=creatureArmor(a.name,species,a.beastSkill)
    }
    if(a.name==='Elder Rift Wyrm')configurePackAttack(a)
    if(i>=bossStart)prepareBoss(a,bosses[i-bossStart])
    if(dragons[i-dragonStart])prepareBoss(a,dragons[i-dragonStart])
    return a
  }
  a.energy=100;a.running=false
  a.style=['melee','ranged','magic'][s]
  initFighter(a)
  // Preserve the camp's original gear ceiling while checking each skill independently.
  const starter=base=>trading.starter(a,base,t)
  a.bag=[starter(['sword','bow','staff'][s]),'food']
  if(rank>1)a.bag.push('food')
  if(s===0)a.bag.push(starter('shield'))
  if(s===1)a.bag.push(...units(10+rank,'arrow'))
  if(s===2){
    a.bag.push(...units(10+rank,'rune'))
    if(t>1)a.bag.push(...units(5,t===2?'fireRune':'voidRune'))
  }
  if(rank>1)a.bag.push(starter('armor'))
  if(rank>2)a.bag.push(starter('helm'))
  for(const id of a.bag)if(!ITEMS[id].stackable&&id!=='food')a.equipped[ITEMS[id].slot]=id
  gear(a)
  return a
}
const validItems=items=>Array.isArray(items)&&items.every(id=>typeof id==='string'&&Object.hasOwn(ITEMS,id))
function allocationHistory(s){
  return Array.isArray(s)?s.filter(k=>typeof k==='string'&&Object.hasOwn(SKILLS,k)).slice(0,earnedPoints(MAX_XP)):[]
}
function skillRecord(s={}){
  return Object.fromEntries(Object.keys(SKILLS).map(k=>[k,Number.isSafeInteger(s?.[k])?clamp(s[k],0,12*MAX_XP):0]))
}
// Earlier builds could grant 686 points and refunded bonuses during training.
// Reconstruct only recorded bonuses, retaining the oldest allocations first.
function upgradeRanks(s){
  if(!s?.levels||s.rankRules===2||!Number.isSafeInteger(s.xp)||!s.hero)return s
  const base=Object.fromEntries(Object.keys(SKILLS).map(k=>[k,skillProgress(s.skillXP?.[k]).level]))
  if(Object.keys(base).some(k=>!Number.isSafeInteger(s.levels[k])||s.levels[k]<1||s.levels[k]>110))return s
  const budget=earnedPoints(s.xp,s.pvpResetVersion),levels={...base},allocations=[]
  const keep=k=>{
    if(allocations.length>=budget||levels[k]>=s.levels[k])return
    levels[k]++;allocations.push(k)
  }
  for(const k of allocationHistory(s.allocations))keep(k)
  for(const k of Object.keys(base))while(levels[k]<s.levels[k]&&allocations.length<budget)keep(k)
  const maxHp=legacyMaxHealth(levels.hitpoints)
  return {...s,rankRules:2,levels,allocations,points:budget-allocations.length,
    hero:{...s.hero,maxHp,hp:Math.min(s.hero.hp,maxHp)}}
}
function validPlayer(s){
  if(s?.gridVersion!=null&&s.gridVersion!==gridVersion)return false
  if(typeof s?.spell!=='string'||!Object.hasOwn(SPELLS,s.spell)||SPELLS[s.spell].instant||typeof s.running!=='boolean'||!Number.isFinite(s.energy)||s.energy<0||s.energy>100)return false
  if(s.hero?.id!=='hero'||!s.levels||!validActor(s.hero,s.gearSeparated===true))return false
  if(!validItems(s.stash)||slots(s.stash)>50||('kitClaimed' in s&&typeof s.kitClaimed!=='boolean'))return false
  if(!['bankGold','gold','xp','points','kills','serial'].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0))return false
  if(!Number.isFinite(s.combatTimer)||!Object.keys(SKILLS).every(k=>Number.isSafeInteger(s.levels[k])&&s.levels[k]>0))return false
  if(s.loot!=null&&(!Array.isArray(s.loot)||!s.loot.every(validPile)))return false
  return uniqueInstances(s.hero.bag,Object.values(s.hero.equipped),s.stash,(s.loot||[]).flatMap(p=>p.items))&&validBuild(s)
}
import {friendDecision} from './npc-social.js'
function friendList(ids){
  return Array.isArray(ids)?[...new Set(ids.filter(id=>typeof id==='string'&&/^(?:p[1-9][0-9]{0,14}|bot[0-4]|r[0-9]{1,5})$/.test(id)))].slice(0,100):[]
}
function separateGear(hero,profile){
  if(profile.gearSeparated!==true)for(const id of Object.values(hero.equipped))hero.bag.splice(hero.bag.indexOf(id),1)
  if(savedSecondHand(hero.equipped)&&slots(hero.bag)+Number(profile.gold>0)<PACK_SIZE&&hero.bag.length<10000){
    hero.bag.push(hero.equipped.shield)
    delete hero.equipped.shield
  }
}
function validActor(a,separated=false){
  if(a?.quiver!=null&&(!projectile(a.quiver.id)||!positive(a.quiver.n)||a.quiver.n>1000000))return false
  return a&&[a.x,a.z,a.hp].every(Number.isFinite)&&a.aggro&&validItems(a.bag)&&slots(a.bag)<=PACK_SIZE&&
    a.equipped&&typeof a.equipped==='object'&&!Array.isArray(a.equipped)&&Object.entries(a.equipped).every(([slot,id])=>typeof id==='string'&&Object.hasOwn(ITEMS,id)&&gearSlots.includes(slot)&&
      (ITEMS[id].slot===slot||slot==='ring2'&&ITEMS[id].slot==='ring'&&baseItemId(id)!==baseItemId(a.equipped.ring)||(slot==='shield'&&ITEMS[id].offhand)))&&(compatibleHands(a.equipped)||savedSecondHand(a.equipped))&&legalSockets(a.equipped)&&
    (separated||Object.values(a.equipped).every((id,i,all)=>count(a.bag,id)>=count(all,id)))
}
function validRivals(list){
  return Array.isArray(list)&&[bossStart,bossStart+2,bossStart+3,bossStart+5,camps.length].includes(list.length)&&list.every((r,i)=>validActor(r)&&r.id==='r'+i&&r.home&&Number.isFinite(r.home.x+r.home.z))
}
function validPile(p){
  return p&&validItems(p.items)&&Number.isSafeInteger(p.gold)&&p.gold>=0&&Number.isFinite(p.x+p.z+p.ttl)&&p.ttl>0
}
import {pump,beginRound,endRound,STEP} from './gameplay-clock.js'
export class Game {
  installMines(timers){
    if(this.shared)return
    this.rivals=this.rivals.filter(a=>!a.mineSlot&&!a.density?.wallSite)
    for(const a of this.rivals)if(isMineX(a.home?.x)&&a.species)a.dormant=true
    this.rivals.push(...createMineActors(actor,gear))
    restoreMineTimers(this.rivals,timers??{})
    for(const site of wallSites)this.rivals.push(campCreature(site,this.rivals.length))
  }
  undergroundAction(command){return awardAction(this,command)}
  ensureBosses(){
    for(const a of this.rivals)if(a.training&&!a.species)restoreFighterHealth(a)
    for(const a of this.rivals)if(a.boss||a.dragonType)refreshBoss(a)
    for(const [i,a] of this.rivals.entries()){
      if(!a.species||a.boss||a.dragonType||a.mineSlot||a.wardIndex!=null)continue
      const depthUpgrade=i>=starterStart&&i<bossStart&&!a.homeId&&!a.density&&!a.districtRole&&a.depthRules!==1
      if(a.healthRules===1&&!depthUpgrade)continue
      if(a.density){
        const fresh=campCreature(a.density,i)
        a.hp=rescaleHealth(a.hp,a.maxHp,fresh.maxHp)
        a.maxHp=fresh.maxHp;a.resistances=fresh.resistances
      }else if(i<camps.length&&!a.homeId){
        const fresh=rival(i)
        if(!fresh.species)continue
        if(depthUpgrade)Object.assign(a,{level:fresh.level,beastSkill:fresh.beastSkill,defence:fresh.defence,depthRules:1})
        a.hp=rescaleHealth(a.hp,a.maxHp,fresh.maxHp)
        a.maxHp=fresh.maxHp;a.resistances=fresh.resistances
      }else continue
      a.healthRules=1
    }
    // Saves include the previous monster armour. Refresh it independently
    // of health migrations, leaving the current fight and wounds intact.
    for(const a of this.rivals){
      if(a.species&&!a.training&&!a.player&&!a.rosterId&&a.beastSkill>0&&a.wardIndex==null)
        a.resistances=creatureArmor(a.name,a.form??a.species,a.beastSkill)
    }
    // Append new bosses after the saved roster to keep existing IDs stable.
    if(this.rivals.length>=bossStart){
      for(let i=this.rivals.length;i<camps.length;i++)this.rivals.push(rival(i))
      const titan=this.rivals[bossStart]
      if(titan?.boss==='titan'&&titan.home.z===-540){
        const {home}=rival(bossStart)
        Object.assign(titan,home,{home,warning:null,foe:null})
      }
    }
    for(const i of relocatedCamps){
      const a=this.rivals[i]
      if(a?.homeId||!a?.home||a.home.x<281||a.home.x>369||a.home.z< -145||a.home.z> -9)continue
      const {home}=rival(i)
      Object.assign(a,home,{home,dest:null,foe:null})
    }
    // Upgrade pre-habitat saves without reviving dead monsters or healing wounds.
    for(let i=starterStart;i<bossStart;i++){
      const a=this.rivals[i]
      if(a?.homeId)continue
      if(a?.form==='spider')a.name=spiderName(a.biome)
      if(!a||(a.biome&&a.form)||!['wolf','golem'].includes(a.species))continue
      const fresh=rival(i)
      if(!fresh.form)continue
      const hp=a.hp>0?Math.max(1,Math.round(a.hp*fresh.maxHp/a.maxHp)):0
      if(a.home.x!==fresh.home.x||a.home.z!==fresh.home.z)Object.assign(a,fresh.home,{dest:null})
      for(const key of ['home','biome','form','tint','species','name','level','beastSkill','maxHp','defence','resistances','gearPower'])a[key]=fresh[key]
      a.hp=hp
    }
    dragons.forEach((d,j)=>{
      const i=dragonStart+j,a=this.rivals[i]
      if(a?.homeId)return
      if(a?.species==='wyrm'&&a.home.z===-600&&d.key==='baby'){
        const {home}=rival(i)
        Object.assign(a,home,{home,dest:null,warning:null,targetId:null})
      }
      if(a?.species==='wyrm'&&!a.dragonType&&a.hp>0)Object.assign(a,rival(i))
    })
  }
  constructor({server=false,shared=false}={}){
    this.shared=shared
    this.server=server
    this.events=[]
    this.pendingStrikes=[]
    this.arenaMerchant=actor('arenaTrader','Garrick',-6,79,99,3)
    this.arenaVault={id:'arenaVault',name:'Arena Bank',x:6,z:79}
    this.townMerchants=SHOP_SITES.map(({id,name,x,z,shopLabel,yaw},i)=>
      Object.assign(actor(id,name,x,z,99,i),{shopLabel,yaw}))
    this.innkeeper=Object.assign(actor('innkeeper','Rowan',INN.cx,INN.cz-2.2,99,3),{shopLabel:'Innkeeper',yaw:0})
    this.townMerchant=this.townMerchants.find(a=>a.id==='merchant')
    this.mineMerchant=actor('emberTrader','Sela',497,-22,99,3)
    this.mineMerchant.yaw=1.9
    this.mineVault={id:'emberVault',name:'Bank',x:503,z:-22}
    this.travelers=[
      ['traveler','Bram',-4,-4,'#347865'],
      ['traveler2','Lysa',25,-42,'#915b99'],
      ['traveler3','Teo',-30,-76,'#a06232'],
      ['traveler4','Iona',5,-5,'#ba6854'],
      ['traveler5','Dara',-14,-37,'#7456ab'],
      ['traveler6','Joss',14,-68,'#996249'],
    ].map(([id,name,x,z,color],i)=>Object.assign(actor(id,name,x,z,1,i+2),
      {...clampPoint(x,z),color,merchant:true,district:i%3,legs:i%3,pause:i<3?6:(i-3)*.27,origin:clampPoint(x,z)}))
    this.traveler=this.travelers[0]
    this.adventurers=makeAdventurers()

    this.townVault={id:'vault',name:'Bank',x:3.75,z:3.65}
    this.init()
    this.saveIssue=''
    this.savedAt=0
    this.lastRaw=null
    this.recovery=''
    this.legacy=null
    if(server)return
    try {
      this.lastRaw=localStorage.getItem(key)??null
      const rawBackup=localStorage.getItem(backupKey)
      let s=upgradeRanks(decode(this.lastRaw))
      if(s?.gridVersion!=null&&s.gridVersion!==gridVersion){
        this.saveIssue='Unreadable save. Original protected.'
        return
      }
      const old=key==='wilds-save-v2'&&decode(localStorage.getItem('wilds-save-v1'))
      if(old?.hero?.id==='hero'&&!old.spell){
        this.legacy=this.readCharacter({...old,stash:old.stash??[],kitClaimed:old.kitClaimed??true,
          bankGold:0,running:false,energy:100,spell:'spark'})
      }
      if(validPlayer(s)){
        s=upgradeHealth(s)
        for(const k of playerFields)this[k]=s[k]
        Object.assign(this,manaState(s),agilityData(s),eliteData(s),craftData(upgradeResources(s)))
        this.issueStarterTools()
        this.shortcutLock=Number.isFinite(s.shortcutLock)?clamp(s.shortcutLock,0,10):0
        this.friends=friendList(s.friends)
        this.skillXP=skillRecord(s.skillXP)
        this.allocations=allocationHistory(s.allocations)
        for(const a of [this.hero,...(Array.isArray(s.rivals)?s.rivals:[])])if(a&&typeof a==='object')restoreFloor(a)
        Object.assign(this.hero,safeSummitReturn(this.hero.x,this.hero.z,this.agilityLevel))
        restoreGrid(this.hero)
        this.hero.spellSlots=spellSlots(this.hero.spellSlots)
        restoreTonics(this.hero,this.hero,this.levels)
        separateGear(this.hero,s)
        this.kitClaimed??=true
        if(validRivals(s.rivals)){this.rivals=s.rivals;this.ensureBosses();this.rivals.forEach(restoreGrid)}
        else this.recovery='Your character and bank were restored. Rivals have respawned.'
        if(!this.server){this.installMines(s.mineTimers);restoreOreTimers(this.resourceRealm??this,s.ore);this.awardSave=s.awardSave;this.fireKey=s.fireKey===true}
        this.loot=Array.isArray(s.loot)?s.loot.filter(validPile):[]
        this.actors=[this.hero,...this.rivals]
        this.refreshLoot()
        this.stats()
        this.savedAt=s.savedAt||Date.now()
      }else if(this.lastRaw!=null||rawBackup!=null){
        const backup=this.readCharacter(decode(rawBackup))
        if(backup){
          this.applyCharacter(backup)
          this.recovery='Recovered your character and bank from the backup.'
          this.savedAt=backup.savedAt||Date.now()
        }else this.saveIssue='Unreadable save. Original protected.'
      }
    } catch {this.saveIssue='Storage unavailable.'}
  }
  // Export only player data. Never import arbitrary scene objects or markup.
  character(){
    const profile=Object.fromEntries(playerFields.map(k=>[k,this[k]]))
    Object.assign(profile,manaState(this),agilityData(this),eliteData(this),craftData(this))
    profile.shortcutLock=this.shortcutLock
    if(this.circuit&&!this.shortcut&&this.hero.shortcutY!=null){
      profile.hero={...this.hero}
      delete profile.hero.shortcutY
    }
    // Rejoin at the courtyard stairs, even if the player left during a lift ride.
    if(this.hero.galleryY||this.flightOfStairs){
      profile.hero={...this.hero,x:this.hero.x<0?-40:40,z:120,moving:false,route:null}
      delete profile.hero.galleryY
      delete profile.hero.shortcutY
      delete profile.hero.obstaclePhase
      delete profile.hero.logPose
    }
    // The last safe landing is the only durable pose during a crossing.
    if(this.shortcut&&!this.hero.galleryY){
      profile.hero={...this.hero,...this.shortcut.start,moving:false,route:null}
      delete profile.hero.shortcutY
      delete profile.hero.obstaclePhase
      delete profile.hero.logPose
      delete profile.hero.glider
    }
    return {...profile,gridVersion,healthRules:1,rankRules:2,friends:this.friends,gearSeparated:true,format:'riftmarch-character-1',savedAt:Date.now()}
  }
  readCharacter(s){
    s=upgradeRanks(s)
    if(!validPlayer(s))return null
    s=upgradeHealth(s)
    const h=actor('hero','You',0,2.7,maxHealth(s.levels.hitpoints))
    // Keep only discovered routes and defeated patrol flags for known mines.
    for(const zone of ['M12W','M12X','M12Y','M12Z']){
      const flags=s.hero.mineNotes?.[zone]
      if(Number.isInteger(flags)&&flags>0&&flags<=3)(h.mineNotes??={})[zone]=flags
    }
    h.glyphs=glyphLoadout(s.hero.glyphs)
    h.boltCount=Number.isInteger(s.hero.boltCount)?s.hero.boltCount&3:0
    for(const k of ['x','z','yaw','hp','skull','cd','slow','healCd','root','immunity','fragile'])if(Number.isFinite(s.hero[k]))h[k]=s.hero[k]
    if(instanceAt(h.x)==='rift'&&GATES.some(g=>g.id===s.hero.returnGate&&instanceAt(g.toX)==='rift'))h.returnGate=s.hero.returnGate
    if(cleanAppearance(s.hero.appearance))h.appearance=cleanAppearance(s.hero.appearance)
    h.autoRetaliate=s.hero.autoRetaliate===true
    h.wardCharge=Number.isFinite(s.hero.wardCharge)?clamp(s.hero.wardCharge,0,100):100
    h.specialRecharge=Number.isFinite(s.hero.specialRecharge)?clamp(s.hero.specialRecharge,0,30):0
    h.mealDelay=Number.isFinite(s.hero.mealDelay)?clamp(s.hero.mealDelay,0,2):0
    h.potionCd=Number.isFinite(s.hero.potionCd)?clamp(s.hero.potionCd,0,1.8):0
    h.specialEnergy=Number.isFinite(s.hero.specialEnergy)?clamp(s.hero.specialEnergy,0,100):100
    if(courtAt(h)||h.x>=870&&h.x<=930)Object.assign(h,arenaStop)
    if(Object.hasOwn(WAYPOINTS,s.hero.boundHome))h.boundHome=s.hero.boundHome
    h.stance=stances.includes(s.hero.stance)?s.hero.stance:'accurate'
    for(const key of ['poison','weaken'])h[key]=clamp(Number(s.hero[key])||0,0,24)
    restoreTonics(h,s.hero,s.levels)
    h.towerY=s.hero.towerY
    h.upper=s.hero.upper
    restoreFloor(h)
    Object.assign(h,safeSummitReturn(h.x,h.z,levelForAgility(s.agilityXP)))
    restoreGrid(h)
    // applyCharacter calls stats to cap HP after restoring qualified gear.
    h.hp=Math.max(0,h.hp)
    if(h.hp===0)h.dead=1
    h.bag=s.hero.bag.filter(id=>!ITEMS[id]?.vaultKey)
    for(const [bot,slot] of Object.entries(s.hero.packs||{})){
      if(!/^bot[0-4]$/.test(bot)||typeof slot?.id!=='string'||!Object.hasOwn(ITEMS,slot.id)||!positive(slot.n)||slot.n>(ITEMS[slot.id].stackable?1000000:1))continue
      h.packs??={}
      h.packs[bot]={id:slot.id,n:slot.n}
    }
    h.spellSlots=spellSlots(s.hero.spellSlots)
    h.autocast=s.hero.autocast===true
    if(s.hero.quiver)h.quiver={id:s.hero.quiver.id,n:s.hero.quiver.n}
    for(const slot of gearSlots)if(s.hero.equipped[slot])h.equipped[slot]=s.hero.equipped[slot]
    separateGear(h,s)
    const levels=Object.fromEntries(Object.keys(SKILLS).map(k=>[k,s.levels[k]]))
    const clean=Object.fromEntries(playerFields.map(k=>[k,s[k]]))
    return {...clean,...manaState(s),healthRules:1,rankRules:2,...agilityData(s),...eliteData(s),...craftData(upgradeResources(s)),shortcutLock:Number.isFinite(s.shortcutLock)?clamp(s.shortcutLock,0,10):0,
      rested:Number.isFinite(s.rested)?clamp(s.rested,0,2):0,allocations:allocationHistory(s.allocations),friends:friendList(s.friends),gearSeparated:true,hero:h,levels,skillXP:skillRecord(s.skillXP),stash:s.stash.slice(),kitClaimed:s.kitClaimed??true,savedAt:Number.isFinite(s.savedAt)?s.savedAt:0}
  }
  issueStarterTools(){
    if(this.kitClaimed&&!this.starterAxe){
      if(this.usedSlots(this.bag)<PACK_SIZE){this.bag.push('hatchet1');this.starterAxe=true}
      else if(this.usedSlots(this.stash)<50){this.stash.push('hatchet1');this.starterAxe=true}
    }
    if(this.boxIssued)return
    if(!this.bag.includes('toolBox')&&!this.stash.includes('toolBox')){
      if(this.usedSlots(this.bag)<PACK_SIZE)this.bag.push('toolBox')
      else if(this.usedSlots(this.stash)<50)this.stash.push('toolBox')
      else return
    }
    this.boxIssued=true
  }
  applyCharacter(s){
    this.init()
    for(const k of playerFields)this[k]=s[k]
    Object.assign(this,manaState(s),agilityData(s),eliteData(s),craftData(upgradeResources(s)))
    this.issueStarterTools()
    this.shortcutLock=Number.isFinite(s.shortcutLock)?clamp(s.shortcutLock,0,10):0
    this.friends=friendList(s.friends)
    this.actors=[this.hero,...this.rivals]
    this.stats()
  }
  restoreCharacter(s){
    const clean=this.readCharacter(s)
    if(!clean||this.saveIssue==='Newer save in another tab.')return false
    this.events.length=0
    this.applyCharacter(clean)
    this.attachSoloVesper?.()
    this.saveIssue=''
    this.save()
    return true
  }
  save(){
    if(this.server)return true
    if(this.saveIssue==='Unreadable save. Original protected.')return false
    try {
      if((localStorage.getItem(key)??null)!==this.lastRaw){
        this.saveIssue='Newer save in another tab.'
        return false
      }
      if(!validPlayer(this)){this.saveIssue='Invalid character. Last save protected.';return false}
      const player=this.character()
      this.checkSoloDungeon?.()
      const world=this.soloSurface??this
      if(this.soloSurface){
        const exit=this.run.d.gates[1]
        player.hero={...player.hero,x:exit.toX,z:exit.toZ,returnGate:undefined,upper:false}
      }
      const raw=JSON.stringify({...player,rivals:world.rivals.filter(a=>!a.mineSlot&&!a.density?.wallSite&&a.wardIndex==null),ore:oreTimers(this.resourceRealm??this),mineTimers:mineTimers(world.rivals),awardSave:this.dungeonRuns?awardWorld(this.dungeonRuns):this.awardSave,fireKey:!!this.fireKey,loot:world.loot})
      if(this.lastRaw&&!decode(this.lastRaw)?.gridVersion&&localStorage.getItem(key+'-pre-grid')==null){
        localStorage.setItem(key+'-pre-grid',this.lastRaw)
        const backup=localStorage.getItem(backupKey)
        if(backup)localStorage.setItem(backupKey+'-pre-grid',backup)
      }
      localStorage.setItem(key,raw)
      this.lastRaw=raw
      this.savedAt=player.savedAt
      this.saveIssue=''
      try{localStorage.setItem(backupKey,JSON.stringify(player));this.backupFailed=false}catch{this.backupFailed=true}
      return true
    }catch{this.saveIssue='Storage unavailable.';return false}
  }
  init(){
    this.pendingStrikes=[]
    resetAgilityAttempt(this)
    Object.assign(this,agilityData({}),eliteData({}),craftData({}))
    this.shortcutLock=0
    this.shortcut=null
    this.gearSeparated=true
    this.hero=actor('hero','You',.5,2.5,START_HP)
    this.hero.bag.push('toolBox')
    this.boxIssued=true
    this.masteryLoadout=null
    Object.assign(this,manaState())
    this.hero.specialEnergy=100
    this.hero.spellSlots=spellSlots()
    this.hero.yaw=Math.PI
    this.friends=[]
    this.stash=[]
    this.running=false
    this.energy=100
    this.bankGold=0
    this.regen=0
    this.spell='spark'
    this.request=this.lootMenuId=null
    this.kitClaimed=false
    this.rivals=this.shared?[]:camps.map((_,i)=>rival(i))
    if(!this.server)this.installMines()
    this.actors=[this.hero,...this.rivals]
    this.testRunes={}
    this.rested=0
    this.skillXP=skillRecord({hitpoints:12*xpForLevel(START_HP)})
    this.allocations=[]
    this.levels=Object.fromEntries(Object.keys(SKILLS).map(k=>[k,k==='hitpoints'?START_HP:1]))
    this.gold=this.xp=this.kills=this.serial=this.combatTimer=0
    this.pvpResetVersion=0
    this.points=earnedPoints(this.xp,this.pvpResetVersion)
    this.targetId=this.goal=null
    this.dx=this.dz=this.elapsed=0
    this.loot=[]
    this.stats()
  }
  reset(){this.events.length=0;this.init();this.attachSoloVesper?.();this.saveIssue='';this.save()}
  get equipped(){return this.hero.equipped}
  get bag(){return this.hero.bag}
  get food(){return this.bag.filter(id=>ITEMS[id]?.slot==='food').length}
  get area(){return inVenue(this.hero)?'arena':instanceAt(this.hero.x)}
  get atExchange(){return this.hero.hp>0&&booths.some(booth=>dist(this.hero,booth)<=2.8)}
  visitExchange(){
    const distance=p=>dist(this.hero,p)
    return this.visitTownSite(exchangeStops.reduce((a,b)=>distance(a)<=distance(b)?a:b))
  }
  galleryStairs(index){useGallery(this,index)}
  tomato(id){return throwTomato(this,id)}
  visitArena(){return this.visitTownSite(arenaStop)}
  visitTownSite(site){
    if(this.hero.hp<=0||this.inDuel())return false
    if(instanceAt(this.hero.x)!=='wild'){this.log('Return to Alderwatch first.');return false}
    this.targetId=this.hero.route=null
    if(exchangeStops.includes(site)&&this.atExchange){
      this.goal=null
      this.emit('exchangeOpen',this.hero)
      return true
    }
    this.goal=site
    this.log(site!==arenaStop?'Walking to the Grand Exchange in the west market.':'Walking south to the dueling grounds.')
    return true
  }
  get merchant(){return this.area==='arena'?this.arenaMerchant:this.area==='mine'?this.mineMerchant:this.townMerchant}
  get vault(){return this.area==='arena'?this.arenaVault:this.area==='mine'?this.mineVault:this.townVault}
  get shopCap(){
    if(this.area==='rift')return 0
    if(this.area==='arena')return 10
    if(this.area==='mine')return 0
    const trader=this.travelers.find(t=>this.nearTraveler(t))
    return trader?Math.min(60,10+wildLevel(trader.z)*10):10
  }
  get townShop(){
    if(this.area==='wild'&&this.hero.hp>0&&this.inTown)
      return this.townMerchants.find(a=>dist(this.hero,a)<=2.3&&isInsideShop(a.id,this.hero.x,this.hero.z))
  }
  get shopItems(){
    const items=stock.get(this.shopCap),shop=this.townShop
    return shop?items.filter(id=>department(ITEMS[id])===shop.shopLabel):items
  }
  get inTown(){return safe(this.hero)}
  get atBank(){return this.hero.hp>0&&this.inTown&&dist(this.hero,this.vault)<=2.3}
  nearTraveler(a){return this.hero.hp>0&&dist(this.hero,a)<=2.3&&clear(this.hero,a)}
  get atTraveler(){return this.travelers.some(a=>this.nearTraveler(a))}
  get atShop(){return this.atTraveler||!!this.townShop||(this.area!=='wild'&&this.hero.hp>0&&this.inTown&&dist(this.hero,this.merchant)<=2.3)}
  travelTick(dt){
    planRivals(this,dt,clearLine)
    for(const a of this.adventurers){
      prepareActor(this,a)
      a.moving=false
      if(a.pause>0){a.pause-=dt;continue}
      if(!a.dest){
        a.skillPose=null
        a.index=(a.index+1)%a.stops.length
        const stop=a.stops[a.index]
        a.dest={...stop,...nearestGrid(a,stop.x,stop.z)}
        a.route=null
      }
      this.step(a,a.dest,2.25,dt)
      if(dist(a,a.dest)<.08||!a.route?.steps.length){
        a.skillPose=a.dest.pose
        a.moving=false
        a.pause=a.skillPose?4.8:2
        a.dest=null
      }
    }
    for(const a of this.travelers){
      prepareActor(this,a)
      a.moving=false
      if(a.pause>0){a.pause-=dt;continue}
      if(!a.dest){
        const band=a.district
        const inside=p=>p.z<0&&instanceAt(p.x)==='wild'&&Math.floor((wildLevel(p.z)-1)/3)===band
        // Serve nearby customers first. Keep a local circuit and avoid
        // sending several traders to the same customer at once.
        let client=null,best=24
        if(a.legs%4!==3)for(const r of this.rivals){
          if(r.dormant||!r.hp||!r.home||Math.abs(r.home.x-a.x)>24||Math.abs(r.home.z-a.z)>24)continue
          const d=dist(a,r.home)
          if(d<2||d>=best||!inside(r.home)||!trading.needsSupplies(r))continue
          if(this.travelers.some(t=>t!==a&&dist(t.dest||t,r.home)<3))continue
          client=r.home
          best=d
        }
        const aim=client||a.origin
        const heading=dist(a,aim)>5?Math.atan2(aim.z-a.z,aim.x-a.x):a.legs*2.4+a.origin.x
        for(let attempt=0;attempt<8;attempt++){
          // Try progressively wider detours if a direct approach is blocked.
          const angle=heading+Math.ceil(attempt/2)*(attempt%2?1:-1)*.78
          const radius=attempt<3?12:5
          const dest=attempt===0&&dist(a,aim)>5?{...aim}:
            clampPoint(a.x+radius*Math.cos(angle),a.z+radius*Math.sin(angle))
          if(!inside(dest)||dist(a,dest)<1)continue
          // Choose a visible local leg. A wandering shopkeeper must never search
          // a thousand units across the entire wilderness during a single tick.
          const length=dist(a,dest)
          if(length>24){
            const k=24/length
            dest.x=a.x+(dest.x-a.x)*k
            dest.z=a.z+(dest.z-a.z)*k
          }
          if(!inside(dest)||!clearLine(a.x,a.z,dest.x,dest.z))continue
          const steps=pathTo(a.x,a.z,dest.x,dest.z,!!a.upper,!!dest.upper,Infinity,a)
          if(!steps.length||!steps.every(inside))continue
          a.dest={...dest,...steps.at(-1)}
          a.route={...a.dest,steps}
          a.legs++
          break
        }
        if(!a.dest){a.pause=1;continue}
      }
      this.step(a,a.dest,1.6,dt)
      if(dist(a,a.dest)<.08||!a.route?.steps.length){a.dest=null;a.pause=2+a.legs%4}
    }
  }
  friendByName(input){
    const key=input.trim().replace(/ +/g,' ').toLowerCase()
    const actor=this.rivals.find(a=>(a.player||a.rosterId)&&a.name?.toLowerCase()===key)
    return !!actor&&this.friend(actor.id,true)
  }
  friend(id,add){
    if(add){
      const peer=this.rivals.find(r=>r.id===id)??this.friendLookup?.(id)
      if(id===this.hero.id||!peer||this.friends.includes(id)||!peer.player&&(!peer.rosterId||!friendDecision(this,peer)))return false
      if(this.friends.length>=100){this.log('Friends list full.');return false}
      this.friends.push(id)
    }else{
      if(!this.friends.includes(id))return false
      this.friends.splice(this.friends.indexOf(id),1)
    }
    this.log(add?'Friend added. Look for a star beside their name.':'Friend removed.')
    this.save()
    return true
  }
  follow(id){
    const peer=this.rivals.find(r=>r.player&&r.id===id&&r.hp>0)
    if(!peer||peer.shortcutY!=null||!this.hero.hp||instanceAt(peer.x)!==instanceAt(this.hero.x))return false
    this.targetId=null;this.goal=peer;this.hero.route=null
    this.log('Following '+peer.name+'. Click the ground to stop.')
    return true
  }
  visitTraveler(id='traveler'){
    const a=this.travelers.find(t=>t.id===id)
    if(!a)return
    this.targetId=null;this.goal=a;this.hero.route=null
  }
  get wildLevel(){return depth(this.hero)}
  refreshLoot(dt=0){
    if(!this.loot.length)return
    const now=Date.now()
    let kept=0
    for(let i=0;i<this.loot.length;i++){
      const p=this.loot[i]
      // Simulation and wall time overlap. Only the more advanced clock wins.
      if(!Number.isFinite(p.expiresAt))p.expiresAt=now+p.ttl*1000
      p.simRemaining=(p.simRemaining??p.ttl)-dt
      p.ttl=Math.min(p.ttl,p.simRemaining,(p.expiresAt-now)/1000)
      if(p.ttl<=1e-8)continue
      if(kept!==i)this.loot[kept]=p
      kept++
    }
    if(kept!==this.loot.length)this.loot.length=kept
  }
  get visibleLoot(){
    this.refreshLoot()
    return this.loot.filter(p=>p.fireKeyDrop?(this.canTakeKey?this.canTakeKey(p):true):visible(p,this.hero))
  }
  get opponent(){
    return this.rivals.find(r=>r.id===this.targetId&&r.hp>0)||
      this.rivals.find(r=>r.foe===this.hero.id&&this.canFight(r))||null
  }
  sameParty(a,b){
    return a==='hero'&&!!this.social?.party?.some(p=>p.id===b)
  }
  inDuel(){return this.social?.duel?.status==='active'}
  duelRules(){return this.inDuel()?this.social.duel:null}
  isDuel(a,b){return !!(this.inDuel()&&a===this.hero&&b?.id===this.social.duel.peer.id&&courtAt(a)&&courtAt(a)===courtAt(b))}
  canFight(r){return !!r&&!concealedFrom(this.hero,r)&&!smokeBlocked(this.hero,r)&&(this.isDuel(this.hero,r)||!this.sameParty(this.hero.id,r.id)&&lawful(this.hero,r))}
  usedSlots(list){return slots(list)+Number(list===this.bag?this.gold>0:list===this.stash&&this.bankGold>0)}
  grantGold(amount,pile){
    if(this.gold||slots(this.bag)<PACK_SIZE){this.gold+=amount;return true}
    if(!pile||!this.loot.includes(pile)){
      pile={id:'pile'+(++this.serial),x:this.hero.x,z:this.hero.z,items:[],gold:0,ttl:60,expiresAt:Date.now()+60000,ownerId:this.hero.id}
      this.loot.push(pile)
    }
    pile.gold+=amount
    this.log('Pack full. Your gold is on the ground.')
    return false
  }
  setWard(style){return applyPrayer(this,style)}
  chainSpecial(){
    const a=this.hero,id=a.equipped.weapon,spec=ITEMS[id]?.special
    if(this.duelRules()?.specials===false)return false
    if(!a.hp||!a.armed||!spec||a.specialEnergy<2*spec.cost){
      this.log('Need energy for two specials.');return false
    }
    a.specialQueued=true;a.specialWeapon=id;a.doubleStrike=true
    this.log(spec.instant?'Two Aftershocks queued. Time them with a ready swing for a third hit.':'Two specials queued. Click the special to cancel.')
    return true
  }
  toggleSpecial(){
    const a=this.hero,weapon=a.equipped.weapon
    if(this.duelRules()?.specials===false||!a.hp||!a.armed||!ITEMS[weapon]?.special||a.specialEnergy<ITEMS[weapon].special.cost)return false
    if(a.specialQueued)cancelSpecial(a)
    else{delete a.doubleStrike;a.specialQueued=true;a.specialWeapon=weapon}
    this.log(ITEMS[weapon].special.name+(a.specialQueued?' queued.':' cancelled.'))
    return true
  }
  toggleRetaliate(){
    this.hero.autoRetaliate=!this.hero.autoRetaliate
    this.log('Auto-retaliate '+(this.hero.autoRetaliate?'on.':'off.'))
    this.save()
  }
  toggleRun(){this.running=!this.running;this.save();return this.running}
  claimKit(){
    if(this.area!=='wild'||!this.inTown||!this.atShop||this.kitClaimed)return false
    const worn={weapon:'sword1',armor:'armor1',shield:'shield1'}
    const displaced=Object.keys(worn).map(slot=>this.equipped[slot]).filter(Boolean)
    const kit=[...displaced,...(this.starterAxe?[]:['hatchet1']),'bow1','staff1','food','food','food',...units(20,'arrow'),...units(16,'rune')]
    if(slots([...this.bag,...kit])+Number(this.gold>0)>PACK_SIZE)return this.log('Make room for the starter kit at the bank.')||false
    this.kitClaimed=true
    this.starterAxe=true
    this.bag.push(...kit)
    Object.assign(this.equipped,worn)
    this.stats()
    this.log('Starter kit claimed. Iron blade, mail and shield equipped.')
    this.save()
    return true
  }
  depositGold(n){
    if(!this.atBank||!positive(n)||n>this.gold)return false
    if(!this.bankGold&&this.usedSlots(this.stash)>=50){this.log('Bank full.');return false}
    this.gold-=n;this.bankGold+=n;this.save();return true
  }
  withdrawGold(n){
    if(!this.atBank||!positive(n)||n>this.bankGold)return false
    if(!this.gold&&this.usedSlots(this.bag)>=PACK_SIZE){this.log('Inventory full.');return false}
    this.bankGold-=n;this.gold+=n;this.save();return true
  }
  deposit(id,count=1){return !ITEMS[id]?.vaultKey&&this.#transfer(this.bag,this.stash,id,count)}
  withdraw(id,count=1){return this.#transfer(this.stash,this.bag,id,count)}
  #transfer(from,to,id,count){
    if(!this.atBank||!Number.isSafeInteger(count)||count<1||typeof id!=='string'||!Object.hasOwn(ITEMS,id))return false
    if(!fits(to,id,count,to===this.bag?PACK_SIZE-Number(this.gold>0):50-Number(this.bankGold>0))){this.log('No free slots.');return false}
    if(from.filter(item=>item===id).length<count)return false
    for(let i=from.length-1;i>=0&&count;i--){
      if(from[i]!==id)continue
      from.splice(i,1)
      to.push(id)
      count--
    }
    this.save()
    return true
  }
  depositAll(){
    if(!this.atBank||!this.bag.length)return false
    if(slots(this.stash.concat(this.bag))+Number(this.bankGold>0)>50){this.log('Bank full. Deposit fewer items.');return false}
    this.stash=this.stash.concat(this.bag)
    this.hero.bag=[]
    this.save()
    return true
  }
  agilityHit(){
    this.shortcutLock=10
    this.recoveryLock=10
    resetAgilityAttempt(this)
  }
  emit(type,a,extra={}){
    if(type==='damage'&&a===this.hero&&extra.amount>0)this.agilityHit()
    this.events.push({type,actorId:a.id,x:a.x,z:a.z,upper:!!a.upper,shortcutY:a.shortcutY,towerY:a.towerY,...extra})}
  log(text,channel){this.emit('log',this.hero,{text,channel})}
  trainedLevel(key){
    return Math.min(this.levels[key],skillProgress(this.skillXP[key]).level)
  }
  skillLabel(key){
    const base=this.trainedLevel(key),bonus=this.levels[key]-base
    return (base+bonus)+'/'+base
  }
  stats(){
    gear(this.hero,this.levels,this.testUnlock,this)
    this.hero.masteryPassives=acceptLoadout(this,this.masteryLoadout,true)
    this.hero.playerMagic=this.levels.magic
    this.hero.playerPrayer=this.levels.prayer
    this.hero.playerDefence=this.levels.defence*1.5
    this.hero.maxHp=maxHealth(this.levels.hitpoints)
    this.hero.hp=Math.min(this.hero.maxHp,this.hero.hp)
    this.hero.level=combatLevel(Object.fromEntries(Object.keys(SKILLS).map(k=>[k,this.trainedLevel(k)])))
  }
  train(k){
    if(!canAllocate(this,k))return
    this.points--;this.levels[k]++;this.allocations.push(k);this.stats()
    if(k==='hitpoints'&&this.hero.hp>0)this.hero.hp=Math.min(this.hero.maxHp,this.hero.hp+1)
    this.emit('level',this.hero,{text:SKILLS[k]+' '+this.skillLabel(k)+' · PvP point assigned.',skill:k})
    this.save()
  }
  unequip(slot){
    if(slot==='ammo'){
      const q=this.hero.quiver
      if(!q||this.hero.hp<=0)return false
      if(!fits(this.bag,q.id,q.n,PACK_SIZE-Number(this.gold>0))){this.log('Inventory full.');return false}
      this.hero.bag=this.bag.concat(units(q.n,q.id))
      this.hero.quiver=null
      this.save()
      return true
    }
    if(this.hero.hp<=0||!Object.hasOwn(this.equipped,slot))return false
    const removeDagger=slot==='weapon'&&ITEMS[this.equipped.shield]?.offhand
    if(this.usedSlots(this.bag)+(removeDagger?2:1)>PACK_SIZE){this.log('Inventory full.');return false}
    if(removeDagger){
      this.bag.push(this.equipped.shield)
      delete this.equipped.shield
    }
    this.bag.push(this.equipped[slot])
    delete this.equipped[slot]
    if(slot==='weapon')this.hero.autocast=false
    this.stats()
    this.save()
    return true
  }
  meetsRequirement(id,explain=false){
    const item=ITEMS[id]
    if(!item)return false
    if(item.requirement?.pvp){
      if(this.testUnlock&&(item.collection||item.page))return true
      const {skill,level}=item.requirement
      const gates=Object.entries(item.requirement.gates??{[skill]:level})
      const ok=gates.every(([key,min])=>pvpBuildLevel(this,key)>=min)
      if(!ok&&explain)this.log(item.name+' requires '+gates.map(([key,min])=>SKILLS[key]+' '+min).join(' + ')+' from training and PvP. Boosts do not count.')
      return ok
    }
    if(this.testUnlock||qualifies(item,this.levels))return true
    const {skill,level,strength}=item.requirement
    if(explain&&strength)this.log(item.name+' requires Attack '+level+' and Strength '+strength+'.')
    else if(explain)this.log(item.name+' requires '+SKILLS[skill]+' '+level+'. You have '+this.levels[skill]+'. Boosts do not count.')
    return false
  }
  setAppearance(value){
    const face=cleanAppearance(value)
    if(!face)return false
    this.hero.appearance=face
    this.save()
    return true
  }
  setStance(stance){
    if(!stances.includes(stance)||this.hero.hp<=0)return false
    this.hero.stance=stance
    this.save()
    return true
  }
  combatStats(opponent=null,attacker=this.hero){
    return combatStats(this,ITEMS,SPELLS,opponent,attacker)
  }
  setStyle(style){
    const strength=it=>{
      const id=it.ammo&&projectileFor(this.hero,it.ammo)
      const ammo=id?Math.min(it.ammoCap,projectile(id).strength):0
      return (it.stats.Power+ammo)*100+it.stats.Accuracy
    }
    if(this.hero.hp<=0)return false
    const current=this.hero.armed&&ITEMS[this.equipped.weapon]
    if(current?.style==='magic'&&(style==='melee'||style==='magic')){
      this.hero.autocast=style==='magic'
      this.stats()
      this.save()
      return true
    }
    const id=this.bag.filter(id=>ITEMS[id].slot==='weapon'&&ITEMS[id].style===style&&this.meetsRequirement(id)).sort((a,b)=>strength(ITEMS[b])-strength(ITEMS[a]))[0]
    if(current&&current.style===style&&(!id||strength(current)>=strength(ITEMS[id])))return true
    if(id)return this.#equip(this.bag.indexOf(id),'weapon',style==='magic')
    const locked=this.bag.find(id=>ITEMS[id].slot==='weapon'&&ITEMS[id].style===style)
    if(locked)return this.meetsRequirement(locked,true)
    if(style==='melee')return !current||this.unequip('weapon')
    this.log('You need a '+(style==='magic'?'staff':'bow')+'.')
    return false
  }
  bindSpell(slot,id){
    if(!Number.isInteger(slot)||slot<0||slot>=3||typeof id!=='string'||!Object.hasOwn(SPELLS,id))return false
    this.hero.spellSlots=spellSlots(this.hero.spellSlots)
    this.hero.spellSlots[slot]=id
    this.save()
    return true
  }
  setSpell(id){
    if(!Object.hasOwn(SPELLS,id)||this.hero.hp<=0)return false
    const spell=SPELLS[id]
    if(!spellAccess(this,spell)){this.log(membersOnly(this,spell)?'Members only.':'Requires Magic '+spell.level+'.');return false}
    if(spell.instant){
      if(this.inDuel()){this.log('Instant spells are disabled in duels.');return false}
      const h=this.hero
      if(h.cd>0&&!(spell.instant==='teleport'&&(h.immortal||this.vaultReview))){this.log('Wait for your attack cooldown.');return false}
      if(spell.instant==='cleanse'&&!h.poison){this.log('You are not poisoned.');return false}
      const healer=spell.heal&&endgamePair(h)==='Healer'
      const ally=healer&&this.rivals.filter(p=>p.player&&p.hp>0&&p.hp<p.maxHp&&this.sameParty(h.id,p.id)&&
        !courtAt(p)&&!p.galleryY&&combatDistance(h,p)<=12&&shotClear(h,p)).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]
      if(spell.heal&&!ally&&h.hp>=h.maxHp){this.log('Health is full.');return false}
      const arrival=WAYPOINTS[spell.destination??h.boundHome]
      if(spell.instant==='teleport'&&arrival&&!iceAccess(this,arrival.x,arrival.z))return false
      if(!this.vaultReview&&!h.immortal&&spell.instant==='teleport'&&arrival&&requiredLevel(arrival.x,arrival.z)>this.agilityLevel)return false
      if(!this.vaultReview&&!h.immortal&&spell.instant==='teleport'&&(this.combatTimer>0||h.root>0)){
        this.log('Cannot recall while fighting or rooted.');return false
      }
      const cost=spellCost(spell,h,ITEMS)
      for(const [key,n] of Object.entries(cost))if(count(h.bag,key)+(this.testRunes?.[key]||0)<n){
        this.log('Need '+n+' × '+ITEMS[key].name+'.');return false
      }
      for(const [key,n] of Object.entries(cost))for(let i=0;i<n;i++)this.spendSupply(h,key)
      if(spell.instant==='cleanse'){h.poison=0;clearPoisonSource(h);poisonDelays.delete(h)}
      else if(spell.heal){
        const bonus=collectionBonuses(h,this.duelRules()?.unarmored)
        const restored=Math.round(spell.heal*(healer?1.35:1)*bonus.healing)
        if(h.stoneTime>0){h.barrierTime=5;h.stoneTime=0}
        this.heal(h,Math.round(restored*bonus.selfHealing))
        if(ally)this.heal(ally,Math.ceil(restored/2))
      }
      else{
        this.teleportTo(spell.destination??h.boundHome)
      }
      recordSpellCast(h)
      this.emit('cast',h,{spell:spell.name})
      h.cd=2.4
      const gain=this.gainSkill('magic',12*(spell.xp??Math.max(1,Math.ceil(spell.level/5))))
      if(gain)this.emit('skillXP',this.hero,{gains:{magic:gain},source:spell.name})
      this.log(spell.name+' cast.')
      this.save()
      return true
    }
    this.spell=id
    if(ITEMS[this.equipped.weapon]?.style==='magic'||this.bag.some(item=>ITEMS[item].slot==='weapon'&&ITEMS[item].style==='magic'))this.setStyle('magic')
    this.log(spell.name+' selected.')
    this.save()
    return true
  }
  use(i){
    if(!Number.isInteger(i))return false
    const id=this.bag[i]
    if(!id||this.hero.hp<=0)return false
    if(id==='toolBox')return false
    if(this.inDuel()&&(ITEMS[id].slot==='bones'||ITEMS[id].slot==='potion'&&!this.duelRules()?.potions))return false
    if(ITEMS[id].slot==='bones'){
      if(this.trainedLevel('prayer')>=MAX_LEVEL)return false
      this.bag.splice(i,1)
      const prayer=this.gainSkill('prayer',ITEMS[id].stats['Prayer XP']*12)
      if(prayer)this.emit('skillXP',this.hero,{gains:{prayer},source:'Burial'})
      this.log('Buried '+ITEMS[id].name.toLowerCase()+'. +'+prayer+' Prayer XP.')
      this.save()
      return true
    }
    if(ITEMS[id].slot==='food')return this.eat(i)
    if(ITEMS[id].slot==='raw'){this.log(ITEMS[id].desc);return false}
    if(ITEMS[id].slot==='potion'){
      if(!drinkPotion(this,i))return false
      this.stats()
      this.save()
      return true
    }
    const item=ITEMS[id]
    if(!this.meetsRequirement(id,true))return false
    if(item.stackable&&item.style==='ranged'){
      const old=this.hero.quiver,bag=this.bag.filter(x=>x!==id)
      const n=this.bag.length-bag.length+(old?.id===id?old.n:0)
      if(n>1000000){this.log('Quiver full.');return false}
      this.hero.bag=old&&old.id!==id?bag.concat(units(old.n,old.id)):bag
      this.hero.quiver={id,n}
      this.save()
      return true
    }
    if(item.stackable){
      if(item.style==='magic'){
        const spell={rune:'spark',fireRune:'flame',voidRune:'drain'}[id]
        if(!this.setSpell(spell))return false
      }
      return this.setStyle(item.style)
    }
    if(item.slot==='ring'){
      if([this.equipped.ring,this.equipped.ring2].map(baseItemId).includes(baseItemId(id))){this.log('Choose two different rings.');return false}
      return this.#equip(i,this.equipped.ring&&!this.equipped.ring2?'ring2':'ring')
    }
    return this.#equip(i,item.slot)
  }
  equipOffhand(i){
    if(!Number.isInteger(i)||this.hero.hp<=0)return false
    const item=ITEMS[this.bag[i]]
    if(!item?.offhand||!this.meetsRequirement(this.bag[i],true))return false
    if(this.equipped.weapon&&!this.meetsRequirement(this.equipped.weapon,true))return false
    return this.#equip(i,'shield')
  }
  #equip(i,slot,autocast=false){
    const id=this.bag[i],returned=[]
    const nextGear={...this.equipped,[slot]:id}
    if(slot==='weapon'&&!compatibleHands(nextGear))delete nextGear.shield
    if(!legalSockets(nextGear)){this.log('Too many identical gems equipped.');return false}
    if(this.equipped[slot])returned.push(this.equipped[slot])
    if((slot==='weapon'||slot==='shield')&&!compatibleHands({...this.equipped,[slot]:id})){
      if(slot!=='weapon'){
        this.log(ITEMS[id].offhand?'Equip a one-handed melee weapon first.':'Your weapon requires both hands.')
        return false
      }
      returned.push(this.equipped.shield)
      if(this.usedSlots(this.bag)-1+returned.length>PACK_SIZE){this.log('Inventory full.');return false}
      delete this.equipped.shield
    }
    this.bag.splice(i,1,...returned)
    this.equipped[slot]=id
    if(slot==='weapon')this.hero.autocast=autocast
    this.stats()
    // Swap immediately. Coalesce synchronous browser-storage writes during a gear combo.
    if(!this.server)this.gearSave=.18
    return true
  }
  heal(a,value){
    // Committed hits may still resolve before the death queue drains. Only revival can restore zero HP.
    if(a.hp<=0)return
    value=modifierHealing(a,value)
    const amount=Math.min(a.maxHp-a.hp,value)
    if(amount>0){a.hp+=amount;if(this.run&&!a.species)healingThreat(this,this.hero,amount);this.emit('heal',a,{amount})}
  }
  mealHealing(value,a=this.hero){
    const bonus=(a.jewels?.foodBonus||0)+passiveBonus(a,'life')
    return Math.max(1,Math.round(value*(1+bonus/100)))
  }
  eat(index){
    if(this.inDuel()&&!this.duelRules().food){this.log('Food is disabled for this duel.');return false}
    const h=this.hero
    if(!this.food){this.log('Out of food.');return false}
    if(h.hp<=0||h.hp>=h.maxHp)return false
    const follow=this.standardMealTick===this.worldTick&&Number.isInteger(this.worldTick)
    if(index===undefined)index=this.bag.findIndex(id=>ITEMS[id]?.slot==='food'&&(!follow||quickBite(id)))
    const meal=ITEMS[this.bag[index]]
    if(meal?.slot!=='food')return false
    const quick=quickBite(this.bag[index])
    if(h.mealDelay>0&&!(quick&&follow))return false
    if(!follow&&this.potionTick===this.worldTick&&Number.isInteger(this.worldTick))return false
    this.bag.splice(index,1)
    if(quick)this.quickMealTick=this.worldTick
    this.standardMealTick=quick?null:this.worldTick
    h.mealDelay=quick&&!follow?1.2:1.8
    // Input precedes this boundary's attack countdown.
    h.cd=Math.max(.6,h.cd||0)+(quick?1.2:1.8)
    this.heal(h,this.mealHealing(meal.stats.Healing))
    this.save()
    return true
  }
  buy(id,qty=1){
    if(!this.shopItems.includes(id)||this.hero.hp<=0||!positive(qty)||qty>10000)return false
    if(!this.atShop){this.log('Move closer to a merchant.');return false}
    const price=ITEMS[id].price*qty
    if(this.gold<price){this.log('Not enough gold.');return false}
    if(!fits(this.bag,id,qty,PACK_SIZE-Number(this.gold>price))){this.log('Inventory full.');return false}
    this.gold-=price
    this.bag.push(...units(qty,id))
    this.log('Bought '+ITEMS[id].name+' ×'+qty+'.')
    this.save()
    return true
  }
  tryObstacle(id){
    const m=/^lap:(yard|balcony):(0|[1-9][0-9]?)(?::approach)?$/.exec(id)
    if(!m)return false
    const c=activeCourse(this,m[1]),i=Number(m[2]),a=c.points[i],h=this.hero
    if(this.shortcut||!a||!onCourseFloor(this,c,i)||this.agilityLevel<c.level||this.inDuel()||
       h.hp<=0||h.dead||h.root>0||this.shortcutBusy?.()||dist(h,a)>48)return false
    if(i!==(this.circuit?.key===c.id?this.circuit.index:0))return false
    if(i>0||dist(h,a)<=1.45)return this.useShortcut(id)
    if(this.goal?.obstacle!==id){
      this.targetId=h.route=null
      this.goal={...a,obstacle:id}
    }
    return true
  }
  canPet(){
    const h=this.hero
    return this.area==='arena'&&h.hp>0&&!h.dead&&!h.galleryY&&!h.upper&&h.towerY==null&&!h.root&&
      !this.flightOfStairs&&!this.shortcut&&!this.inDuel()&&!this.shortcutBusy?.()&&!(this.petCooldown>0)
  }
  petDragon(){
    if(!this.canPet()||dist(this.hero,petSpot)>30)return false
    if(this.gold<petPrice){this.log('You need 5 gold to pet Cinder.');return false}
    if(!this.goal?.pet){
      this.targetId=this.hero.route=null
      this.goal={...petSpot,pet:true}
    }
    return true
  }
  useShortcut(id){
    const h=this.hero
    const station=typeof id==='string'&&id.startsWith('lap:')
    const reject=reason=>{this.log(reason);return false}
    if(this.shortcut||h.hp<=0||h.dead>0||h.root>0||h.upper||h.towerY!=null||this.inDuel()||!station&&this.area!=='wild')
      return reject('Cannot use a shortcut now.')
    if(this.shortcutBusy?.())return reject('Finish the trade or duel first.')
    const step=station&&courseStep(this,id,elevation)
    if(station&&!step)return reject('Use the marked obstacle in order. Check your Agility level.')
    const {ok,reason,route}=step?{ok:true,route:step}:pilotShortcut(id,permanentAgility(this.agilityLevel))
    if(!ok)return reject(reason)
    const points=route.travel_XZY.slice()
    const near=([x,z])=>Math.hypot(h.x-x,h.z-z)<=route.landing_diameter_u/2
    if(!route.approach&&!near(points[0])){
      if(route.direction!=='Both'||!near(points.at(-1)))return reject('Stand on a shortcut landing.')
      points.reverse()
    }
    const [x,z]=points[0],landing=route.deck!=null?{x:points.at(-1)[0],z:points.at(-1)[1]}:shortcutLanding(...points.at(-1))
    if(!landing)return reject('No open landing.')
    const {x:u,z:v}=landing
    if(!station&&points.some(([px,pz])=>!iceAccess(this,px,pz)))return false
    if(route.deck==null&&(requiredLevel(u,v)>this.agilityLevel||!clearLine(h.x,h.z,x,z)||!walkable(u,v)||this.shortcutBlocked(u,v,route.landing_diameter_u/2,route.field?.b)))
      return reject('The shortcut landing is blocked.')
    resetAgilityAttempt(this)
    settleTile(h)
    if(station&&!this.circuit)this.courseTicks=0
    const ticks=linkTicks(route.action_s)
    this.shortcut={id,start:{x:h.x,z:h.z},end:{x:u,z:v},points,route:{...route,action_s:ticks*.6},ticks,elapsed:0,hp:h.hp}
    // The input arrived on this boundary. No travel time has elapsed yet.
    if(route.field&&this.round)this.shortcut.acceptedAt=this.round.tick
    if(route.approach){
      const distance=Math.hypot(h.x-x,h.z-z)
      const count=distance>10?Math.ceil(distance/2):Math.ceil(distance/5)*3
      this.shortcut.runIn={distance,count,y:h.shortcutY}
      this.shortcut.ticks=count
      this.shortcut.route.name=distance>10?'Run to the platform':'Jump to the platform'
      this.shortcut.route.action_s=count*.6
      this.shortcut.end={x,z}
      this.shortcut.route.arrival=route.deck
    }
    this.dx=this.dz=0
    this.goal=this.targetId=this.request=h.route=null
    h.moving=false
    this.log(this.shortcut.route.name+' · '+(this.shortcut.ticks*.6).toFixed(1)+' s')
    return true
  }
  shortcutBlocked(x,z,radius,landing){
    const platform=landing?.height?elevation(x,z)+landing.height:null
    return this.actors.some(a=>a.species&&a.hp>0&&!a.dormant&&Math.hypot(a.x-x,a.z-z)<radius&&
      (platform==null||Math.abs(platform-(a.shortcutY??a.galleryY??elevation(a.x,a.z)))<1.2))
  }
  finishShortcut(arrived){
    const trip=this.shortcut
    if(!trip)return
    this.shortcut=null
    delete this.hero.towerY
    Object.assign(this.hero,arrived?trip.end:trip.start,{moving:false,route:null,upper:false})
    delete this.hero.shortcutY
    delete this.hero.obstaclePhase
    delete this.hero.logPose
    delete this.hero.glider
    settleTile(this.hero)
    if(arrived&&trip.route.arrival!=null){
      if(trip.route.arrival)this.hero.galleryY=trip.route.arrival
      else delete this.hero.galleryY
    }
    if(!arrived&&(trip.route.deck!=null||trip.route.field))this.circuit=null
    if(trip.fell&&trip.route.deck==null&&trip.route.circuit){
      // Losing a lap must not become a free teleport across guarded ground.
      this.circuit=null
      this.log('Lap lost. Return to the start.')
    }
    if(trip.fell&&trip.route.deck!=null){
      const c=activeCourse(this,trip.route.circuit)
      this.circuit=null
      Object.assign(this.hero,c.points[0])
      if(c.deck)this.hero.galleryY=c.deck
      else delete this.hero.galleryY
      settleTile(this.hero)
      this.log('Lap lost. Back to the start.')
    }
    if(arrived&&trip.route.circuit){
      awardStation(this,trip.route,levelForAgility)
      if(this.circuit&&(trip.route.deck!=null||trip.route.field))this.hero.shortcutY=trip.points.at(-1)[2]
    }
    if(trip.walkedOff)this.log('You left the course. Lap reset.')
    else if(!arrived&&!trip.fell)this.log('Crossing interrupted. Returned to the starting landing.')
    this.save()
  }
  tickShortcut(dt){
    const trip=this.shortcut,h=this.hero
    const {route,points,end}=trip
    if(trip.acceptedAt!=null&&trip.acceptedAt===this.round?.tick)return
    if(trip.acceptedAt!=null)delete trip.acceptedAt
    trip.ticks??=linkTicks(route.action_s)
    trip.elapsedTicks=(trip.elapsedTicks??0)+1
    trip.elapsed=trip.elapsedTicks*.6
    // A movement bind interrupts an exposed crossing even in the special
    // gantry, rappel and glide branches. Merely being in combat never does.
    if(h.root>0&&(route.gantry||route.vaultRappel||route.glider))return this.finishShortcut(false)
    if(route.gantry){
      if(h.hp<=0||h.dead>0)return this.finishShortcut(false)
      if(trip.elapsedTicks>=trip.ticks)return this.finishShortcut(walkable(end.x,end.z))
      const t=trip.elapsedTicks/trip.ticks
      h.x=end.x;h.z=trip.start.z+(end.z-trip.start.z)*t
      h.yaw=end.z>trip.start.z?0:Math.PI
      h.shortcutY=gantryHeight(h.z)
      h.logPose='stride';h.obstaclePhase=t;h.moving=true
      return
    }
    if(route.vaultRappel){
      if(h.hp<=0||h.dead>0)return this.finishShortcut(false)
      if(trip.elapsedTicks>=trip.ticks)return this.finishShortcut(walkable(end.x,end.z)&&iceAccess(this,end.x,end.z,true)&&requiredLevel(end.x,end.z)<=permanentAgility(this.agilityLevel))
      const t=trip.elapsed/route.action_s,f=clamp((t-.12)/.76,0,1)
      h.x=trip.start.x+(end.x-trip.start.x)*f
      h.z=trip.start.z+(end.z-trip.start.z)*f
      h.yaw=Math.atan2(end.x-trip.start.x,end.z-trip.start.z)
      const y=elevation(trip.start.x,trip.start.z),v=elevation(end.x,end.z)
      h.shortcutY=t<.12?y+(15-y)*t/.12:t>.88?v+(15-v)*(1-t)/.12:15-3*Math.sin(Math.PI*f)
      h.moving=false
      return
    }
    if(route.glider){
      if(h.hp<=0||h.dead>0)return this.finishShortcut(false)
      if(trip.elapsedTicks>=trip.ticks)return this.finishShortcut(walkable(end.x,end.z)&&iceAccess(this,end.x,end.z,true)&&requiredLevel(end.x,end.z)<=permanentAgility(this.agilityLevel))
      return advanceGlide(h,trip)
    }
    if(trip.fell)return this.finishShortcut(false)
    if(route.deck!=null){
      const c=activeCourse(this,route.circuit)
      if(!arenaLanding(this,c,end.x,end.z,route.arrival,route.index)||this.agilityLevel<c.level||this.shortcutBusy?.())return this.finishShortcut(false)
      if(h.hp<=0||h.root||h.dead||this.inDuel())return this.finishShortcut(false)
      if(trip.runIn){
        const {distance,count,y}=trip.runIn,t=trip.elapsedTicks/count
        const [x,z,to]=points[0],start=trip.start
        const pose=approachSample(distance,route.deck,y,to,t)
        h.x=start.x+(x-start.x)*t;h.z=start.z+(z-start.z)*t
        if(!arenaLanding(this,c,h.x,h.z,route.deck,route.index))return this.finishShortcut(false)
        h.shortcutY=pose.height
        h.yaw=Math.atan2(x-start.x,z-start.z)
        h.moving=true;h.logPose=pose.pose;h.obstaclePhase=pose.phase
        if(trip.elapsedTicks===count){
          this.shortcut=null
          this.circuit.atEntry=true
          Object.assign(h,{x,z,shortcutY:to,moving:false,running:false})
          delete h.logPose
          delete h.obstaclePhase
          settleTile(h)
          this.save()
        }
        return
      }
      if(trip.elapsedTicks>=trip.ticks)return this.finishShortcut(true)
    }
    if(h.hp<trip.hp)this.shortcutLock=10
    if(h.hp<=0||h.root>0||h.dead>0||this.inDuel())return this.finishShortcut(false)
    trip.hp=h.hp
    if(trip.elapsedTicks>=trip.ticks)
      return this.finishShortcut(walkable(end.x,end.z)&&iceAccess(this,end.x,end.z,true)&&requiredLevel(end.x,end.z)<=permanentAgility(this.agilityLevel)&&!this.shortcutBlocked(end.x,end.z,route.landing_diameter_u/2,route.field?.b))
    // Mount from the entry tile before following the surveyed line.
    const mount=route.animation_overhead_s
    const progress=route.field?trip.elapsedTicks/trip.ticks:clamp((trip.elapsed-mount)/(route.action_s-mount),0,1)
    let t=progress*(points.length-1)
    if(route.stations){
      const s=route.stations,d=progress*s.at(-1)
      let j=0
      while(j<s.length-2&&s[j+1]<d)j++
      t=j+(d-s[j])/(s[j+1]-s[j])
    }
    const i=Math.min(points.length-2,Math.floor(t)),[x,z,y]=points[i],[u,v,w]=points[i+1]
    const approach=Math.min(1,trip.elapsed/mount)
    h.x=trip.start.x+(x-trip.start.x)*approach+(u-x)*(t-i)
    h.z=trip.start.z+(z-trip.start.z)*approach+(v-z)*(t-i)
    h.shortcutY=y+(w-y)*(t-i)
    h.yaw=Math.atan2(u-x,v-z)
    h.moving=true
    if(route.circuit){
      if(route.field){
        const s=fieldMotion(route.field,progress,route.safe,elevation)
        Object.assign(h,{x:s.x,z:s.z,shortcutY:s.y,logPose:s.pose,obstaclePhase:s.phase,yaw:s.yaw})
      }else{
        h.obstaclePhase=progress
        h.logPose=({ropeUp:'ascend',ropeDown:'descend',beam:'balance',swing:'hang',steps:'climb',slide:'slide',deck:'balance'})[route.type]||'vault'
        if(route.type==='drop'){
          h.obstaclePhase=dropPhase(progress)
          h.logPose=progress<.5?'stride':'vault'
        }
        if(route.deck!=null){
          if(route.type==='deck'){
            h.logPose='hop'
            h.obstaclePhase=progress*5
          }else if(route.type==='steps'){
            h.logPose=progress<.12||progress>.82?'stride':'climb'
          }else if(['vault','hurdle','jump'].includes(route.type)){
            h.obstaclePhase=clamp((progress-.18)/.64,0,1)
            h.logPose=progress<.18||progress>.82?'stride':'vault'
          }else if(route.type==='swing'){
            h.logPose=progress<.15||progress>.85?'vault':'hang'
          }
        }
        if(route.type==='ropeUp'||route.type==='ropeDown'){
          const vertical=route.type==='ropeUp'?progress<.75:progress>.25&&(!route.arrival||progress<.75)
          h.yaw=route.type==='ropeDown'&&progress<.25?Math.PI:0
          if(vertical){h.z-=.31;h.moving=false}
          else h.logPose='vault'
        }
      }
      if(route.risk&&progress>=(route.field?.runTicks?(.5+route.field.runTicks/(2*trip.ticks)):.5)&&!trip.balanceChecked){
        trip.balanceChecked=true
        if(Math.random()*100<route.risk){
          trip.fell=true
          h.logPose='fall'
          h.x+=Math.cos(h.yaw)*1.05
          h.z-=Math.sin(h.yaw)*1.05
          h.shortcutY=(route.deck??elevation(h.x,h.z))+.04
          const damage=Math.min(Math.max(0,h.hp-1),route.field?Math.min(4,1+Math.floor(Math.max(route.field.a.height,route.field.b.height)/4)):route.deck?2:1)
          h.hp-=damage
          this.log('Lost your footing!'+(damage?' −'+damage+' HP':''))
        }
      }
      return
    }
    h.obstaclePhase=progress
    if(route.kind==='zipline')h.logPose='hang'
    else if(route.kind==='tightrope'||route.id==='CS32'||route.id==='CS44')h.logPose='balance'
    else if(route.id.startsWith('UP-'))h.logPose='ascend'
    else if(route.barrier_XZ)h.logPose='vault'
    if(route.purpose==='Pond crossing'){
      h.logPose='balance'
      // Resolve once, on the first tick past halfway. Only the simulation rolls.
      if(progress>=.5&&!trip.balanceChecked){
        trip.balanceChecked=true
        if(Math.random()*100>=logSuccess(this.agilityLevel,route.level)){
          trip.fell=true
          h.logPose='fall'
          h.moving=false
          const length=Math.hypot(u-x,v-z)
          h.x-=(v-z)/length*1.15
          h.z+=(u-x)/length*1.15
          h.shortcutY=route.water_Y-.65
          const damage=h.immortal||protectedWinner(h)?0:Math.max(0,Math.min(h.hp-1,Math.ceil(h.maxHp*.1)))
          h.hp-=damage
          if(damage){h.hurt=1;this.emit('damage',h,{amount:damage,style:'fall'})}
          this.log('You slipped off the log and lost '+damage+' HP. Returning to the starting bank.')
          // Character saves already use the starting bank. Persist damage immediately.
          this.save()
        }
      }
    }
  }
  towerStairs(index){
    const h=this.hero
    if(this.shortcut||!(h.hp>0)||h.dead>0||h.root>0||this.inDuel()||this.area!=='wild')return false
    const goal=stairRequest(h,index)
    if(!goal||h.towerY==null&&!walkable(h.x,h.z))return false
    this.dx=this.dz=0
    this.targetId=this.request=h.route=null
    this.goal=goal
    return true
  }
  // A denied gate or a stationary objective ends this action. The world
  // still advances, including Solo encounter timers and enemy turns.
  stepToGate(p,dt){
    const h=this.hero
    if(dist(h,p)>1.55||!clear(h,p))return this.step(h,p,0,dt)
    this.goal=h.route=this.request=null
    if(!this.vaultReview&&!h.immortal&&(h.root>0||this.combatTimer>0&&!combatGate(p)))return this.log('Cannot travel while fighting or rooted.')
    if(p.requiredAgility>this.agilityLevel)return this.log('Requires Agility '+p.requiredAgility+'.')
    if(p.mineNote)return inspectMine(this,p)
    if(p.mineCrossing)return crossMine(this,p)
    const dest=nearestGrid(h,p.toX,p.toZ,false)
    if(!validGateLanding(p,dest))return this.log('No clear landing at this gate.')
    const entering=p.kind==='entry',leaving=p.kind==='exit'
    if(instanceAt(dest.x)==='wild'){
      if(!(leaving&&this.soloSurface&&this.run?.d.gates[1]===p)&&!iceAccess(this,dest.x,dest.z,leaving?'return':false))return
      if(requiredLevel(dest.x,dest.z)>this.agilityLevel)return this.log('Agility level too low for this landing.')
    }
    if(p.dungeon!=null&&(!this.dungeonGate||!this.dungeonGate(p)))return
    if(p.dungeon===7&&p.requiredAgility===60){
      this.shortcut={route:{vaultRappel:true,action_s:9},start:{x:h.x,z:h.z},end:dest,elapsed:0}
      return
    }
    resetAgilityAttempt(this)
    delete h.towerY
    Object.assign(h,dest,{upper:false,moving:false,returnGate:entering?p.id:leaving?undefined:h.returnGate})
    settleTile(h)
    this.syncCatchActors?.()
    this.log(instanceAt(dest.x)==='wild'?'Returned to the wilderness.':p.name+(p.name.includes('PvE')?'':' · PvE'))
    this.save()
  }
  stepToStairs(goal,dt){
    const h=this.hero
    const dest=h.root>0||this.inDuel()||this.area!=='wild'?false:stairArrival(h,goal)
    if(dest===null){
      this.step(h,goal,0,dt)
      if(!h.route?.steps.length&&dist(h,goal)>.1)this.goal=h.route=null
      return
    }
    this.goal=h.route=null
    if(!dest||!iceAccess(this,dest.x,dest.z)||dest.towerY==null&&!walkable(dest.x,dest.z)||
       dest.towerY!=null&&!towerLevelAt(dest.x,dest.z,dest.towerY)||
       requiredLevel(dest.x,dest.z)>permanentAgility(this.agilityLevel)||
       !summitAllowed(h,dest.x,dest.z,permanentAgility(this.agilityLevel)))return
    resetAgilityAttempt(this)
    delete h.towerY
    settleTile(h)
    Object.assign(h,dest,{upper:false,moving:false,running:false})
    this.save()
  }
  leaveObstacle(){
    const trip=this.shortcut,h=this.hero
    if(!trip?.route.circuit||trip.fell||h.hp<=0||h.root>0)return
    // A voluntary exit never awards the station. Ropes return to the entry floor.
    // On a level deck step down where the player is, without crossing a wall.
    const {route}=trip
    if(route.deck!=null&&route.deck===route.arrival){
      const c=activeCourse(this,route.circuit)
      const p=route.deck?{x:h.x,z:h.z}:nearestGrid(h,h.x,h.z,false)
      if(p&&dist(h,p)<1.5&&arenaLanding(this,c,p.x,p.z,route.deck,route.index))
        trip.start={x:p.x,z:p.z}
    }
    this.circuit=null
    trip.walkedOff=true
    this.finishShortcut(false)
  }
  walk(x,z,upper=false,towerY){
    if(!Number.isFinite(x+z)||instanceAt(x)!==instanceAt(this.hero.x))return
    if(this.shortcut)this.leaveObstacle()
    if(this.shortcut)return
    if(this.hero.galleryY){this.goal={x,z};this.targetId=null;return}
    const booth=exchangeStops.find(p=>p.x===x&&p.z===z)
    if(booth&&!this.inDuel())return this.visitTownSite(booth)
    if(!this.inDuel()&&courtAt({x,z})){this.log('Accept a duel from the brick concourse to enter the ring.');return}
    if(!this.inDuel()&&x===arenaStop.x&&z===arenaStop.z)return this.visitArena()
    const deck=upper===true&&pilotUpper(x,z,x,z,true)
    const height=towerPick(x,z,towerY)
    if(towerY!=null&&height==null)return
    const dest=height==null?nearestGrid(this.hero,x,z,deck):{x,z,towerY:height}
    if(!dest)return
    if(deck&&height==null)dest.upper=true
    if(instanceAt(dest.x)!==instanceAt(this.hero.x)||this.inDuel()&&!courtAt(dest))return
    if(!this.strafe)this.targetId=null
    this.goal=dest
    this.hero.route=null
  }
  glide(id){
    const flight=FLIGHTS.find(route=>route.id===id),h=this.hero
    if(this.shortcut||this.shortcutBusy?.()||!flight||h.hp<=0||this.inDuel()||this.area!=='wild')return false
    if(h.root>0){this.log('Cannot glide while rooted.');return false}
    if(!(dist(h,GLIDER)<=2.3)||!clear(h,GLIDER)){this.log('Move closer to the summit glider.');return false}
    if(!iceAccess(this,flight.x,flight.z)||!walkable(flight.x,flight.z)||requiredLevel(flight.x,flight.z)>this.agilityLevel)return false
    resetAgilityAttempt(this)
    this.goal=this.targetId=this.request=null
    this.dx=this.dz=0
    delete h.towerY
    Object.assign(h,{upper:false,moving:false,route:null})
    settleTile(h)
    this.shortcut=startGlide(h,flight,elevation)
    this.shortcut.ticks=linkTicks(this.shortcut.route.action_s)
    this.shortcut.route.action_s=this.shortcut.ticks*.6
    this.log('Gliding to '+flight.name+'.')
    this.save()
    return true
  }
  enterGate(id){
    const gate=GATES.find(g=>g.id===id&&instanceAt(g.x)===this.area)
    if(!gate||!this.hero.hp||this.inDuel())return false
    if(!this.vaultReview&&!this.hero.immortal&&(this.hero.root>0||this.combatTimer>0&&!combatGate(gate))){this.log('Cannot travel while fighting or rooted.');return false}
    this.targetId=this.hero.route=null
    this.goal=gate
    return true
  }
  move(dx,dz){if((dx||dz)&&this.shortcut)this.leaveObstacle();this.dx=dx;this.dz=dz;if(dx||dz){if(!this.strafe)this.targetId=null;this.goal=null}}
  target(id){
    if(id&&this.rivals.some(r=>r.id===id&&(concealedFrom(this.hero,r)||smokeBlocked(this.hero,r)))){this.targetId=null;return}
    if(id)this.disengage=0
    if(id===null)this.goal=null
    if(id&&this.sameParty(this.hero.id,id)&&!this.inDuel()){this.targetId=null;return}
    if(this.rivals.some(a=>a.id===id&&a.hp>0)){this.goal=null;this.targetId=id}
    else if(id===null)this.targetId=null
    else if(id==='innkeeper'&&this.area==='wild'&&this.hero.hp>0&&!this.inDuel()){
      this.targetId=this.hero.route=null
      this.goal=this.innkeeper
    }
    else if(id===this.merchant.id||instanceAt(this.hero.x)==='wild'&&this.townMerchants.some(a=>a.id===id))this.shop(id)
    else if(id===this.vault.id)this.bank()
  }
  inspectLoot(id){
    const p=this.visibleLoot.find(p=>p.id===id)
    if(!p||this.hero.hp<=0)return false
    this.lootMenuId=id
    this.emit('lootMenu',this.hero,{id})
    return true
  }
  take(id,index,n=1){
    const p=this.visibleLoot.find(p=>p.id===id)
    if(!p||this.hero.hp<=0||!Number.isInteger(index)||index< -1||!positive(n))return false
    const item=p.items[index]
    if(ITEMS[item]?.stackable||item==='food')n=count(p.items,item)
    if(index===-1){
      if(!p.gold)return false
      n=arguments.length===2?p.gold:Math.min(n,p.gold)
    }else{
      if(!item||(!ITEMS[item].stackable&&item!=='food'&&n!==1)||count(p.items,item)<n)return false
      if(!fits(this.bag,item,1,PACK_SIZE-Number(this.gold>0))){this.log('Inventory full.');return false}
    }
    this.targetId=null
    this.goal=p
    this.request={id,item,n}
    return true
  }
  takeAll(id){
    const p=this.visibleLoot.find(p=>p.id===id)
    if(!p||this.hero.hp<=0)return false
    this.targetId=null
    this.goal=p
    this.request={id,all:true}
    return true
  }
  drop(id,n,world=this){
    if(ITEMS[id]?.vaultKey)return false
    if(this.hero.hp<=0||this.inDuel()||this.social?.trade?.status==='open')return false
    if(typeof id!=='string'||!Number.isSafeInteger(n)||n<1)return false
    const coins=id==='gold'
    if(coins?n>this.gold:!Object.hasOwn(ITEMS,id)||n>this.bag.filter(item=>item===id).length)return false
    const {x,z,id:ownerId}=this.hero
    if(this.loot.filter(p=>p.ownerId===ownerId&&p.manual).length>=40){
      this.log('Too many dropped piles. Collect some first.')
      return false
    }
    if(coins)this.gold-=n
    else{
      let remaining=n
      this.hero.bag=this.bag.filter(item=>item!==id||remaining--<=0)
    }
    this.loot.push({id:'pile'+(++world.serial),x,z,upper:!!this.hero.upper,towerY:this.hero.towerY,ownerId,manual:true,items:coins?[]:Array(n).fill(id),
      gold:coins?n:0,ttl:60,expiresAt:Date.now()+60000})
    this.log('Dropped '+n+' '+(coins?'gold':ITEMS[id].name)+'.')
    this.save()
    return true
  }
  pickUp(p,request){
    if(p.fireKeyDrop)return this.loot.includes(p)&&this.claimKey?.(p)
    if(!this.loot.includes(p)||!visible(p,this.hero))return
    if(p.gold)this.collect(this.hero,p,null,p.gold)
    if(!p.items.length)return
    const stacks=new Set(this.bag.filter(id=>ITEMS[id].stackable))
    let free=Math.max(0,PACK_SIZE-this.usedSlots(this.bag)),blocked=false
    const kept=[],taken=[]
    for(const id of p.items){
      if(!request.all&&(id!==request.item||taken.length>=request.n)){kept.push(id);continue}
      if(!stacks.has(id)){
        if(!free){kept.push(id);blocked=true;continue}
        free--
        if(ITEMS[id].stackable)stacks.add(id)
      }
      taken.push(id)
    }
    if(taken.length){
      p.items=kept
      for(const item of taken)this.bag.push(item)
      if(!kept.length&&!p.gold)this.loot.splice(this.loot.indexOf(p),1)
      const label=request.all?taken.length+' item'+(taken.length===1?'':'s'):ITEMS[request.item].name+' ×'+taken.length
      this.emit('loot',this.hero,{text:'Collected '+label+'.'})
      this.save()
    }
    if(blocked)this.log('Pack full. The rest is still on the ground.')
    else if(!taken.length&&request.item)this.log('That item has already been taken.')
  }
  collect(a,p,item,n){
    if(!this.loot.includes(p)||!visible(p,a))return false
    if(!item){
      if(p.gold<n||!(a===this.hero?this.gold:a.gold)&&slots(a.bag)>=PACK_SIZE)return false
      if(a===this.hero)this.gold+=n
      else a.gold+=n
      p.gold-=n
    }else{
      if(count(p.items,item)<n||!fits(a.bag,item,n,PACK_SIZE-Number((a===this.hero?this.gold:a.gold)>0)))return false
      let left=n
      p.items=p.items.filter(v=>!(v===item&&left>0&&left--))
      for(let i=0;i<n;i++)a.bag.push(item)
    }
    if(!p.items.length&&!p.gold)this.loot.splice(this.loot.indexOf(p),1)
    if(a===this.hero){
      this.emit('loot',a,{items:item?units(n,item):[],text:'Collected '+(item?ITEMS[item].name+' ×'+n:n+' gold')+'.'})
      this.save()
    }else{
      a.claimed+=n
      if(a.training&&ITEMS[item]?.slot==='bones'){
        a.bag.splice(a.bag.indexOf(item),1)
        buryFighterBone(a,ITEMS[item].stats['Prayer XP'])
      }else if(a.home&&item)trading.equip(a,item)
    }
    return true
  }
  shop(id=this.merchant.id){
    if(this.area==='rift')return this.log('No merchants in the Rift Isles.')
    if(this.inDuel())return
    const shop=id===this.merchant.id?this.merchant:instanceAt(this.hero.x)==='wild'&&this.townMerchants.find(a=>a.id===id)
    if(!shop||this.hero.hp<=0)return
    this.targetId=this.hero.route=null
    this.goal=shop
  }
  bank(){if(this.area==='rift')return this.log('No bank in the Rift Isles.');if(this.hero.hp>0){this.targetId=null;this.goal=this.vault}}
  bindHome(){
    const id=nearWaypoint(this.hero)
    if(!id||!this.hero.hp||this.inDuel()||this.combatTimer>0){this.log('Visit an inn sign or the dueling grounds to set home.');return false}
    this.hero.boundHome=id
    this.log('Home set to '+WAYPOINTS[id].name+'.')
    this.save()
    return true
  }
  teleportTo(id){
    const {x,z,name}=WAYPOINTS[id]??{x:0,z:2.7,name:'Alderwatch'}
    if(!this.vaultReview&&!this.hero.immortal&&(!iceAccess(this,x,z)||requiredLevel(x,z)>this.agilityLevel))return false
    if(this.vaultReview||this.hero.immortal){
      this.hero.root=this.combatTimer=0
      this.hero.foe=null
    }
    resetAgilityAttempt(this)
    this.goal=this.targetId=this.request=null
    this.dx=this.dz=0
    this.flightOfStairs=null
    delete this.hero.galleryY
    delete this.hero.towerY
    Object.assign(this.hero,{x,z,upper:false,yaw:Math.PI,moving:false,route:null,slow:0,returnGate:undefined})
    settleTile(this.hero)
    placeActor(this,this.hero)
    this.log('Arrived at '+name+'.')
  }
  home(){
    if(this.shortcut||this.hero.hp<=0||this.inDuel())return
    if(!this.vaultReview&&!this.hero.immortal&&(this.combatTimer>0||this.hero.root>0))return this.log('Cannot recall while fighting or rooted.')
    this.teleportTo(this.hero.boundHome)
    this.save()
  }
  respawn(){
    if(this.hero.hp>0)return
    if(this.run)return releaseGrave(this)
    this.mana=MAX_MANA
    this.hero.reviveConsent=false
    delete this.hero.deathPenalty
    Object.assign(this.hero,{hp:this.hero.maxHp,poison:0,weaken:0,boosts:{},root:0,slow:0,fragile:0,dead:0,attack:0,hurt:0,cd:0,skull:0,aggro:{}})
    for(const id of this.bag.slice()) {
      const s=ITEMS[id].offhand&&this.equipped.weapon?'shield':ITEMS[id].slot
      if(!compatibleHands({...this.equipped,[s]:id}))continue
      if(gearSlots.includes(s)&&!this.equipped[s]&&this.meetsRequirement(id)){
        this.equipped[s]=id
        this.bag.splice(this.bag.indexOf(id),1)
      }
    }
    this.stats()
    this.hero.hp=this.hero.maxHp
    this.combatTimer=0;this.teleportTo();this.save()
  }
  step(a,p,speed,dt,manual=false,chase=null,maxTiles=null){
    if(a.root>0||!dt){settleTile(a);return}
    const hero=a===this.hero
    if(hero&&this.inDuel()&&(this.duelRules().fixed||this.duelRules().startsAt>Date.now()))return
    const tick=this.worldTick
    if(a.tileTick===tick&&tick!=null)return
    a.tileTick=tick
    a.tileOrigin={x:a.x,z:a.z}
    a.tileTrail=[]
    a.tileBlocked=false
    const boosted=hero&&this.ownerMobility===true&&!this.inDuel()
    const runner=hero?this:a
    const sprintGoal=!hero&&a.home&&!a.species&&(a.foe||a.retreat>0||a.pickup||a.shopTarget||dist(a,a.home)>7)
    if(boosted)runner.energy=100
    const drain=Math.max(0,(1+(a.jewels?.runDrain||0))*(8+((a.weight||0)+(a.jewels?.weight||0))*.18)*
      (a.blessing==='stride'?.7:prayerFactor(a.blessing,null,'Pursuit'))/6.5)
    const wantsRun=hero?this.running:sprintGoal&&dist(a,p)>2.4&&(a.rosterId?rivalSprint(a,drain):a.running||a.energy>=25)
    const run=maxTiles==null&&!!wantsRun&&runner.energy>=2*drain
    const factor=(a.slow>0?(a.slowFactor??.5):a.masterySlow>0?.8:1)*supportSpeed(a)*specialistSpeed(a)*
      (a.shieldTime>0&&a.shieldSource===a.equipped?.shield?(a.shieldMove??1):1)
    // Preserve fractional slows without ever banking a free step while idle.
    const allowance=(run?2:1)*Math.min(1,factor)+(a.stepFraction??0)
    a.stepFraction=Math.max(0,allowance-Math.floor(allowance+1e-8))
    const count=maxTiles!=null?Math.min(2,Math.floor(maxTiles)):boosted?2:Math.min(2,Math.floor(allowance+1e-8))
    if(chase==='direct'||chase==='firing'||a.species&&p.hp>0&&combatDistance(a,p)===0){
      const next=greedyStep(a,p)
      if(!next){holdPosition(a,p);return}
      manual=true
      p=next
    }
    const heading=manual?stepPoint(a,p,true):null
    const dx=heading&&heading.x-a.x,dz=heading&&heading.z-a.z
    for(let i=0;i<count;i++){
      if(a.root>0||a.hp<=0)break
      const aim=manual?{x:a.x+dx,z:a.z+dz}:p
      if(!this.takeTile(a,aim,manual,chase)){a.tileBlocked=true;break}
      a.tileTrail.push({x:a.x,z:a.z})
      a.running=run
      if(run){
        runner.energy=boosted||hero&&a.immortal?100:Math.max(0,runner.energy-drain)
        if(!runner.energy)runner.running=false
      }
      if(!a.species)triggerStep(this,a)
      if(hero&&i===0&&count>1&&this.loot?.length&&!this.inTown&&!this.inDuel()){
        for(let j=this.loot.length-1;j>=0;j--){
          const pile=this.loot[j]
          if(pile.gold&&visible(pile,a)&&dist(a,pile)<=1.1&&clear(a,pile))this.collect(a,pile,null,pile.gold)
        }
      }
      if(!manual&&!a.route?.steps.length)break
    }
  }
  takeTile(a,p,manual,chase){
    const hero=a===this.hero
    const pursuit=!hero&&a.species&&a.foe&&a.foe===p.id
    const now=this.worldTick??0
    let dest=p
    if(manual){a.route=null}
    else if(!p.hp&&Math.abs(a.x-p.x)<1e-7&&Math.abs(a.z-p.z)<1e-7&&!!a.upper===!!p.upper&&sameHeight(a,p))return
    else if(!a.route||pursuit&&a.route.foe!==a.foe||!sameHeight(a.route,p)||!!a.route.upper!==!!p.upper||
      dist(a.route,p)>(!hero&&a.route.replanAt>now&&a.route.steps.length&&dist(a,p)>3?1.6:.35)||(!a.route.steps.length&&(dist(a,p)>.001||!!a.upper!==!!p.upper))){
      if(a.route?.blockedUntil>now&&(!pursuit||a.route.foe===a.foe)&&dist(a.route,p)<.35&&!!a.route.upper===!!p.upper&&sameHeight(a.route,p))return
      const steps=actorPath(a,p,hero&&!this.practiceActor?null:this.botBudget,this)
      if(!steps)return
      if(!steps.length&&steps.reason==='waiting'){
        a.route=null
        return
      }
      if(hero&&!steps.length&&p===this.goal&&p.player){
        this.goal=a.route=null
        this.log('Follow stopped. No open route to '+p.name+'.')
        return
      }
      if(hero&&!steps.length&&p===this.goal&&!p.id&&!p.items){
        this.goal=a.route=null
        this.log('No open route to that tile.')
        return
      }
      const replanAt=now+1
      a.route={x:p.x,z:p.z,upper:!!p.upper,towerY:p.towerY,replanAt,foe:pursuit?a.foe:null,
        steps:hero&&this.prison?.sealed()?skirtDome(a,steps,clearLine):steps}
    }
    if(!manual){
      if(!a.route.steps.length&&now!=null)a.route.blockedUntil=now+(hero?1:2)
      dest=a.route.steps[0]
      if(!dest)return
    }
    const waypoint=dest
    const linked=a.towerY!=null||dest.towerY!=null||a.galleryY!=null
    if(!linked)dest=stepPoint(a,dest,manual)
    const dx=dest.x-a.x,dz=dest.z-a.z,d=Math.hypot(dx,dz)
    if((chase==='local'||chase==='silver')&&!withinDetour(a,p,a.route.steps,chase==='local'?1.6:11)){
      holdPosition(a,p)
      return
    }
    if(d<1e-7){if(!manual)a.route.steps.shift();return}
    // Explicit stair links retain height interpolation between checked samples.
    const look=linked?Math.min(1,d):d
    const tx=a.x+dx/d*look,tz=a.z+dz/d*look
    const floor=towerTransit(a,tx,tz)
    const stairs=actorTower(a)??(floor?actorTower({x:tx,z:tz,towerY:floor.y}):undefined)
    const tiled=!linked&&!floor
    const budget=1
    const travel=stairs&&floor!==false?Math.hypot(look,(floor?.y??stairs.padY)-(a.towerY??stairs.padY)):look
    let length=tiled?d:travel<=budget?look:look/travel
    // One tick can straddle the slope break. Recheck its shortened segment.
    if(stairs&&length<look&&floor!==false){
      const fits=t=>{
        const end=towerTransit(a,a.x+dx/d*t,a.z+dz/d*t)
        return end!==false&&Math.hypot(t,(end?.y??stairs.padY)-(a.towerY??stairs.padY))<=budget+1e-8
      }
      if(!fits(length)){
        let lo=0,hi=length
        for(let i=0;i<12;i++){
          const mid=(lo+hi)/2
          if(fits(mid))lo=mid
          else hi=mid
        }
        length=lo
      }
    }
    const ux=dx/d*length,uz=dz/d*length
    let x=length===d?dest.x:a.x+ux,z=length===d?dest.z:a.z+uz
    // Recheck every tile against live access, leash and terrain constraints.
    const check=(u,v)=>{
      if(!hero&&a.foe&&a.districtRole==='reinforcement'){
        const home=a.home,level=requiredLevel(home.x,home.z)
        // Two clear sightlines can form a triangle around a closed obstacle.
        // Keep a walkable way back from every intermediate chase position.
        if(Math.hypot(u-home.x,v-home.z)>districtPursuitLimit(a)||
          requiredLevel(u,v)>level||!summitAllowed(a,u,v,level)||
          !clearLine(u,v,home.x,home.z)){
          returnGuard(a)
          return false
        }
      }
      if(!hero&&a.species&&a.home&&((a.home.z<=-896)!==(v<=-896)||(a.home.z< -1320)!==(v< -1320)))return false
      if(hero&&!iceAccess(this,u,v,true)){
        if(!manual)this.goal=a.route=null
        return false
      }
      if(!hero&&a.foe&&!summitAllowed(a,u,v,Math.max(requiredLevel(a.home?.x??0,a.home?.z??0),permanentAgility(a.agilityLevel))))return false
      if(hero&&!summitAllowed(a,u,v,permanentAgility(this.agilityLevel))){
        if(!this.gateNotice||Date.now()-this.gateNotice>2500){
          this.log(summitName(u,v)+' summit requires Agility '+requiredLevel(u,v)+'. You can turn back here.')
          this.gateNotice=Date.now()
        }
        if(!manual)this.goal=a.route=null
        return false
      }
      if(tiled&&!gridSweep(a,a.x,a.z,u,v,!!a.upper))return false
      if(chase==='direct'&&isMineX(a.x)){
        const radius=monsterWidth(a)/2
        // A step shorter than the clear radius lies entirely inside that disk.
        if(!mineClearance(u,v,radius))return false
        return length<=radius||mineLine(a.x,a.z,u,v)?null:false
      }
      if(chase==='direct'&&a.towerY==null&&sameOpenFloor(a,u,v))return null
      if(chase&&a.towerY==null&&!fitsApproach(a,u,v,chase==='direct'))return false
      const result=towerTransit(a,u,v)
      if(result===false)return false
      if(!result&&a.towerY==null&&(manual||pilotClip(a.x,a.z,u,v))&&!clearLine(a.x,a.z,u,v,!!a.upper,a.gridOverlay?.removed)){
        a.route=null
        return false
      }
      return result
    }
    let next=check(x,z)
    if(next===false){
      if(chase){settleTile(a);holdPosition(a,p);return}
      if(!manual)a.route=null
      settleTile(a)
      return
    }
    if(!hero&&a.foe&&(a.homeId||a.pilotCamp==='C30')&&Math.hypot(x-a.home.x,z-a.home.z)>districtPursuitLimit(a)){
      a.foe=null
      a.retreat=.6
      return
    }
    if(a.species&&p.hp>0&&combatDistance(a,p)>0&&combatDistance({x,z,gridFootprint:gridSize(a)},p)===0)return
    if(!hero&&!a.merchant&&safe({x,z})&&!(a.returning&&(safe(a)||a.rosterId&&a.task==="bank"&&z>=0&&!a.foe)))return
    if(x===a.x&&z===a.z)return
    if(hero&&this.inDuel()&&this.duelBlocked?.(a,{x,z}))return
    if(tiled&&!claimTile(this,a,dest,pilotUpper(x,z,a.x,a.z,!!a.upper))){
      if(!manual)divert(this,a)
      return
    }
    a.yaw=Math.atan2(x-a.x,z-a.z);a.moving=true
    settleTile(a)
    if(!manual&&x===waypoint.x&&z===waypoint.z)a.route?.steps.shift()
    if(next)a.towerY=next.y
    else if(a.towerY!=null)delete a.towerY
    a.upper=!next&&pilotUpper(x,z,a.x,a.z,!!a.upper)
    a.x=x;a.z=z
    return true
  }
  toggleStrafe(){this.strafe=!this.strafe}
  breakAway(){
    this.targetId=null
    this.strafe=false
    cancelSpecial(this.hero)
    this.disengage=3
    if(this.energy>0)this.running=true
  }
  fight(a,b,dt,movingShot=false,mastery=false,launch=false){
    if(a.attackTick!=null&&a.attackTick===this.worldTick||!a.hp||!b.hp)return
    if(concealedFrom(a,b)||smokeBlocked(a,b))return
    if(this.prison&&!this.prison.allowed(a,b)){
      if(a===this.hero){
        this.targetId=null
        this.log(!this.iceMember?'The forcefield requires membership.':b.boss==='dragon'?'Break the four active chains first.':'Enter the pentagon and attack an unprotected mage.')
      }
      return
    }
    if(a.merchant||b.merchant||a.dormant||b.dormant||!eliteEligible(a,b))return
    const h=this.hero,hero=a===h
    if(hero&&this.inDuel()&&this.duelRules().startsAt>Date.now())return
    const duel=this.isDuel(a,b)
    if(hero&&this.inDuel()&&!duel){this.targetId=null;return}
    if(duel&&this.duelBlocked?.(a,b))return
    if(duel&&!(this.duelRules().styles?.includes(a.style)??(this.duelRules().style==='any'||this.duelRules().style===a.style))){
      this.targetId=null;this.log('Switch to '+this.duelRules().style+' to attack.');return
    }
    if(!duel&&this.sameParty(a.id,b.id)){
      if(hero)this.targetId=null
      a.foe=null
      return
    }
    if(!a.hp||!b.hp||!duel&&(safe(b)||instanceAt(a.x)!==instanceAt(b.x)||(!hero&&safe(a)))){
      if(hero)this.targetId=null
      a.foe=null
      return
    }
    if(!duel&&!lawful(a,b)){
      if(hero){
        if(!movingShot&&safe(a)&&(b.species||Math.abs(a.level-b.level)<=depth(b))){
          this.step(a,b,0,dt);return
        }
        this.log('Combat levels too far apart for this wilderness depth.')
        this.targetId=null
      }else a.foe=null
      return
    }
    if(!duel&&!combatOpen(a,b)){
      if(hero){this.targetId=null;this.log(protectedWinner(b)?'That player has just won a fight.':'Single combat. One of you is already fighting.')}
      a.foe=null
      return
    }
    const weapon=a.armed?ITEMS[a.equipped.weapon]:null
    if(!compatibleHands(a.equipped)&&!(savedSecondHand(a.equipped)&&a.inactive?.includes('shield'))||hero&&weapon&&!this.meetsRequirement(a.equipped.weapon))return
    if(a.specialQueued&&(duel&&this.duelRules()?.specials===false||!weapon?.special||a.specialWeapon!==a.equipped.weapon||a.specialEnergy<weapon.special.cost))cancelSpecial(a)
    const spell=!mastery&&a.style==='magic'?SPELLS[hero?this.spell:a.spell]:null
    const queued=!mastery&&weapon?.special&&(hero?a.specialQueued&&a.specialWeapon===a.equipped.weapon&&a.specialEnergy>=weapon.special.cost:!a.species&&!(a.specialCd>0))?weapon.special:null
    const ammo=a.style==='ranged'?projectileFor(a,weapon?.ammo||'arrow'):null
    const boltGlyph=!duel&&spell===SPELLS.spark&&hasGlyph(a,9)
    const runes=spell&&spellCost(spell,a,ITEMS)
    const cost=a.wardIndex!=null||a.species&&!hero&&!a.player&&!a.rosterId?{}:
      boltGlyph&&a.boltCount===3?{...runes,rune:(runes.rune||0)+1}:runes||(a.style==='ranged'?{[ammo]:queued?.ammo??1}:{})
    if(hero&&!mastery&&a.style==='magic'&&(!spell||spell.instant||!spellAccess(this,spell))){
      this.targetId=null
      if(spell)this.log(membersOnly(this,spell)?'Members only.':spell.name+' requires Magic '+spell.level+'.')
      return
    }
    for(const [item,n] of Object.entries(cost))if((a.quiver?.id===item?a.quiver.n:0)+count(a.bag,item)+(hero?this.testRunes?.[item]||0:0)<n){
      if(hero){
        this.log('Need '+n+' × '+ITEMS[item].name+'.')
        this.targetId=null
      }else{
        // Keep casting when only the advanced rune has run out.
        if(spell&&a.bag.includes('rune'))a.spell='spark'
        else {delete a.equipped.weapon;gear(a)}
      }
      return
    }
    const weaponForRange=ITEMS[a.equipped?.weapon]
    const gearEffects=collectionBonuses(a,duel&&this.duelRules()?.unarmored)
    const reach=standardReach(a,weaponForRange)
    const masteryReach={A06:4,S06:5,S03:4,S07:9,S10:16,S13:5,SM03:5,TSDM:5,R13:50}[mastery]
    const distance=combatDistance(a,b),limit=masteryReach??reach
    const edge=launch||mastery?{}:undefined
    if(!distance||(!masteryReach&&a.style==='melee'?!meleeContact(a,b):
      distance>limit||!shotClear(a,b,limit,edge))){
      if(a.wardIndex!=null||movingShot||a.root>0)return
      const mode=pursuitMode(a)
      const chase=mode==='full'?null:mode
      this.step(a,b,hero?0:2.45+Math.min(1,a.rank*.12),dt,mode==='direct',chase)
      if(!mastery&&(distance>0||!a.species))this.commitAttack(a,b,()=>this.fight(a,b,dt,true,false,true))
      return
    }
    if(!launch&&!mastery)return this.commitAttack(a,b,()=>this.fight(a,b,dt,true,false,true))
    a.yaw=Math.atan2(b.x-a.x,b.z-a.z)
    this.monsterContact(a)
    // Only a recent, legal swing on this target permits an early maul
    // follow-up. Food, stuns and invalid targets never open that window.
    const recent=recentSwings.get(a)
    const followUp=hero&&queued?.instant&&a.cd>1e-8&&recent?.target===b&&
      this.worldTick>recent.tick&&this.worldTick-recent.tick<=5&&!(a.mealDelay>0)&&!(a.stun>0)
    if(a.replyTick>this.worldTick||eliteAttack(a,b,dt,this)||a.cd>1e-8&&!followUp)return
    if(spell?.castTicks){
      const cast=runeCasts.get(a)
      const same=cast&&cast.spell===spell&&cast.target===b&&cast.weapon===a.equipped.weapon&&cast.shield===a.equipped.shield&&
        !a.moving&&cast.x===a.x&&cast.z===a.z&&cast.last>=this.worldTick-1
      if(!same){
        if(a.moving)return
        runeCasts.set(a,{spell,target:b,weapon:a.equipped.weapon,shield:a.equipped.shield,x:a.x,z:a.z,last:this.worldTick,due:this.worldTick+spell.castTicks})
        this.emit('cast',a,{targetId:b.id,spell:spell.name,duration:spell.castTicks*.6})
        return
      }
      cast.last=this.worldTick
      if(this.worldTick<cast.due)return
    }
    runeCasts.delete(a)
    if(!duel&&!combatOpen(a,b,true))return
    a.attackTick=this.worldTick
    startAttack(a)
    this.monsterEngagement(a,b)
    breakConcealment(a)
    if(b.wardIndex!=null)this.prison?.start(a,b)
    if(boltGlyph)a.boltCount=((a.boltCount||0)+1)%4
    if(!duel)for(const [id,n] of Object.entries(cost))for(let i=0;i<n;i++){
      if(ammo===id&&!a.inactive?.includes('cape')){
        const recovery=ITEMS[a.equipped?.cape]?.recoverAmmo
        if(recovery&&Math.random()*100<recovery)continue
      }
      if(a.quiver?.id===id){
        if(--a.quiver.n===0)a.quiver=null
      }else this.spendSupply(a,id)
    }
    if(!duel&&!a.species&&!b.species&&!b.skull&&!b.aggro[a.id]&&!a.aggro[b.id]){
      a.skull=120
      if(hero)this.log('Skulled for 120s. Death drops all items.')
    }
    if(!duel)a.aggro[b.id]=15
    // Misses still count as sustained fire. Never renew on a failed launch.
    if(hero&&a.style==='ranged'&&b.species&&b.style==='melee'&&!b.boss&&!b.eliteTier&&!b.dragonType)
      b.rangedPressure={id:a.id,tick:this.worldTick}
    if(!duel&&!(this.disengage>0)&&b.autoRetaliate&&b===h&&!this.targetId&&!this.goal&&!this.dx&&!this.dz&&this.canFight(a))this.target(a.id)
    if(b!==h&&!(b.districtRole==='reinforcement'&&b.returning)){if(!b.foe||b.player)b.foe=a.id;b.pickup=null}
    if(!duel&&(hero||b===h)){this.combatTimer=8;this.shortcutLock=10}
    const {rawSpeed,accuracy,maxHit,lowHit,extraChance,set}=combatStats(this,ITEMS,SPELLS,b,a,mastery,queued,ammo,false)
    const maulCharges=queued?.instant&&hero?(a.doubleStrike&&a.specialEnergy>=queued.cost*2?2:1):0
    if(hero&&!mastery&&!followUp)recentSwings.set(a,{target:b,tick:this.worldTick})
    let special=queued
    if(special?.kind==='dagger'&&period(rawSpeed)===1&&special.damage===1&&!special.aim&&!special.leech){
      cancelSpecial(a)
      special=null
      if(hero)this.log('Already attacking every tick. Special energy kept.')
    }
    if(special){
      const repeat=hero&&a.doubleStrike&&!maulCharges
      cancelSpecial(a)
      if(hero){
        a.specialEnergy-=special.cost*(maulCharges||1)
        if(repeat&&a.specialEnergy>=special.cost){
          a.specialQueued=true;a.specialWeapon=a.equipped.weapon
        }
      }
      else a.specialCd=ticks(special.cooldown)*.6
      if(hero)this.log(special.name+'!')
    }
    a.attack=1
    if(!followUp)a.cd=(a.wardIndex!=null?period(3.6+a.wardIndex*.12):recoveryTicks(rawSpeed,special?.recovery))*STEP
    if(!followUp)a.recovery=a.cd
    const effect=special?{name:special.name,kind:special.kind,color:special.color}:undefined
    const weaponId=weapon?a.equipped.weapon:undefined
    const travel=a.style==='melee'?0:Math.max(1,ticks(contactTime(a.style,weaponId,distance,a.stance)/gearEffects.projectileSpeed))
    const flight=travel*.6
    const castId=++nextCast
    this.emit('attack',a,{targetId:b.id,style:a.style,stance:a.stance,spell:spell?.name,weapon:weaponId,
      special:effect,flight,castId,targetX:b.x,targetZ:b.z,targetUpper:!!b.upper,targetTowerY:b.towerY})
    const landing=Math.min(1,accuracy+supportAccuracy(a)+specialistAim(a,b)/100+(special?.aim||0))
    const rollDamage=()=>{
      const cap=extraChance&&Math.random()<extraChance?maxHit:lowHit
      return rollHit(Math.max(1,Math.floor(cap*(special?.damage??1)*(boltGlyph?1.15:1)+1e-9)))
    }
    const hit=Math.random()<landing
    const rolled=hit?rollDamage():0
    const critical=hit&&rolled>0&&Math.random()<(a.jewels?.crit||0)
    const origin={x:edge?.x??a.x,z:edge?.z??a.z,upper:!!a.upper,towerY:a.towerY,galleryY:a.galleryY,shortcutY:a.shortcutY,
      gridFootprint:edge?.reason==='clear'?1:gridSize(a),gridOverlay:a.gridOverlay}
    const extra=maulCharges?maulCharges-(followUp?1:0):(special?.hits??1)-1
    const burst=extra>0||special?.shots===2?{targetId:b.id,raw:0,simultaneous:extra>0}:null
    const strike={a,b,duel,spell,special,set,critical,burst,weaponId,prayerApplied:true,origin,sourceId:a.id,targetId:b.id,layer:combatLayer(a),
      launchTick:this.worldTick,dueTick:mastery?undefined:this.worldTick+travel,remaining:flight,
      gearEffects,launchMods:getLaunchMods(a),launchJewels:a.jewels,launchBlessing:a.blessing??null,launchPair:endgamePair(a),
      ammo:a.style==='ranged'?ammo:undefined,rolled:a.wardIndex!=null?Math.min(rolled,a.form==='binder'?12:15):eliteDamage(a,rolled),castId,style:a.style,stance:a.stance}
    if(hero&&spell)recordSpellCast(a)
    // One paid cast trains Magic, including a splash. Only actual contact trains damage.
    if(!duel&&spell?.castXP&&Object.keys(cost).length){
      if(hero){
        const gain=this.gainSkill('magic',12*spell.castXP)
        if(gain)this.emit('skillXP',a,{gains:{magic:gain},source:spell.name})
      }else if(a.training)trainFighterCast(a,spell.castXP)
    }
    if(this.combatTrace)this.traceContact(strike,"release",0)
    if(mastery||travel)this.pendingStrikes.push(strike)
    else{
      this.queueHit(strike)
      for(let i=0;i<extra&&b.hp>0;i++){
        const impact=Math.random()<landing?rollDamage():0
        this.queueHit({...strike,secondary:true,rolled:impact,critical:false,part:i+2})
      }
    }
    if(special?.line)queueSiege(this,strike,flight,reach,
      t=>lawful(a,t)&&combatOpen(a,t)&&!covered(a,t)&&!this.sameParty(a.id,t.id),
      t=>{
        // The energy has already been spent. Retain the released technique for every pierced target.
        const stats=combatStats(this,ITEMS,SPELLS,t,a,mastery,special,ammo,false)
        return {maxHit:stats.maxHit,accuracy:stats.accuracy+supportAccuracy(a)+specialistAim(a,t)/100}
      })
    if(special?.shots===2){
      const second=Math.random()<landing?rollDamage():0
      this.pendingStrikes.push({...strike,secondary:true,rolled:second,critical:false,
        remaining:flight+.6,dueTick:strike.dueTick+1})
    }
  }
  // Private diagnostics only. No disk writes and no character data in the trace.
  traceContact(shot,reason,amount){
    if(!Array.isArray(this.combatTrace))return
    this.combatTrace.push({time:Date.now(),tick:this.worldTick,dueTick:shot.dueTick,edge:shot.edge,castId:shot.castId,weapon:shot.weaponId,style:shot.style,reason,amount})
    if(this.combatTrace.length>128)this.combatTrace.shift()
  }
  tickStrikes(dt){
    tickSpecialists(this,dt)
    tickHealing(this,dt)
    if(!this.pendingStrikes.length)return
    for(let i=0;i<this.pendingStrikes.length;){
      const shot=this.pendingStrikes[i],{a,b,duel}=shot
      // A projectile follows a moving opponent. It cannot cross a logout,
      // a safe boundary, a party change, death or the end of a duel.
      const valid=(shot.sourceId==null||shot.sourceId===a.id)&&(shot.targetId==null||shot.targetId===b.id)&&
        (!shot.layer||shot.layer===combatLayer(a)&&shot.layer===combatLayer(b))&&
        offenseValid(shot)&&(!this.prison||this.prison.allowed(a,b))&&(a.hp>0||duel&&this.duelReplyDue?.(a,b))&&b.hp>0&&this.actors.includes(a)&&this.actors.includes(b)&&
        (duel?this.isDuel(a,b):!this.isDuel(a,b)&&lawful(a,b)&&combatOpen(a,b)&&!this.sameParty(a.id,b.id))
      shot.dueTick??=(shot.launchTick??this.worldTick-1)+ticks(shot.remaining)
      shot.remaining=Math.max(0,(shot.dueTick-this.worldTick)*.6)
      if(valid&&shot.dueTick>this.worldTick){i++;continue}
      this.pendingStrikes.splice(i,1)
      const trace=this.combatTrace?{}:undefined
      if(valid&&(shot.style==='melee'&&!shot.area?meleeContact(a,b):shotClear(shot.origin,b,Infinity,trace))&&(duel||combatOpen(a,b,true))){
        this.queueHit(shot)
      }
      else {
        if(this.combatTrace)this.traceContact({...shot,edge:trace},valid?trace?.reason||'cover':'invalid target',0)
        this.emit('fizzle',a,{castId:shot.castId})
      }
    }
  }
  resolveStrike({a,b,duel,spell,special,set,rolled,burst,origin=a,element,projectile,prayerApplied=false,castId,style,stance,critical,masteryId,page=false,secondary=false,part,weaponId,gearEffects,launchMods,launchJewels,launchBlessing,launchPair}){
    // Recheck at resolution. An earlier hit in this round can reserve the fifth mage.
    if(this.prison&&(b.wardIndex!=null||b.boss==='dragon')){
      if(!this.prison.allowed(a,b))return
      this.prison.start(a,b)
    }
    const hero=a===this.hero
    const guarded=b.ward===style&&b.wardCharge>0
    const pvp=(hero||a.player||a.training||a.rosterId)&&(b===this.hero||b.player||b.training||b.rosterId)
    // A ward blocks an ordinary monster's matching basic attack at contact.
    // Party encounters, special moves and player hits still exert pressure.
    const blocked=guarded&&rolled>0&&a.species&&!a.player&&!a.training&&!a.rosterId&&
      !a.encounterId&&!a.boss&&!a.eliteTier&&a.kind!=='Silver'&&!a.dragonType&&a.wardIndex==null&&
      !special&&!masteryId&&!page&&!secondary
    if(blocked)rolled=0
    const pair=spell&&b.markTime>0&&b.markOwner===a.id?b.markSchool+'/'+spell.school:''
    const synergy=rolled>0&&(['Frost/Earth','Nature/Fire','Frost/Storm','Void/Blood'].includes(pair)||pair==='Blood/Void'&&b.hp<=b.maxHp*.3)
    if(synergy&&pair!=='Void/Blood')rolled=Math.ceil(rolled*1.2)
    const combo=rolled>0&&spell===SPELLS.nova&&b.comboOwner===a.id&&b.comboStage===2&&b.comboTime>0
    if(rolled>0){
      if(combo){rolled=Math.ceil(rolled*1.25);b.comboStage=0}
      if(critical)rolled=Math.ceil(rolled*(1.2+((gearEffects?launchJewels:a.jewels)?.critMultiplier||0)))
      const blessing=gearEffects?launchBlessing:a.blessing
      const outgoing=style==='melee'&&(gearEffects?launchPair:endgamePair(a))==='DPS'?1.10:1
      const incoming=endgamePair(b)==='Tank'?.90:1
      // Resolve the defender's current ward at contact, including airborne shots.
      const guard=guarded&&!pvp?.60:1
      rolled=Math.max(1,Math.round(rolled*outgoing*incoming*guard*(prayerApplied?1:blessing==='divine'?1.12:prayerFactor(blessing,style,'Offensive'))*(b.blessing==='stone'?.9:prayerFactor(b.blessing,style,'Defensive'))*(b.barrierTime>0?.8:1)))
    }
    if(rolled>0&&!(duel&&this.duelRules()?.unarmored))rolled=collectionImpact(a,b,style,rolled,gearEffects)
    if((!duel||this.duelRules()?.masteries)&&rolled>0)rolled=masteryImpact(this,a,b,style,rolled,masteryId,critical)
    if(!duel&&rolled>0)rolled=shieldDamage(a,b,rolled,style,element??spell?.school,projectile??(style!=='melee'),origin)
    if(!duel&&rolled>0)rolled=specialistImpact(this,a,b,rolled)
    if(!duel&&rolled>0)rolled=modifierImpact(this,a,b,rolled,critical)
    if(pvp&&rolled>0)rolled=pvpImpact(rolled,guarded,burst,b.id)
    let amount=b.immortal?0:rolled
    if(amount&&!duel&&a.form==='spider'&&!a.catchOwner&&!a.boss&&!safe(b)){
      const type=spiderType(a.biome)
      if(type==='shadow'&&!b.immunity)b.slow=Math.max(b.slow||0,1.25)
      if(type==='poison'&&!b.poison)applyPoison(b,a.biome==='scrub'?3:6)
      if(type==='lava'){
        a.lavaHits=((a.lavaHits||0)+1)%3
        if(!a.lavaHits)amount=Math.min(b.hp,amount+Math.max(1,Math.floor(a.beastSkill/35)||0))
      }
    }
    if(amount&&b.mineSlot&&mineBlocks(b,origin,this.worldTick))amount=0
    // Mitigate the roll before the HP cap. A wounded guard can still take a finishing hit.
    if(amount&&b.encounterId)amount=Math.floor(amount*encounterMitigation(a,b,style,origin))
    amount=Math.min(amount,Math.max(0,b.hp))
    if(hero&&!page&&!secondary&&style==='melee')recordMeleeHit(a,amount)
    if(amount)breakConcealment(b)
    if(!duel&&amount&&(spell===SPELLS.glacier||spell===SPELLS.flame)&&spell)amount=glyphSpellHit(this,a,b,spell===SPELLS.glacier?'glacier':'flame',amount)
    amount=Math.min(amount,Math.max(0,b.hp))
    if(!page&&!duel&&hero&&amount)this.trainDamage(amount,style,stance)
    else if(!page&&!duel&&amount)trainFighter(a,amount,style,stance)
    if(amount&&b.encounterId)(b.threat??={})[a.id]=(b.threat?.[a.id]??0)+amount
    b.hp-=amount
    if(page==='rearCut'&&amount)glyphSpellHit(this,a,b,'rearCut',amount,true)
    if(!duel&&!page&&amount){
      if(!secondary)modifierHit(this,a,b,amount,launchMods??undefined)
      if((!secondary||special?.hits===2||special?.shots===2||special?.instant)&&weaponPoison(this,a,b,launchMods,style))applyPoison(b,12,true)
    }
    if(amount&&a.equipped){
      const leech=Math.min(.2,(gearEffects??collectionBonuses(a,duel&&this.duelRules()?.unarmored)).leech+((gearEffects?launchJewels:a.jewels)?.leech||0))
      if(leech)this.heal(a,Math.round(amount*leech))
    }
    setHit(this,a,b,set,amount,duel,gearEffects,style)
    if(amount){
      b.hurt=1
      if((spell?.freeze||spell===SPELLS.snare)&&!b.immunity){
        b.comboOwner=a.id;b.comboTime=6;b.comboStage=1
      }else if(spell?.weaken&&b.comboOwner===a.id&&b.comboTime>0&&b.comboStage===1){
        b.comboStage=2;b.comboTime=6
      }
      if(spell?.freeze&&!b.immunity&&!b.root)applyRoot(b,spell===SPELLS.glacier&&hasGlyph(a,0)?Math.max(0,spell.freeze-1):spell.freeze)
      if(!duel&&spell?.poison)applyPoison(b,spell.poison)
      if(spell?.weaken)b.weaken=spell.weaken
      if(spell?.school){
        b.markOwner=a.id;b.markSchool=spell.school;b.markTime=6
        if(spell.school==='Earth')a.stoneTime=6
        if(spell.slow)b.slow=Math.max(b.slow||0,spell.slow)
        if(spell.siphon)this.heal(a,Math.ceil(amount*spell.siphon))
        if(synergy&&pair==='Void/Blood')this.heal(a,Math.ceil(amount*.2))
      }
      if(spell===SPELLS.frost)b.slow=2.5
      if(spell===SPELLS.drain)this.heal(a,Math.ceil(amount/3))
      if(spell===SPELLS.snare)applyRoot(b,2)
      if(spell===SPELLS.frail)b.fragile=6
      if(spell===SPELLS.leech)this.heal(a,Math.ceil(amount*.4))
      if(special)applySpecial(this,a,b,special,amount)
    }
    if(this.combatTrace)this.traceContact({castId,weaponId,style},amount?'hit':blocked||rolled?'blocked':'miss',amount)
    this.emit('damage',b,{amount,sourceId:a.id,castId,style,...(part?{part}:{}),
      outcome:blocked?'blocked':!rolled?'miss':!amount?'blocked':combo?'combo':synergy?'synergy':guarded?'guard':critical?'critical':'hit',
      finish:amount>0&&!b.hp&&!!special})
    if(!b.hp){
      const finish=()=>duel?this.finishDuel(a,b):this.die(b,a)
      if(this.round)this.round.deaths.set(b,finish)
      else finish()
    }
  }
  die(a,killer,source=this){
    if(this.attachSoloVesper&&this.prison.fall(a,killer))return
    if(killer)markMasteryKill(killer)
    a.reviveConsent=false
    if(a.immortal||a.dead>0)return
    if(killer!==a)protectWinner(killer)
    if(a===this.hero&&this.shortcut)this.finishShortcut(false)
    clearSetEffects(a)
    const bountyHp=a.maxHp
    a.hp=0
    if(a.specialQueued)cancelSpecial(a)
    if(a===this.hero&&this.run)return dungeonDeath(this,killer)
    if(a===this.hero){
      a.deathPenalty=pvpDeath(this,bountyHp,a.skull>0,this.skillXP)
      this.stats()
    }else if(a.training)fighterDeath(a)
    if(a.quiver){
      a.bag=a.bag.concat(units(a.quiver.n,a.quiver.id))
      a.quiver=null
    }
    a.autocast=false
    for(const {id,n} of Object.values(a.packs||{}))a.bag=a.bag.concat(units(n,id))
    delete a.packs
    // Modified gear stays with its owner until the bound-item loss rule is approved.
    const held=id=>a===this.hero&&!!ITEMS[id]?.instanceId
    const worn=Object.fromEntries(Object.entries(a.equipped).filter(([,id])=>held(id)))
    const protectedBag=a.bag.filter(held)
    const sorted=(a===this.hero?Object.values(a.equipped):[]).concat(a.bag).filter(id=>!held(id)).sort((x,y)=>ITEMS[y].price-ITEMS[x].price)
    const roll={}
    const drops=a.catchOwner?(killer.id===a.catchOwner?['deepMeat'+a.catchTier]:[]):
      a.species?monsterDrops(a,Math.random,roll):sorted.splice(a.skull?0:3)
    const coins=a===this.hero?this.gold:a.gold
    if(killer.home&&!killer.species&&killer.hp>0&&killer.districtRole!=='rival'){
      fighterKill(killer,a,bountyHp)
      const bounty=3+3*(a.rank||1)
      if(killer.gold||slots(killer.bag)<PACK_SIZE){killer.gold+=bounty;killer.claimed+=bounty}
    }
    if(a===this.hero)this.gold=0
    a.gold=0
    // Rival bags already include their worn items. Remember only slots whose
    // items survived the same three-item protection rule used for players.
    if(a.home&&!a.species){
      const kept=sorted.slice()
      a.keptGear={}
      for(const [slot,id] of Object.entries(a.equipped)){
        const index=kept.indexOf(id)
        if(index<0)continue
        a.keptGear[slot]=id
        kept.splice(index,1)
      }
      if(!compatibleHands(a.keptGear))delete a.keptGear.shield
    }
    a.bag=protectedBag.concat(sorted)
    if(a===this.hero&&slots(a.bag)>PACK_SIZE){
      for(const [slot,id] of Object.entries(a.equipped)){
        if(slots(a.bag)<=PACK_SIZE)break
        const index=a.bag.indexOf(id)
        if(!held(id)&&index>=0){worn[slot]=id;a.bag.splice(index,1)}
      }
    }
    a.equipped=worn
    if(a===this.hero)this.stats()
    else gear(a)
    settleTile(a)
    delete a.rangedPressure
    a.moving=false;a.dead=.001;a.wait=a.species==='wyrm'?120:a.species?24:4;a.foe=null;a.route=null
    if(a.districtRole==='reinforcement')a.pursuing=a.returning=false
    if(a.boss||a.dragonType){a.warning=null;a.wait=a.boss==='dragon'?240:120}
    if(a.density)a.wait=a.density.kind==='training'?18+Number(a.id.slice(1))%7:a.density.kind==='prize'?60:30
    if(a.boss==='dragon'){
      a.wait=60
      a.gateUntil=Date.now()+60000
      if(this.attachSoloVesper)this.prison.open()
      // Absolute ticks are session-local. A restored save keeps the wall-clock fallback.
      Object.defineProperty(a,'gateTick',{value:(this.worldTick??0)+100,writable:true,configurable:true})
      if(killer===this.hero)this.log('The Frostfields gate is open for 60 seconds. Dodge the red circles.')
    }
    if(killer===source.hero&&a.species)drops.push(...professionDrops(source,a))
    if(a.vaultGuardian)drops.push('ledgerSignet')
    if(a.eliteTier&&!a.density)eliteDefeat(a,Math.random,drops)
    if(a.density&&a.eliteTier)a.eliteWarning=a.eliteTarget=null
    if(a.mineSlot)mineDeath(a,source)
    if((a.mineSlot||a.encounterId||source.run?.monsters.includes(a))&&undergroundKill(source,a,killer,drops,roll,coins))drops.length=0
    let pile
    if(!roll.distributed&&(drops.length||coins)){
      pile={id:'pile'+(++this.serial),x:a.x,z:a.z,upper:!!a.upper,towerY:a.towerY,items:drops,...roll,gold:coins,ttl:60,expiresAt:Date.now()+60000,ownerId:killer.id}
      const destination=source.run?.monsters.includes(a)?source.run.loot:this.loot
      destination.push(pile)
    }
    if(this.targetId===a.id)this.targetId=null
    for(const r of this.rivals)if(r.foe===a.id)r.foe=null
    if(killer===this.hero)this.awardKill(a,pile,bountyHp)
    if(a===this.hero){
      this.targetId=this.goal=null
      const {loss,multiplier,lostPoints,removed}=a.deathPenalty
      const detail=Object.entries(removed).map(([k,n])=>SKILLS[k]+' −'+n).join(', ')
      const penalty='Lost '+loss+' PvP XP ('+multiplier+'×)'+(lostPoints?' · '+lostPoints+' point'+(lostPoints===1?'':'s'):'')+(detail?' · '+detail:'')
      this.emit('death',a,{text:killer.name+' defeated you. Dropped '+drops.length+' items and '+coins+' gold. '+penalty+'.',penalty,drops})
    }
    if(a===this.hero||killer===this.hero)this.save()
    return pile
  }
  trainDamage(amount,style=this.hero.style,stance=this.hero.stance){
    if(!Number.isSafeInteger(amount)||amount<=0)return
    const gains={}
    for(const [key,share] of Object.entries(trainingShares(style,stance))){
      const gained=this.gainSkill(key,amount*share)
      if(gained)gains[key]=gained
    }
    if(Object.keys(gains).length)this.emit('skillXP',this.hero,{gains,source:'Damage'})
    this.save()
  }
  enterAfterRest(saved,now=Date.now()){
    if(!Number.isFinite(saved?.innAt)||saved.innAt<=0||!this.hero.hp||!isInsideInn(this.hero.x,this.hero.z))return
    this.rested=Math.min(2,this.rested+Math.max(0,now-saved.innAt)/86400000)
  }
  spendSupply(a,id){
    if(a===this.hero&&this.testRunes?.[id]>0)this.testRunes[id]--
    else a.bag.splice(a.bag.indexOf(id),1)
  }
  gainSkill(key,units){
    if(this.skillXP[key]>=12*MAX_XP||!Number.isFinite(units)||units<=0)return
    const old=this.skillXP[key],before=skillProgress(old).level
    // A shared reserve measured in fractions of the trained skill's level.
    if(this.rested>0&&units>0){
      const width=12*skillProgress(old).needed
      const bonus=Math.min(Math.floor(units/2),Math.floor(this.rested*width+1e-8),12*MAX_XP-old-units)
      if(bonus>0){
        units+=bonus
        this.rested=Math.max(0,this.rested-bonus/width)
      }
    }
    this.skillXP[key]=Math.min(12*MAX_XP,this.skillXP[key]+units)
    const trained=skillProgress(this.skillXP[key]).level-before
    if(trained>0){
      this.levels[key]+=trained
      if(key==='hitpoints'&&this.hero.hp>0)this.hero.hp+=trained
      this.stats()
      this.emit('level',this.hero,{skill:key,text:SKILLS[key]+' increased to '+this.skillLabel(key)+'.'})
    }
    return (this.skillXP[key]-old)/12
  }
  awardKill(a,pile,bountyHp=a.maxHp){
    const prize=awardElite(this,a)
    if(prize)this.log(a.eliteTier+' · +'+prize.tokens+' cosmetic token'+(prize.tokens===1?'':'s')+(prize.cosmetic?' · '+prize.cosmetic:''))
    const carried=pile?.gold||0
    const looted=carried&&this.collect(this.hero,pile,null,carried)?carried:0
    const xp=a.player||a.training?Math.min(MAX_XP-this.xp,killXP(bountyHp)):0,gold=a.encounterId||a.mineSlot||a.vaultGuardian||a.catchOwner||a.density?.iceSpider||a.density?.kind==='training'?0:3+3*a.rank
    const points=earnedPoints(this.xp+xp,this.pvpResetVersion)-earnedPoints(this.xp,this.pvpResetVersion)
    this.points+=points
    if(gold)this.grantGold(gold,pile)
    this.xp+=xp;this.kills++
    this.stats()
    this.emit('kill',a,{xp,gold,looted,points,text:a.name+' defeated. '+(xp?'+'+xp+' PvP XP, ':'')+gold+' gold reward'+(looted?' + '+looted+' carried gold':'')+'.'+(points?' +'+points+' skill point'+(points===1?'':'s')+'.':'')})
    const recovered=killHealing(this.levels.prayer,bountyHp)
    if(recovered)this.heal(this.hero,recovered)
  }
  update(dt){
    if(!(dt>=0&&Number.isFinite(dt)))return
    pump(this,dt,tick=>{
      const games=[this]
      const h=this.hero
      const previous=this.shortcut&&{x:h.x,z:h.z,y:h.shortcutY??h.galleryY??elevation(h.x,h.z),phase:h.obstaclePhase,pose:h.logPose}
      const origin=h.galleryY&&!this.flightOfStairs&&!this.shortcut?{x:h.x,z:h.z,y:h.galleryY}:null
      beginRound(games,tick)
      this.tick(STEP)
      this.crossingStride=previous&&this.shortcut&&h.shortcutY!=null&&!this.shortcut.fell?
        {...previous,tick,toX:h.x,toZ:h.z,toY:h.shortcutY}:null
      this.galleryStride=origin&&h.galleryY===origin.y&&!this.shortcut&&h.moving&&dist(h,origin)<=4?
        {...origin,toX:h.x,toZ:h.z,tick,running:!!this.running}:null
      endRound(games)
    })
  }
  commitAttack(a,b,execute){
    if(!this.round)return execute()
    if(!this.round.attacks.has(a))this.round.attacks.set(a,{b,execute})
  }
  queueHit(shot){
    if(this.round)this.round.hits.push({game:this,shot})
    else this.resolveStrike(shot)
  }
  tickActor(a,dt){
    tickSpecialistActor(this,a,dt)
    tickModifierActor(this,a,dt)
      if(a.home&&!a.species){
        if(!a.moving||!a.running)a.energy=Math.min(100,(a.energy??100)+(a.moving?2.5:5)*dt)
        if(!a.moving)a.running=false
      }
      if(a.stoneTime>0)a.stoneTime=Math.max(0,a.stoneTime-dt)
      if(a.markTime>0)a.markTime=Math.max(0,a.markTime-dt)
      if(a.barrierTime>0)a.barrierTime=Math.max(0,a.barrierTime-dt)
      if(a.comboTime>0)a.comboTime=Math.max(0,a.comboTime-dt)
      if(a.training&&a!==this.hero){
        a.readDelay=Math.max(0,(a.readDelay||0)-dt)
        a.wardCharge=clamp((a.wardCharge??100)+(a.ward?-5:3)*dt,0,100)
        if(!a.foe||a.wardCharge===0||!a.hp)a.ward=null
      }
      a.moving=false
      a.attack=Math.max(0,a.attack-dt*2.5)
      a.hurt=Math.max(0,a.hurt-dt*3.5)
      a.cd=a.cd>dt+1e-8?a.cd-dt:0
      if(a===this.hero){
        for(const key of ['mealDelay','potionCd'])if(a[key]>0)a[key]=a[key]<=dt+1e-8?0:a[key]-dt
      }
      if(a===this.hero){
        if(a.specialEnergy>=100)a.specialRecharge=0
        else{
          a.specialRecharge=(a.specialRecharge||0)+dt
          const steps=Math.floor((a.specialRecharge+1e-8)/30)
          if(steps){
            a.specialEnergy=Math.min(100,a.specialEnergy+10*steps)
            a.specialRecharge=a.specialEnergy===100?0:Math.max(0,a.specialRecharge-30*steps)
          }
        }
      }
      else if(a.specialCd>0)a.specialCd=Math.max(0,a.specialCd-dt)
      a.slow=Math.max(0,a.slow-dt)
      if(!a.slow)a.slowFactor=undefined
      if(a.shieldTime>0)a.shieldTime=Math.max(0,a.shieldTime-dt)
      if(a.masteryBranch&&(a.masteryBranch.time-=dt)<=0)delete a.masteryBranch
      tickOffenseActor(a,dt)
      if(a!==this.hero&&!a.player)tickAllySupport(a,dt)
      if(a.boosts)for(const k of Object.keys(a.boosts))if((a.boosts[k]-=dt)<=1e-8){
        delete a.boosts[k]
        if(a!==this.hero)continue
        this.log(SKILLS[k]+' boost expired.')
        if(k==='magic'&&this.hero.autocast&&!spellAccess(this,SPELLS[this.spell])){
          this.targetId=null
          this.log('Select a spell within your current Magic level.')
          this.stats()
        }
      }
      tickBurn(this,a,dt,safe)
      if(a.poison>0){
        const delay=poisonDelay(a)-Math.min(dt,a.poison)
        a.poison=a.poison>dt+1e-8?a.poison-dt:0
        if(!a.poison)poisonDelays.delete(a)
        else poisonDelays.set(a,delay<=1e-8?delay+3:delay)
        // Poison cannot claim a kill or bypass town protection.
        if(!a.immortal&&!safe(a)&&a.hp>1&&delay<=1e-8){
          const amount=Math.min(Math.max(1,Math.floor(a.maxHp*.018)),a.hp-1)
          a.hp-=amount
          poisonCredit(a,amount)
          this.emit('damage',a,{amount})
        }
        if(!a.poison)clearPoisonSource(a)
      }
      for(const k of ['root','immunity','fragile','weaken'])if(a[k])a[k]=a[k]>dt+1e-8?a[k]-dt:0
      a.healCd=Math.max(0,a.healCd-dt)
      a.skull=Math.max(0,a.skull-dt)
      for(const id in a.aggro)if((a.aggro[id]-=dt)<=0)delete a.aggro[id]
      if(a.hp<=0)a.dead=Math.min(1,a.dead+dt/.7)
  }
  setMasteryLoadout(ids){
    if(this.hero.hp<=0||this.combatTimer>0||this.inDuel()||!acceptLoadout(this,ids))return false
    this.masteryLoadout=ids.slice()
    this.stats();this.save();return true
  }
  assignGlyph(id){
    if(!assignGlyph(this,id))return false
    this.save()
    return true
  }
  modifyGear(slot,expected,revision,id){return modifyGear(this,ITEMS,slot,expected,revision,id)}
  fieldTrap(type,x,z){return fieldTrap(this,type,x,z)}
  trapDamage(a,b,n){
    if(a!==this.hero||!a.hp||!b.hp||b.immortal||this.inDuel()||!lawful(a,b)||!combatOpen(a,b)||this.sameParty(a.id,b.id)||!Number.isFinite(n)||n<=0)return
    if(this.prison&&(b.wardIndex!=null||b.boss==='dragon')){
      if(!this.prison.allowed(a,b))return
      this.prison.start(a,b)
    }
    startAttack(a)
    this.combatTimer=8
    const amount=Math.min(b.hp,Math.ceil(n))
    b.hp-=amount
    breakConcealment(a)
    breakConcealment(b)
    this.emit('damage',b,{amount,sourceId:a.id,style:'trap',outcome:'hit'})
    if(!b.hp)this.die(b,a)
  }
  useSpecialist(id,target,requestId){return useSpecialist(this,ITEMS,id,target,requestId)}
  canPageTarget(a,b){return !!b&&!covered(a,b)&&!concealedFrom(a,b)&&!smokeBlocked(a,b)}
  pageHit(a,b,style,scale,source=a,rearCut=false){
    if(a!==this.hero||!a.hp||!b.hp||this.inDuel()||!lawful(a,b)||!combatOpen(a,b)||this.sameParty(a.id,b.id)||covered(a,b)||concealedFrom(a,b)||smokeBlocked(a,b))return false
    const view=source===a?this:Object.assign(Object.create(this),{hero:source})
    const {accuracy,maxHit,lowHit,extraChance}=combatStats(view,ITEMS,SPELLS,b,source,true,undefined,undefined,false)
    const rolled=Math.random()<accuracy?Math.round(rollHit(extraChance&&Math.random()<extraChance?maxHit:lowHit)*scale):0
    startAttack(a)
    breakConcealment(a)
    this.combatTimer=8
    this.queueHit({a,b,duel:false,style,stance:source.stance,prayerApplied:true,rolled,castId:++nextCast,page:rearCut?'rearCut':true,
      gearEffects:collectionBonuses(source),launchJewels:source.jewels,launchBlessing:source.blessing,launchPair:endgamePair(source)})
    return rolled>0
  }
  useMastery(id,target,requestId){
    if(!(this.masteryLoadout??defaultMasteryLoadout(this)).includes(id))return false
    if(!useMastery(this,id,target,requestId))return false
    this.hero.masteryBranch={id,time:6}
    return true
  }
  bash(a,b,distance){
    if(!b||!this.canFight(b)||!meleeContact(a,b,0)||b.boss||b.wardIndex!=null||b.immortal||b.immunity>0||b.dormant||
      a.towerY!==b.towerY||a.galleryY!==b.galleryY||!!a.upper!==!!b.upper||covered(a,b))return false
    const duel=this.isDuel(a,b),gap=dist(a,b)
    if(gap<.01||!!this.inDuel()!==!!duel||!duel&&!combatOpen(a,b))return false
    if(duel&&(!this.duelRules().movement||this.duelRules().startsAt>Date.now()))return false
    const end={...b,x:b.x+(b.x-a.x)*distance/gap,z:b.z+(b.z-a.z)*distance/gap}
    const offset=gridSize(b)%2*.5
    end.x=Math.round(end.x-offset)+offset
    end.z=Math.round(end.z-offset)+offset
    if(!gridSweep(b,b.x,b.z,end.x,end.z,b.upper)||
       (duel?courtAt(end)!==courtAt(b)||this.duelBlocked?.(b,end):!lawful(a,end))||
       this.prison&&!this.prison.allowed(a,b))return false
    if(!duel&&!combatOpen(a,b,true)||!claimTile(this,b,end,b.upper,true))return false
    settleTile(b)
    if(!duel){
      if(!b.species&&!b.skull&&!b.aggro[a.id]&&!a.aggro[b.id])a.skull=120
      a.aggro[b.id]=15
      this.combatTimer=8
    }
    startAttack(a)
    breakConcealment(a)
    Object.assign(b,{x:end.x,z:end.z,route:null,moving:false})
    return true
  }
  shieldAction(){
    if(this.inDuel()&&!(this.duelRules()?.shields&&this.duelRules()?.specials)||this.shortcut||this.hero.hp<=0)return false
    return activateShield(this,this.hero,ITEMS[this.equipped.shield],this.actors.find(x=>x.id===this.targetId),(a,b,d)=>this.bash(a,b,d))
  }
  finishRound(){
    tickPrayer(this,this.hero,.6)
  }
  tick(dt,world=true){
    if(world){
      this.pursuitTime=(this.pursuitTime??0)+dt
      this.botBudget={left:48}
    }
    tickMana(this,dt)
    tickMastery(this,dt,true)
    tickTraps(this,dt)
    this.checkSoloDungeon?.()
    this.tickSoloProfessions?.(dt)
    tickGearModifiers(this,dt,world)
    tickGlyphs(this,dt)
    this.tomatoWait=Math.max(0,(this.tomatoWait||0)-dt)
    if(!this.round)this.tickStrikes(dt)
    if(this.gearSave>0&&(this.gearSave-=dt)<=0)this.save()
    const h=this.hero
    if(this.circuit||this.shortcut?.route.circuit&&(this.shortcut.acceptedAt==null||this.shortcut.acceptedAt!==this.round?.tick))this.courseTicks++
    updateCircuit(this)
    if(!this.shortcut)prepareActor(this,h)
    const previousX=h.x,previousZ=h.z
    const locked=this.recoveryLock>1e-8||this.combatTimer>1e-8
    this.recoveryLock=this.combatTimer>1e-8?10:Math.max(0,this.recoveryLock-dt)
    this.shortcutLock=Math.max(0,Math.max(this.shortcutLock,this.combatTimer>0?this.combatTimer+2:0)-dt)
    if(this.shortcutLock<1e-8)this.shortcutLock=0
    this.combatTimer=Math.max(0,this.combatTimer-dt)
    this.elapsed+=dt
    if(this.elapsed>=4){this.save();this.elapsed=0}
    if(world){
      this.travelTick(dt)
      this.refreshLoot(dt)
      for(const a of this.actors)if(a.wardIndex==null)this.tickActor(a,dt)
    }else this.tickActor(h,dt)
    if(this.shortcut)this.tickShortcut(dt)
    else if(h.hp>0){
      if(this.inTown&&!this.inDuel()&&h.hp<h.maxHp){
        this.regen+=dt*5
        if(this.regen>=1){h.hp++;this.regen--}
      }
      const p=this.goal,b=this.targetId==null?null:this.rivals.find(r=>r.id===this.targetId&&r.hp>0)
      this.disengage=Math.max(0,(this.disengage||0)-dt)
      const striding=this.strafe&&b&&(this.dx||this.dz||p&&!p.id&&!p.items&&p.stairIndex==null)
      if(this.petCooldown>0)this.petCooldown-=dt
      if(p?.obstacle&&!this.dx&&!this.dz&&dist(h,p)<=1.45){
        this.goal=h.route=null
        this.useShortcut(p.obstacle)
      }else if(galleryStep(this,dt)){}
      else if(p?.pet&&!this.dx&&!this.dz){
        if(!this.canPet()||this.gold<petPrice)this.goal=h.route=null
        else if(dist(h,petSpot)>.1)this.step(h,petSpot,0,dt)
        else{
          this.goal=h.route=null
          this.gold-=petPrice
          this.petCooldown=2.4
          h.yaw=Math.PI
          this.emit('dragonPet',h)
          this.log('You pay 5 gold. Cinder nudges your hand.')
          this.save()
        }
      }
      else if(p?.obstacle&&!this.dx&&!this.dz)this.step(h,p,0,dt)
      else if(this.dx||this.dz)this.step(h,{x:h.x+this.dx,z:h.z+this.dz},0,dt,true)
      else if(b&&!striding)this.fight(h,b,dt)
      else if(p&&instanceAt(p.x)!==instanceAt(h.x)){
        this.goal=h.route=null
        this.log('That destination is on another map.')
      }
      else if(p?.stairIndex!=null)this.stepToStairs(p,dt)
      else if(p&&GATES.includes(p))this.stepToGate(p,dt)
      else if(p?.player||p?.home&&this.sameParty(h.id,p.id)){
        if(p.shortcutY!=null){this.goal=h.route=null;this.log('Follow stopped. Use the crossing with your own Agility.')}
        else if(!p.hp||!this.rivals.includes(p)){this.goal=null;this.log('Stopped following.')}
        else if(requiredLevel(p.x,p.z)>permanentAgility(this.agilityLevel)){
          this.goal=h.route=null
          this.log('Follow stopped. Requires Agility '+requiredLevel(p.x,p.z)+'.')
        }else if(!iceAccess(this,p.x,p.z,true))this.goal=h.route=null
        else if(!meleeContact(h,p))this.step(h,p,0,dt)
      }
      else if(this.travelers.includes(p)){
        if(!this.nearTraveler(p))this.step(h,p,0,dt)
        else {p.pause=45;this.goal=null;this.emit('shop',p)}
      }
      else if(p&&exchangeStops.includes(p)){
        // Counter centres are not necessarily tile centres. Stop as soon as
        // the player reaches the same service radius used by the market.
        const booth=booths[exchangeStops.indexOf(p)]
        if(dist(h,booth)>2.8){
          const tile=nearestGrid(h,p.x,p.z)
          if(!tile||dist(tile,booth)>2.8){this.goal=null;this.log('Approach the counter from the plaza.')}
          else this.step(h,tile,0,dt)
        }
        if(dist(h,booth)<=2.8&&this.atExchange){
          this.goal=h.route=null
          this.emit('exchangeOpen',h)
        }
      }
      else if(p){
        const shopping=p===this.merchant||this.townMerchants.includes(p)
        const lodging=p===this.innkeeper
        const service=shopping||lodging||p===this.vault
        // Keep the arena marker for its arrival event. The actor stands on its routed tile.
        const arrival=p===arenaStop?nearestGrid(h,p.x,p.z)??p:p
        const outside=lodging?!isInsideInn(h.x,h.z):this.townMerchants.includes(p)&&!isInsideShop(p.id,h.x,h.z)
        if(p.items&&!this.loot.includes(p)){this.goal=null;this.log('That loot is gone.')}
        else if(outside||dist(h,arrival)>(service?1.95:p.items?1.1:.05)||(!service&&!clear(h,arrival))||(p.items&&this.inTown)||(service&&!this.inTown))
          this.step(h,p,0,dt)
        else{
          this.goal=null
          if(p===arenaStop)this.emit('arenaOpen',h)
          else if(lodging)this.emit('innOpen',h)
          else if(shopping&&this.atShop)this.emit('shop',p)
          else if(p===this.vault&&this.atBank)this.emit('bank',this.vault)
          else if(p.items&&this.request?.id===p.id){
            this.pickUp(p,this.request)
            this.request=null
          }
        }
      }
      if(striding&&this.targetId===b.id&&!this.shortcut){
        if(dist(h,b)>30||safe(h)||safe(b))this.targetId=null
        else this.fight(h,b,dt,true)
      }
      if(!h.moving||!h.running)this.energy=Math.min(100,this.energy+(1+(h.jewels?.energyRecovery||0))*recoveryRate(this.agilityLevel,h.moving,locked)*dt)
      if(!this.inTown&&!this.inDuel())for(let i=this.loot.length-1;i>=0;i--){
        const pile=this.loot[i]
        if(pile.gold&&visible(pile,h)&&dist(h,pile)<=1.1&&clear(h,pile))this.collect(h,pile,null,pile.gold)
      }
    }
    if(!h.moving||this.shortcut)delete h.gridMotion
    const earned=observeAgility(this,previousX,previousZ,dt)
    if(earned)this.log('Agility +'+earned+' XP · Level '+this.agilityLevel)
    h.running=h.moving&&h.tileTick===this.worldTick&&!!h.running
    if(world){
      if(this.checkSoloDungeon)this.run?.tickVault?.(this,dt)
      if(this.attachSoloVesper&&!this.run)this.prison.step(dt)
      const n=this.rivals.length,first=((this.worldTick??0)*47)%n
      for(let j=0;j<n;j++){
        const i=(first+j)%n
        const rival=this.rivals[i]
        if(this.attachSoloVesper&&(rival.wardIndex!=null||rival.boss==='dragon'&&rival.hp>0))continue
        this.bot(rival,i,dt)
      }
    }
  }
  monsterContact(a){
    if(!a.species||a.player||a.rosterId)return
    // T is exposed. The next eight complete safe rounds start at T+1.
    a.flinchReadyTick=Math.max(a.flinchReadyTick||0,this.worldTick+9)
  }
  monsterEngagement(a,b){
    if(!b.species||b.player||b.rosterId||b.boss||b.dragonType||b.vaultGuardian||
       b.wardIndex!=null||b.kind==='Boss'||b.kind==='Mini-boss')return
    const now=this.worldTick
    if(now>=(b.flinchReadyTick||0)&&!(b.cd>1e-8)&&!b.eliteWarning){
      const interval=period(this.combatStats(a,b).speed)
      b.replyTick=now+Math.max(1,Math.floor(interval/2))
      b.flinchReadyTick=b.replyTick+8
    }else this.monsterContact(b)
  }
  bot(a,i,dt){
    if(a.encounterId&&a.hp<=0)return
    if(a.mineSlot&&!this.server&&!isMineX(this.hero.x)&&!a.foe)return
    if(!a.dormant&&a.hp>0&&!a.catchOwner)prepareActor(this,a)
    if(!a.species&&a.hp>0&&!a.dormant&&a.hp<a.maxHp*.48&&!(a.healCd>1e-8)&&a.bag.includes('food')){
      a.bag.splice(a.bag.indexOf('food'),1)
      this.heal(a,Math.min(this.mealHealing(ITEMS.food.stats.Healing,a),Math.floor(a.maxHp*.8)))
      a.healCd=1.8
      a.cd=Math.max(0,a.cd||0)+1.8
    }
    if(a.rosterId&&!a.dormant)rivalMastery(this,a,dt)
    this.advanceBot(a,i,dt)
    if(!a.moving||a.hp<=0)delete a.gridMotion
  }
  advanceBot(a,i,dt){
    if(a.mineSlot)return advanceMine(this,a,dt)
    if(a.encounterId&&(!a.foe||a.encounterHold))return
    if(a.catchOwner)return
    if(a.hp<=0){
      a.replyTick=a.flinchReadyTick=0
    }
    if(a.hp<=0&&this.run?.d.index===7&&this.run.monsters.includes(a))return this.run.respawn(a,dt)
    if(a.density&&a.eliteWarning&&(a.foe!==a.eliteTarget||(a.eliteStale+=dt)>.6)){
      a.eliteTarget=a.eliteWarning=null
    }
    if(a.dormant||suppressGuardRespawn(a)||tickSummit(a,dt,this.actors))return
    if(a.hp<=0){
      if((a.wait-=dt)<=0){
        if(a.species){
          const fresh=a.density?campCreature(a.density,i):reapplyHome(rival(i),a)
          if(!this.actors.some(b=>b!==a&&b.hp&&dist(b,fresh)<.8)){
            clearWardenShelf(a,this.actors)
            Object.assign(a,fresh,{upper:false,towerY:undefined})
            placeActor(this,a)
          }
          else a.wait=1
        }else{
          Object.assign(a,rivalLanding(this,a,i),{towerY:undefined,upper:false,yaw:Math.PI,hp:a.maxHp,dead:0,wait:0,skull:0,
            cd:0,healCd:0,attack:0,hurt:0,slow:0,root:0,poison:0,weaken:0,fragile:0,immunity:0,
            boosts:{},aggro:{},foe:null,route:null,dest:null,pickup:null,shopTarget:null,
            shopDelay:0,claimed:0,retreat:0,rest:0,moving:false,running:false,returning:true,
            townPause:3,equipped:a.keptGear||{}})
          delete a.keptGear
          placeActor(this,a)
          gear(a)
        }
      }
      return
    }
    if(a.boss||a.dragonType)return fightBoss(this,a,dt)
    const h=this.hero,home=a.home,away=dist(a,home)
    const guard=a.districtRole==='reinforcement'
    const vaultMob=!a.encounterId&&a.form&&this.run?.d.index===7&&this.run.monsters.includes(a)
    // Finish the return before acquiring another target at the edge of the leash.
    if(vaultMob&&(a.vaultReturn||away>districtReturnLimit(a)||a.foe===h.id&&combatDistance(a,h)>13)){
      a.foe=null
      a.aggro={}
      if(!a.vaultReturn)a.route=null
      a.dest=home
      a.vaultReturn=away>1
      if(a.vaultReturn)this.step(a,home,3.8,dt)
      else a.route=null
      return
    }
    if(a.returning&&!guard){
      if((a.townPause-=dt)>0)return
      if(away>1&&!a.foe){this.step(a,home,3.6,dt);return}
      a.returning=false
      a.route=null
    }
    let b=a.foe===h.id?h:a.foe?(this.rivalIndex?this.rivalIndex.get(a.foe):this.rivals.find(r=>r.id===a.foe)):null
    const pressure=a.rangedPressure
    const pinned=b&&pressure?.id===b.id&&this.worldTick>=pressure.tick&&this.worldTick-pressure.tick<=12&&shotClear(a,b)
    if(pressure&&!pinned)delete a.rangedPressure
    if(!b||this.sameParty(a.id,b.id)||!lawful(a,b)||(!a.encounterId&&((!guard&&(a.species?combatDistance(a,b):dist(a,b))>13)||!districtCanPursue(a,b,this.actors,this.round)))||
       a.species&&(!!a.upper!==!!b.upper||!sameHeight(a,b)||a.floor!=null&&dungeonFloor(b.x,b.z)!==a.floor)){
      if(guard&&(a.foe||a.pursuing))returnGuard(a)
      if(a.species&&a.foe){
        a.foe=a.route=a.dest=null
        a.aggro={}
        a.returning=away>1
        if(a.returning)this.step(a,home,3.6,dt)
        return
      }
      a.foe=null;b=null
    }
    if(guard){
      if(!a.returning&&(away>districtReturnLimit(a)||!pinned&&a.hp<a.maxHp*.23&&away>2))returnGuard(a)
      if(a.returning){
        if(away>.001){this.step(a,home,3.8,dt);return}
        a.returning=false
        a.route=null
        return
      }
    }
    if(a.rosterId&&b&&!(a.retreat>0)&&!concealedFrom(a,b)&&shotClear(a,b)){
      const local=this.nearbyPrey?.(a)??this.resourceRealm?.sim?.nearbyPrey?.(a)??this.actors
      const chance=encounterChance(a,b,local)
      if(chance<.35+(50-(a.risk??50))/500||a.hp<a.maxHp*.23&&!a.bag.includes('food')){
        const refuge=away>2&&dist(home,b)>dist(a,b)?home:retreatPoint(a,b)
        if(refuge){
          a.home=refuge
          a.dest=a.route=null
          a.retreat=3
          a.review=4
        }
      }
    }
    if(!pinned&&!a.encounterId&&a.hp<a.maxHp*.23&&!a.bag.includes('food')&&away>2)a.retreat=3
    if(!a.encounterId&&(a.retreat>0||away>districtReturnLimit(a))){
      a.retreat=Math.max(0,a.retreat-dt)
      a.foe=a.pickup=null
      this.step(a,a.home,3.8,dt)
      return
    }
    const hungry=!a.species&&!a.bag.includes('food')&&!!a.claimed
    const crossed=!b&&a.hostile&&a.species&&exposedRunStep(a,h,this.worldTick)
    const detects=!a.encounterId&&!b&&!hungry&&a.hostile&&(a.species&&!a.rosterId?crossed||combatDistance(a,h)<=monsterDetect(a):a.density?dist(a,h)<=(a.density.kind==='training'?7:12):guard?dist(a,h)<=13:away<Math.min(9,districtPursuitLimit(a))&&dist(a,h)<(i===0?2.6:2+a.rank*.6))
    const nearbyFighters=()=>this.nearbyPrey?.(a)??this.resourceRealm?.sim?.nearbyPrey?.(a)??this.actors
    const assist=!b&&a.rosterId&&(this.resourceRealm?.sim??this).partyTarget?.(a)
    if(assist){
      const prey=nearbyFighters()
      const target=prey.find(r=>r.id===assist&&r.species&&dist(a,r)<8)
      if(target&&lawful(a,target)&&districtCanPursue(a,target,this.actors,this.round)&&willingToFight(a,target,prey,undefined,true))b=target
    }
    if(!b&&detects&&!this.sameParty(a.id,h.id)&&lawful(a,h)&&districtCanPursue(a,h,this.actors,this.round)&&
       (!a.species||!!a.upper===!!h.upper&&sameHeight(a,h)&&(a.floor==null||dungeonFloor(h.x,h.z)===a.floor))){
      if(!a.density){if((crossed||!covered(a,h))&&(!a.rosterId||willingToFight(a,h,nearbyFighters())))b=h}
      else{
        const cap=a.density.kind==='training'?1:3
        let engaged=0
        for(const other of patrolMembers(this.actors,this.round))if(other.density&&other.foe===h.id&&other.hp>0&&++engaged>=cap)break
        if(engaged<cap&&(crossed||shotClear(a,h)))b=h
      }
    }
    const patrol=!b&&(a.homeId||a.pilotId)&&a.hp>=a.maxHp*.6&&districtPatrolGoal(a,dt)
    if(patrol){this.step(a,patrol,districtPatrolSpeed(a),dt);return}
    a.shopDelay=Math.max(0,(a.shopDelay||0)-dt)
    a.roam-=dt
    if(!b&&(a.think-=dt)<=0){
      a.think=a.rosterId ? .6*(2+(i+this.worldTick)%4) : .55+Math.random()*.65
      if(!a.density?.wallSite&&!a.summitName&&a.roam<=0){
        a.roam=3+Math.random()*5
        if(fieldMob(a)){
          const next=fieldWander(a,this.actors)
          a.dest=next?nearestGrid(a,next.x,next.z)??home:home
        }
        else{
          const width=a.density?6:i<3?1.5:i<12?5:10
          const wander=clampPoint(home.x+(Math.random()-.5)*width,Math.min(-1,home.z+(Math.random()-.5)*width))
          a.dest=clearLine(a.x,a.z,wander.x,wander.z)?nearestGrid(a,wander.x,wander.z)??home:home
        }
      }
      const checkedShop=!a.species&&(hungry||slots(a.bag)>=13)
      const resupply=checkedShop&&trading.choose(this,a)
      const piles=!resupply&&!a.species&&botLoot(this)
      const pile=!resupply&&!a.species&&(piles?piles.bands.get(Math.floor(a.x/8)):this.loot)?.find(p=>Math.abs(a.z-p.z)<7&&visible(p,a)&&dist(a,p)<7&&dist(home,p)<10&&
        ((p.gold&&(a.gold||slots(a.bag)<PACK_SIZE))||p.items.some(id=>fits(a.bag,id,1,PACK_SIZE-Number(a.gold>0)))))
      a.pickup=pile?.id
      a.shopTarget=resupply||(pile||checkedShop||a.species?null:trading.choose(this,a))
      if(a.training&&!pile&&!a.shopTarget&&i>=3&&a.hp>a.maxHp*.65&&Math.random()<.28){
        // Recover after a bad death by hunting local wildlife for gear money.
        b=(this.nearbyPrey?.(a)??this.rivals).find(r=>!r.dormant&&r.species&&r.hp&&!r.foe&&Math.abs(a.x-r.x)<8&&dist(a,r)<8&&lawful(a,r)&&r.maxHp<=a.maxHp*1.15&&(!a.rosterId||willingToFight(a,r,nearbyFighters())))
      }
      if(!b&&!a.species&&!hungry&&!pile&&!a.shopTarget&&i>=3&&a.hostile&&Math.random()<.14&&a.hp>a.maxHp*.7){
        b=(this.nearbyPrey?.(a)??this.rivals).find(r=>!r.dormant&&r!==a&&!r.species&&Math.abs(a.x-r.x)<7&&r.variant>=4&&!r.foe&&dist(a,r)<7&&!this.sameParty(a.id,r.id)&&lawful(a,r)&&r.level<=a.level+4&&(!a.rosterId||willingToFight(a,r,nearbyFighters())))
      }
    }
    if(b){
      if(a.training&&a.cd<=1e-8&&!concealedFrom(a,b)&&shotClear(a,b)){
        chooseStance(a,b)
        if(!(a.readDelay>0)&&a.level>=5){
          a.readDelay=Math.max(1.1,3.5-a.level*.025)
          if((a.wardCharge??100)>12&&Math.random()<Math.min(.85,.25+a.level*.009))a.ward=b.style
          const i=rivalWeapon(a,b)
          if(i>=0){
            const old=a.equipped.weapon
            a.equipped.weapon=a.bag[i];a.bag.splice(i,1,...(old?[old]:[]));gear(a)
            if(a.style==='magic')a.spell='spark'
          }
        }
      }
      if(guard)a.pursuing=true
      a.foe=b.id;this.fight(a,b,dt);return
    }
    const lookup=a.pickup&&botLoot(this)
    const p=a.pickup&&(lookup?lookup.ids.get(a.pickup):this.loot.find(p=>p.id===a.pickup))
    if(p&&visible(p,a)){
      if(dist(a,p)>1.15||!clear(a,p))this.step(a,p,2.3,dt)
      else{
        const coins=p.gold&&(a.gold||slots(a.bag)<PACK_SIZE)?p.gold:0
        const id=coins?null:p.items.find(id=>fits(a.bag,id,1,PACK_SIZE-Number(a.gold>0)))
        if(id||coins)this.collect(a,p,id,coins||(ITEMS[id].stackable?count(p.items,id):1))
        a.pickup=null
      }
      return
    }
    if(a.shopTarget&&trading.visit(this,a,dt))return
    if(away>(fieldMob(a)?12.1:7)||(!a.foe&&a.hp<a.maxHp*.6))a.dest=home
    if(away<1.5&&a.hp<a.maxHp){
      a.rest=(a.rest||0)+dt
      if(a.rest>=1){a.hp++;a.rest--}
    }
    const goal=a.dest||home
    if(goal.x!==a.x||goal.z!==a.z)this.step(a,goal,1.25,dt)
  }
}




