import {combatDistance} from './combat-grid.js'
import {stock} from './resource-stock.js'
import {levelForXP,MAX_XP} from './resource-xp.js'
import {miningNodes} from './mining.js'
import {fishingSpots} from './fishing-spots.js'
import {DUNGEONS,dungeonAt} from './dungeons.js'
import {clearLine,walkable} from './navigation.js'
import {PACK_SIZE} from './pack-size.js'
import {iceAccess} from './ice-access.js'

const levels=[1,15,30,50,70,85,99]
const names=['Meadow','Briar','Hollow','Fen','Highland','Icefall','Ashfall']
const supplies=stock(1,1)
const pond=n=>fishingSpots.find(p=>p.id==='fish-P'+n)
const station=index=>DUNGEONS[index].points.find(p=>p.kind==='Cover / station'&&walkable(p.x,p.z))
// Existing dry banks, perimeter deposit and first reachable instance stations.
// Rounded XZ pathTo distances to Alderwatch bank access and Torren's forge.
// Private floors have neither service. Never project a route across a portal.
export const HERB_SITES=[miningNodes.find(p=>p.id==='west'),pond(5),pond(25),pond(31),pond(37),station(5),station(8)]
  .map((p,grade)=>{
    const d=dungeonAt(p.x)
    return {id:'herbs'+grade,name:grade===0?'West perimeter':d?d.name+' · floor '+p.floor:p.name,
      x:p.x,z:p.z,grade,level:levels[grade],instance:d?.name??'wild',
      award:[12,45,125,330,740,1100,1450][grade],
      nodes:[3,4,4,5,5,6,6][grade],respawn:[20,30,45,60,90,120,180][grade],
      bankDistance:[12,138,593,680,902][grade]??null,forgeDistance:[41,155,622,711,935][grade]??null}
  })
export function registerProfessionSources(item,items={}){
  if(!items.sickle)item('sickle','Sickle',5,'tool','toolBox','Carry to gather leaves and fiber.',1,null,{},{requirement:null})
  for(const [grade,name] of names.entries()){
    for(const [key,label] of [['herb','leaf'],['fiber','fiber'],['hide','hide'],['fragment','page fragment']]){
      if(key==='fragment'&&grade<5)continue
      const id=key+grade
      if(!items[id])item(id,name+' '+label,1,'raw','ore','Profession material.',1,null,{},{monsterOnly:true,requirement:null})
    }
  }
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function nearestHerbSite(game){
  const h=game.hero
  return HERB_SITES.filter(p=>dungeonAt(h.x)===dungeonAt(p.x)).sort((a,b)=>distance(h,a)-distance(h,b))[0]??null
}
function pool(game){return game.run?{resourceRealm:game.run}:game}
function ready(game,site){
  const nodes=[]
  for(let i=0;i<site.nodes;i++){
    const node={id:site.id+'-'+i}
    if(!supplies.seconds(pool(game),node))nodes.push(node)
  }
  return nodes
}
export function availableHerbs(game,site){
  return site?(game.herbStock?.[site.id]??ready(game,site).length):0
}
export function herbSnapshot(game){
  const site=nearestHerbSite(game)
  return {herbStock:site?{[site.id]:ready(game,site).length}:{}}
}
export function gatherHerb(game,id){
  const h=game.hero,site=HERB_SITES.find(p=>p.id===id)
  const reject=text=>{game.log(text);return false}
  if(!site||h.hp<=0||game.inDuel()||game.shortcut||game.shortcutBusy?.()||h.upper||h.towerY!=null||
    combatDistance(h,site)>3||!Number.isFinite(distance(h,site))||!clearLine(h.x,h.z,site.x,site.z)||
    (h.z>=0)!==(site.z>=0))return reject('Stand within 3 units on the same side of the boundary.')
  const d=dungeonAt(site.x)
  if(d){
    if(game.run?.d!==d||!game.run.members.has(h.id)||dungeonAt(h.x)!==d)return reject('Enter with your dungeon party.')
  }else if(game.run||game.area!=='wild'||!iceAccess(game,site.x,site.z))return false
  if(!game.bag.includes('sickle'))return reject('Carry a sickle from Supplies.')
  if(levelForXP(game.herbXP??0)<site.level)return reject('Requires Herblore '+site.level+'.')
  if(game.usedSlots(game.bag)+2>PACK_SIZE)return reject('Free two inventory slots.')
  const node=ready(game,site)[0]
  if(!node)return reject('These herbs are regrowing.')
  supplies.take(pool(game),node,site.respawn*1000)
  game.bag.push('herb'+site.grade,'fiber'+site.grade)
  game.herbXP=Math.min(MAX_XP,(game.herbXP??0)+site.award)
  game.log('Gathered '+names[site.grade]+' leaf and fiber. +'+site.award+' Herblore XP.')
  return true
}
// Private encounter mappings. Never infer eligibility from the label alone.
const encounterCores=[
  [8,'Mini-boss','M1 Coalmaw','core1'],
  [8,'Mini-boss','M4 Ash Regent','core2'],
  [8,'Mini-boss','M2 Brass Widow','core3'],
  [8,'Boss','Crown of Cinders','core5'],
  [5,'Boss','Choir Matriarch','core6'],
  [6,'Mini-boss','M2 Silent Judge','core7']
]
export function professionDrops(game,victim,roll=Math.random){
  if(!victim?.species||victim.catchOwner||victim.merchant||victim.player||victim.hp>0||victim.immortal)return []
  const drops=[],run=game.run
  const instance=run?.members.has(game.hero.id)&&run.monsters.includes(victim)?run.d.index:null
  if(dungeonAt(victim.x)&&instance!==dungeonAt(victim.x).index)return []
  const grade=instance===5?5:instance===8?6:victim.z<=-800?4:victim.z<=-500?3:victim.z<=-220?2:victim.z<=-45?1:0
  if(!/golem|skeleton|ghost|spirit|construct/i.test(victim.species))drops.push('hide'+grade)
  if(/spider/i.test(victim.species+' '+victim.form)&&roll()<.25)drops.push('venom')
  if(instance===5||instance===8)drops.push('fragment'+grade)
  if(instance!==null&&run.d===dungeonAt(victim.x)&&dungeonAt(game.hero.x)===run.d){
    const core=encounterCores.find(([index,kind,name])=>index===instance&&kind===victim.kind&&name===victim.name)
    if(core)drops.push(core[3])
  }
  if(victim.boss){
    if(instance===null&&victim.boss==='dragon'&&victim.name==='Vesper, the Last Dragon')drops.push('core0')
    if(instance===null&&victim.boss==='titan'&&victim.name==='Faultline Titan')drops.push('core4')
  }
  return drops
}
