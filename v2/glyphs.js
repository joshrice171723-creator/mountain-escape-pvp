import {PACK_SIZE} from './pack-size.js'
const glyphs=[
  ['Glacier','Root within 2 units, for 1 second less.'],
  ['Chain light','Heal one extra ally for 15% less per target.'],
  ['Fireball','Spread 10% of the hit over 4 seconds.'],
  ['Bash','Push 1 extra unit without impact damage.'],
  ['Sanctuary','Extend radius by 2 units. Heal 20% less.'],
  ['Meteor','Strike three times at 30% each.'],
  ['Rear cut','Bleed for 10% of the hit over 3 seconds.'],
  ['Eagle Eye','Hit one extra target for 40%.'],
  ['Ward','Pay 3% maximum health for 5 extra shield points per 100 ally health.'],
  ['Bolt','Gain 15% damage for 25% more runes.']
]
export function glyphLoadout(saved){
  if(!Array.isArray(saved))return []
  return [...new Set(saved.filter(id=>typeof id==='string'&&/^glyph[0-9]$/.test(id)))].slice(0,3)
}
export function hasGlyph(actor,index){
  return actor?.glyphs?.includes('glyph'+index)??false
}
export function glyphOptions(game){
  return glyphs.map(([name,description],index)=>{
    const id='glyph'+index
    return {id,name,description,active:hasGlyph(game.hero,index),owned:game.bag.includes(id)}
  })
}
export function assignGlyph(g,id){
  const a=g.hero
  if(typeof id!=='string'||!/^glyph[0-9]$/.test(id)||!a.hp||a.dead||g.inDuel()||g.combatTimer>0||
    g.shortcut||g.social?.trade?.status==='open')return false
  const loadout=glyphLoadout(a.glyphs),index=loadout.indexOf(id)
  if(index>=0){
    if(g.usedSlots(g.bag)>=PACK_SIZE||g.bag.length>=10000)return false
    loadout.splice(index,1)
    g.bag.push(id)
  }else{
    const slot=g.bag.indexOf(id)
    if(slot<0||loadout.length>=3)return false
    g.bag.splice(slot,1)
    loadout.push(id)
  }
  a.glyphs=loadout
  return true
}
