import {baseItemId} from './gear-instances.js'
import {specialistBooks} from './specialist-pages.js'
export {collectionBonuses} from './apex-gear.js'
import {registerShields,registerApex,registerCollections,specialistStock} from './apex-gear.js'
const pairs=[
  {
    role:'Tank', tint:'b', bonus:'Take 10% less damage from combat hits.',
    weapon:['bastionHammer','Bastion hammer','hammer','hitpoints',110,25,3.6],
    armor:['bastionPlate','Bastion plate','plate','defence',62]
  },
  {
    role:'DPS', tint:'r', bonus:'Deal 10% more melee hit damage.',
    weapon:['greatSwordRuin','Greatsword of Ruin','greatSword','attack',108,35,3.6],
    armor:['chainRuin','Chain of Ruin','chain','strength',50]
  },
  {
    role:'Healer', tint:'c', bonus:'Restore 35% more health with healing spells.',
    weapon:['solaceStaff','Solace staff','staff','magic',76,36,3],
    armor:['solaceVest','Solace vest','armor','prayer',50]
  }
]

export const endgameStock=pairs.flatMap(({role,weapon,armor})=>[
  {id:weapon[0],price:18000,role},
  {id:armor[0],price:14000,role}
])

endgameStock.push(...specialistStock,...specialistBooks)

export function registerEndgame(item,items){
  registerApex(item,items)
  registerCollections(item,items)
  for(const {id,name,gates,price} of specialistBooks){
    const [[skill,level]]=Object.entries(gates)
    const needs=Object.entries(gates).map(([key,n])=>key+' '+n).join(' + ')
    item(id,name,price,'shield','scroll','Off-hand book. Requires '+needs+'. Open Masteries to view actions.',13,null,{},
      {book:true,page:name,requirement:{skill,level,pvp:true,gates}})
  }
  registerShields(items)
  for(const {tint,bonus,weapon,armor} of pairs){
    const [id,name,icon,skill,Power,Accuracy,seconds]=weapon
    const [body,label,art,required,Defence]=armor
    const magic=skill==='magic'
    const flags=skill=>({requirement:{skill,level:105,pvp:true}})
    const description=partner=>'Entry pair. Equip with '+partner+'. '+bonus
    item(id,name,18000,'weapon',icon+':'+tint,description(label),13,magic?'magic':'melee',
      {Power,Accuracy,Range:magic?26:1.8,'Seconds per hit':seconds},
      {...flags(skill),twoHanded:!magic,...(magic?{baseInterval:seconds}:{})})
    item(body,label,14000,'armor',art+':'+tint,description(name),13,null,{Defence},flags(required))
  }
}

export function endgamePair(actor){
  if(actor?.inactive?.includes('weapon')||actor?.inactive?.includes('armor'))return null
  const gear=actor?.equipped
  return pairs.find(({weapon,armor})=>baseItemId(gear?.weapon)===weapon[0]&&baseItemId(gear?.armor)===armor[0])?.role??null
}
