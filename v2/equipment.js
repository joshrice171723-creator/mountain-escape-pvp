import {monsterReach} from './monster-ranges.js'
import {gearData} from './gear-data.js'
export const attackReach={melee:1.8,ranged:7,magic:10}
export function weaponTiles(id,style){
  if(style==='magic')return attackReach.magic
  if(/^heavyCrossbow/.test(id))return 8
  if(/^bow\d+$/.test(id)||['cragBow','daybreakBow','horizonGreatbow'].includes(id))return 10
  return attackReach.ranged
}
// Adventurers use the same gear and stance checks as human players.
// Creature detection, boss warnings and already airborne hits are separate.
export function standardReach(actor,weapon){
  if(actor.style==='melee')return 1
  if(actor.wardIndex!=null)return attackReach.magic
  if(actor.species&&!actor.rosterId&&!actor.player)return monsterReach(actor)
  return shotTiles(actor.style,weapon,actor.stance)
}
export function shotTiles(style,weapon,stance){
  if(style==='magic')return attackReach.magic
  const base=weapon?.style===style?weapon.stats.Range:attackReach.ranged
  return Math.min(10,base+(stance==='defensive'?2:0))
}
// Named finds can trade power for accuracy, but use the same recovery clock.
const weapons = {
  melee: [
    ['galeKnife','Gale knife','knife:v',6,12,4,'Fast cuts against lightly armored foes.'],
    ['slateHammer','Slate hammer','hammer:s',26,22,6,'A heavy opening hit with a long recovery.'],
    ['giltPick','Gilt war pick','hammer:g',37,41,6,'Crush through a weak point in armor.'],
    ['riftFang','Rift fang','knife:p',34,39,4,'Quick strikes keep pressure on fleeing foes.'],
    ['sunAnvil','Sun anvil','hammer:r',90,85,6,'Commit to a crushing close-range blow.']
  ],
  ranged: [
    ['reedArc','Reed recurve','bow:v',9,18,4,'Loose arrows in quick succession.'],
    ['cragBow','Crag siege bow','bow:s',25,21,6,'A slow draw packs more force into each arrow.'],
    ['foxArc','Foxfire recurve','bow:g',30,48,4,'Accurate shots against armored foes.'],
    ['riftArc','Rift shortbow','bow:p',53,65,4,'Fast follow-up shots burn through arrows.'],
    ['daybreakBow','Daybreak warbow','bow:r',87,78,6,'A punishing first shot with a slow redraw.']
  ],
  magic: [
    ['ivyRod','Ivy spindle','staff:v',4,9,5,'A light casting focus.'],
    ['cragRod','Crag scepter','staff:s',12,8,5,'A sturdy scepter for close combat.'],
    ['foxRod','Foxfire spindle','staff:g',11,14,5,'Accurate casts help land binding spells.'],
    ['riftRod','Rift spindle','staff:p',17,19,5,'A focus for piercing magic defence.'],
    ['sunRod','Sunfall scepter','staff:r',29,17,5,'Deliver a powerful spell after each recovery.']
  ]
}
const sets = [
  // ID, name, tint, tier, level, body price, body defence, other defence, specialty
  ['basalt','Basalt','s',4,24,800,12,6],
  ['ember','Emberguard','r',5,35,1120,10,5,'Melee'],
  ['pine','Pinewatch','v',5,35,1120,10,5,'Ranged'],
  ['dusk','Duskweave','p',5,35,1120,10,5,'Magic'],
  ['dawn','Dawnsteel','g',6,60,1800,26,13]
]
export function registerEquipment(item){
  for(const [style,rows] of Object.entries(weapons)){
    rows.forEach(([id,name,icon,Power,Accuracy,ticks,desc],i)=>{
      item(id,name,[160,480,800,1280,1920][i],'weapon',icon,desc,i+2,style,{
        Power,Accuracy,Range:attackReach[style],'Seconds per hit':ticks*6/10,Level:[5,15,30,50,70][i]
      },{baseInterval:ticks*6/10,twoHanded:style==='ranged',legacyShield:['reedArc','foxArc','riftArc'].includes(id)})
    })
  }
  for(const [prefix,name,tint,tier,Level,price,body,other,style] of sets){
    for(const [slot,label,factor] of [['armor','cuirass',1],['helm','visor',.6],['shield','ward',.8]]){
      const stats={Defence:slot==='armor'?body:other,Level}
      if(style)stats[style+' power']=style==='Magic'?(slot==='armor'?2:1):slot==='armor'?5:3
      const desc=style?'Boosts '+style.toLowerCase()+' damage while worn.':'Heavy protection against all combat styles.'
      item(prefix+slot,name+' '+label,price*factor,slot,slot+':'+tint,desc,tier,null,stats)
    }
  }
}
export const MATERIALS=[
  // Preserve the original three ID suffixes for saved equipment.
  ['Iron',1,1,'s',32,'#96b1c8'],
  ['Steel',5,2,'t',150,'#10c7ed'],
  ['Blacksteel',10,4,'x',220,'#505467'],
  ['Mithril',20,5,'b',320,'#215ed4'],
  ['Adamant',30,6,'v',420,'#63c548'],
  ['Runic',40,3,'p',520,'#b14bfa'],
  ['Obsidian',50,7,'o',840,'#704569'],
  ['Dragonsteel',60,8,'r',1280,'#e62d30'],
  ['Abyssal',70,9,'d',1880,'#13998e'],
  ['Infernal',80,10,'f',2760,'#ff6621'],
  ['Celestial',90,11,'c',4080,'#a2c8ff'],
  ['Ancient',99,12,'g',6000,'#e69721']
].map(([name,level,tier,tint,cost,color])=>({name,level,tier,tint,cost,color}))

export function registerArmory(item){
  for(const [i,{name,level:Level,tier,tint,cost}] of MATERIALS.entries()){
    const price=factor=>factor===1?cost:4*Math.round(cost*factor/4)
    // Balance by material order. Legacy save IDs put Runic before Blacksteel.

    const guard=[1,2,3,4,5,7,9,11,14,17,20,24][i]
    const body=2*guard,head=guard,legs=guard
    if(tier===10)item('warhammer10','Infernal warhammer',price(1.8),'weapon','hammer:f',
      'A two-handed hammer with a molten core.',tier,'melee',
      {Power:110,Accuracy:102,Level,Range:1.8,'Seconds per hit':3.6},
      {twoHanded:true,baseInterval:3.6})
    for(const [id,label,style,factor,desc] of [
      ['sword','long sword','melee',1,'Strike at close range.'],
      ['shortBow','shortbow','ranged',1,'Rapid arrow shots. Requires both hands.'],
      ['heavyCrossbow','heavy crossbow','ranged',1.8,'Requires both hands and one bolt per shot.'],
      ['bow','longbow','ranged',1,'Consumes one arrow per shot.'],
      ['crossbow','crossbow','ranged',1.5,'Consumes one bolt per shot. A slow, accurate shot with high impact.'],
      ['staff','staff','magic',1,'Casts your selected spell using runes.'],
      ['dagger','dagger','melee',.75,'Use in either hand. Adds up to 18% damage with a one-handed melee weapon.'],
      ['shortSword','short sword','melee',1.1,'A quick, accurate one-handed sword.'],
      ['hatchet','hatchet','melee',.95,'A one-handed chopping axe.'],
      ['greataxe','battle axe','melee',1.8,'A powerful two-handed chop with reduced accuracy.'],
      ['greatSword','two-handed sword','melee',1.75,'A heavy strike that requires both hands.']
    ]){
      const [Power,Accuracy,ticks,Range,hands,type,secondaryAim]=gearData[id+tier]
      const icon=({shortBow:'bow',heavyCrossbow:'crossbow'})[id]||id
      item(id+tier,name+' '+label,price(factor),'weapon',icon+':'+tint,desc,tier,style,
        {Power,Accuracy,Level,Range,'Seconds per hit':ticks*6/10},
        {offhand:id==='dagger',twoHanded:hands===2,type,baseInterval:ticks*6/10,secondaryAim,legacyShield:id==='shortBow'})
    }
    for(const [id,label,slot,factor,Defence] of [
      ['helm','helm','helm',.7,head],
      ['shield','kite shield','shield',.8,guard],
      ['squareShield','square shield','shield',.9,guard],
      ['roundShield','round shield','shield',.7,guard],
      ['armor','mail','armor',1,body],
      ['medHelm','medium helm','helm',.55,Math.max(1,head-1)],
      ['fullHelm','full helm','helm',1,head+Math.ceil(guard*.25)],
      ['plate','chest plate','armor',1.6,body+Math.ceil(guard*.4)],
      ['chain','chain mail','armor',.9,body],
      ['legs','leg armor','legs',1.1,legs+Math.ceil(guard*.4)],
      ['cape','cape','cape',.6,Math.ceil(guard*.5)],
      ['boots','boots','boots',.5,guard],
      ['gloves','gloves','gloves',.4,guard]
    ]){
      const legacy={armor:cost+10,helm:Math.floor(cost*.7),shield:Math.floor(cost*.8)}
      const value=tier<=3 && legacy[id] || price(factor)
      const protection={plate:'Blocks blades and arrows. Weaker against crushing blows and magic.',chain:'Resists slashes and crushing blows. Easier to pierce with a stab.',medHelm:'Light headgear. Saves run energy with less physical protection.',helm:'Balanced protection and weight.',fullHelm:'Heavy face guard. Strong against blades and arrows, weak against magic.'}
      const stats={Defence,Level}
      // Offence is earned at the forge. A shield and thick plate favour defence.
      if(id==='gloves'&&Level>=10)stats['Melee power']=Math.floor(Level/10)
      if(id==='boots'&&Level>=30)stats['Melee power']=Level>=60?4:Math.floor(Level/20)
      if(id==='cape'&&Level>=20)stats['Ranged power']=Math.floor(Level/14)
      item(id+tier,name+' '+label,value,slot,id+':'+tint,protection[id]||'Makes enemy attacks less likely to land.',tier,null,stats)
    }
  }
}



