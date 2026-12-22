import {pvpLevel} from './pvp-zones.js'
import {pilotResident} from './pilot-roster.js'

export const HABITATS={
  scrub:{element:'Sun',prefix:'Amber',tint:0xe8b669},
  pine:{element:'Woodland',prefix:'Ironpine',tint:0x91af83},
  clay:{element:'Fire',prefix:'Redcliff',tint:0xd7714d},
  moor:{element:'Shadow',prefix:'Ashen',tint:0xb591ce},
  fire:{element:'Fire',prefix:'Cinder',tint:0xff7336},
  frost:{element:'Frost',prefix:'Frost',tint:0x9bd9f5}
}

// Each row covers five wilderness levels, west first and east second.
const areas=[
  ['Briar Vale','wolf spider golem'],['Tusk Run','wolf spider boar'],
  ['Thornwood','wolf boar skeleton'],['Copper Rise','spider boar golem'],
  ['Stoneford','wolf boar golem'],['Widow Glen','wolf spider skeleton'],
  ['Bone Hollow','spider boar skeleton'],['Flint Ridge','wolf spider giant'],
  ['Old Cairns','wolf skeleton golem'],['Crag Pass','spider boar giant'],
  ['Dusk Fen','spider skeleton giant'],['Broken Tor','boar skeleton golem'],
  ['Iron Reach','wolf boar giant'],['Cinder Gulch','spider skeleton golem'],
  ['Grave March','boar skeleton giant'],['High Scar','wolf golem giant'],
  ['Pale Watch','spider golem giant'],['Cold Barrow','wolf skeleton giant'],
  ['Icefall','skeleton golem giant'],['Rime Peaks','boar golem giant'],
  ['Frozen Reach','wolf skeleton giant'],['Glass Valley','wolf golem spider'],
  ['Glacier Fields','giant golem wolf'],['Icefall Shelf','wolf spider skeleton'],
  ['Ash Plain','wolf skeleton giant'],['Cinder Basin','spider giant golem'],
  ['Bone Fields','skeleton golem wolf'],['Ember Gate','wolf spider giant']
].map(([name,list],i)=>{
  const min=1+5*Math.floor(i/2)
  return {name,forms:list.split(' '),min,max:min+4,side:i%2?'East':'West'}
})

export function huntingArea(x,z){
  const row=Math.floor((Math.max(1,pvpLevel(z))-1)/5)
  return areas[row*2+Number(x>=0)]
}

export function spiderType(biome){
  return biome==='clay'||biome==='fire'?'lava':biome==='moor'||biome==='frost'?'shadow':'poison'
}

export function spiderName(biome){
  const type=spiderType(biome)
  return type[0].toUpperCase()+type.slice(1)+' spider'
}

export function localModel(form,biome){
  if(form==='skeleton')return biome==='pine'?'thornarcher':biome==='moor'||biome==='frost'?'cryptmage':'boneguard'
  if(form==='giant')return biome==='frost'?'frostgiant':'sungiant'
}

export function inhabitant(home,biome,index){
  const {prefix,tint}=HABITATS[biome]
  const {forms}=huntingArea(home.x,home.z)
  const resident=pilotResident(home)
  const form=resident?.slot??forms[index%forms.length]
  const species=['boar','giant','golem'].includes(form)?'golem':'wolf'
  const title={thornarcher:'Thorn Archer',cryptmage:'Crypt Mage',boneguard:'Bone Guard',frostgiant:'Frost Giant',sungiant:'Sun Giant'}[localModel(form,biome)]
  const beast={biome,form,tint,species,name:form==='spider'?spiderName(biome):title||prefix+' '+form}
  if(resident?.type==='regular')Object.assign(beast,{pilotId:resident.id,pilotCamp:resident.camp})
  return beast
}

// Keep camp IDs and geometry. Each northern district has one dragon nest.
export function northernForm(form,z,index){
  if(z> -896)return form
  if(index===5)return 'iceDragon'
  if(index===0)return 'skeleton'
  if(index===3)return 'giant'
  return form
}
