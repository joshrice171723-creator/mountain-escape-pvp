import {Game,ITEMS} from './game.js'
import {standardReach} from './equipment.js'
import {collectionBonuses} from './apex-gear.js'
import {setDescriptions} from './sets.js'
import {conditions} from './weather.js'

const wearable=new Set(['weapon','shield','helm','armor','legs','boots','gloves','cape','necklace','ring'])
const title=s=>s.charAt(0).toUpperCase()+s.slice(1)
const blocked=note=>({replaces:[],changes:[],note})

// Use the actual equip code, including private hand, ring, socket and pack checks.
// One lazy server character skips browser storage, NPC creation and client input wrappers.
let sandbox
function projection(game,id){
  const g=sandbox??=new Game({server:true,shared:true})
  const h=game.hero
  const bag=h.bag.slice()
  let index=bag.indexOf(id)
  if(index<0)index=bag.push(id)-1
  g.events.length=0
  g.hero={
    x:h.x,z:h.z,hp:h.hp,stance:h.stance,autocast:h.autocast,moving:h.moving,weaken:h.weaken,
    masteryBranch:h.masteryBranch&&{...h.masteryBranch},boosts:{...h.boosts},
    equipped:{...h.equipped},bag
  }
  for(const key of ['xp','points','pvpResetVersion','gold','testUnlock','spell'])g[key]=game[key]
  g.levels={...game.levels}
  g.skillXP={...game.skillXP}
  g.allocations=game.allocations?.slice()
  g.masteryLoadout=game.masteryLoadout?.slice()
  const weather=game.weather,bonus=game.party?.bonus
  g.combatModifiers=a=>conditions(weather,a,bonus)
  g.stats()
  return {g,index}
}

function ratings(g){
  const h=g.hero,s=g.combatStats(),j=h.jewels,c=collectionBonuses(h)
  const weapon=h.armed?ITEMS[h.equipped.weapon]:null
  const off=h.inactive?.includes('shield')?null:ITEMS[h.equipped.shield]
  return {
    Style:title(h.style),Reach:standardReach(h,weapon),Interval:s.speed,'Max hit (rank 1)':s.maxHit,
    'Food healing':(j.foodBonus||0)/100,'Max HP':h.maxHp,Defence:h.defence,Weight:h.weight+j.weight,
    Set:s.set?setDescriptions[s.set-8].split(' · ')[0]:'None',
    'Aim bonus':s.accuracyBonus+(off&&!off.offhand?off.stats.Accuracy||0:0)+j.accuracy+c.accuracy,
    'Weapon power':weapon?.stats.Power||0,'Gear power':h.gearPower,Type:title(s.type),
    'Run drain':j.runDrain,Recovery:j.energyRecovery,'Crit bonus':j.crit,'Crit damage':j.critMultiplier||0,
    'Life steal':j.leech+c.leech,'Armor bonus':(1+j.armor)*c.armor-1,'Armor pierce':j.armorIgnore||0,
    'Healing bonus':(1+j.healing)*c.healing-1,'Damage bonus':j.damage,'Heavy damage':j.heavyDamage,
    'Melee power':j.physicalPower,'All power':j.power,
    ...Object.fromEntries(Object.entries(h.resistances).map(([type,n])=>[title(type)+' def.',n]))
  }
}
const percentages=new Set(['Food healing','Run drain','Recovery','Crit bonus','Crit damage','Life steal','Armor bonus','Armor pierce','Healing bonus','Damage bonus','Heavy damage'])
function display(key,value){
  if(percentages.has(key))return (value>0?'+':'')+Number((value*100).toFixed(2))+'%'
  if(key==='Interval')return value.toFixed(1)+' s'
  if(key==='Weight')return value+' kg'
  if(key==='Reach')return value+(value===1?' tile':' tiles')
  return String(value)
}

// The ordinary Use action equips daggers in the main hand. Pass 'shield' for the off-hand button.
export function compareGear(game,id,hand){
  if(typeof id!=='string'||!Object.hasOwn(ITEMS,id))return null
  const item=ITEMS[id],h=game?.hero
  if(!wearable.has(item.slot)||item.stackable||!h?.equipped||!Array.isArray(h.bag)||!game.levels||!game.skillXP)return null
  if(hand!=null&&hand!=='weapon'&&hand!=='shield')return null
  if(hand==='shield'&&!item.offhand)return null
  if(Object.values(h.equipped).includes(id))return null
  if(!(h.hp>0))return blocked('Respawn before equipping gear.')
  const {g,index}=projection(game,id)
  const before=ratings(g),count=g.bag.length
  const inactive=g.hero.inactive?.map(slot=>g.equipped[slot])
  if(!(hand==='shield'?g.equipOffhand(index):g.use(index))){
    let reason=g.events.at(-1)?.text||'Cannot equip this item.'
    if(reason==='Too many identical gems equipped.')reason='Check gem and core limits.'
    const prefix=item.name+' requires '
    if(reason.startsWith(prefix))reason='Requires '+reason.slice(prefix.length)
    return blocked(reason)
  }
  const replaces=g.bag.slice(index,index+g.bag.length-count+1)
  const after=ratings(g),changes=[]
  const sameStyle=before.Style===after.Style
  for(const [label,a] of Object.entries(before)){
    const b=after[label]
    if(a===b||!sameStyle&&(label==='Max hit (rank 1)'||label==='Type'))continue
    const from=display(label,a),to=display(label,b)
    if(from===to)continue
    let better=null
    if(typeof a==='number'&&(sameStyle||!['Weapon power','Gear power','Aim bonus'].includes(label)))
      better=['Weight','Interval','Run drain'].includes(label)?b<a:b>a
    if(label==='Set')better=a==='None'?true:b==='None'?false:null
    changes.push({label,before:from,after:to,better})
  }
  // Check whether this piece will switch off when the current potion expires.
  g.hero.boosts={}
  const note=!g.meetsRequirement(id)?'Requires your active boost.':
    game.social?.duel?.status==='active'&&game.social.duel.unarmored?'Outside the unarmored duel.':
    item.slot==='weapon'&&item.style==='magic'?'Melee until you select a spell.':
    inactive?.some(id=>replaces.includes(id))?'Replaces inactive gear.':
    !changes.length?'No change to listed stats.':
    changes.some(c=>c.label==='Max hit (rank 1)')?'Basic hit before special effects.':''
  return {replaces,changes,note}
}
