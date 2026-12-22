import {Color} from 'three'
import {gearPalette} from './gear-colors.js'

// Presentation-only finishes. Item icon stems still select the original combat rules.
const themes={
  iron:[0x7f8794,0xb56942,3],steel:[0x9ebaca,0xc89656,4],
  blacksteel:[0x363746,0xc1c4ca,3],mithril:[0x386abd,0xa1eaff,5],
  adamant:[0x327762,0xd3bd73,4],runic:[0x7046aa,0xdcabee,6],
  obsidian:[0x432e49,0xff8f96,3],dragonsteel:[0xb42a3d,0xf4b545,4],
  abyssal:[0x14566c,0x54f6ce,3],infernal:[0x462f32,0xff802c,5],
  celestial:[0x9aa8e4,0xffe9bc,6],ancient:[0xac7441,0x88dfdc,4],
  pyre:[0x82373b,0xebac50,5],etched:[0x415d78,0xb0def2,4],
  echo:[0x4d3a67,0xb18adf,3],cinderbound:[0x622e35,0xff9843,5],
  warden:[0x406378,0x9bdce3,3],juror:[0x735153,0xe3be8a,4],
  regent:[0x692d40,0xe6aa57,5],vaultkeeper:[0x393442,0xf0bf66,4],
  solace:[0x99bcc7,0xffdc90,6],titan:[0x734e40,0xf9ac56,3],
  guardian:[0x295676,0xd1dfe7,4],templar:[0xb6a288,0xda4841,4],
  assassin:[0x393049,0xa65499,3],deadeye:[0x466752,0xe2b45b,5],
  archmage:[0x4548a7,0x8dcfff,7],oracle:[0x7474a2,0xf2e3ac,6],
  bloodforged:[0x791f2c,0xff734e,5]
}
// Local dyes keep the cloth and cured hide recognisable at each crafting tier.
// Entries are robe fabric, leather, and the shared regional thread colour.
const regionalDyes={
  valley:[0x65458d,0x995e39,0xe4b877],thicket:[0x285752,0x665334,0xb6d676],
  highland:[0x454e88,0x985038,0xffc675],ridge:[0x663558,0x513942,0xdc9770],
  glacial:[0x33698a,0x415771,0xb5eefe],crystal:[0x8050ac,0x654074,0xf6c2ff],
  caldera:[0x802d42,0x53282b,0xff984c]
}
// Only pieces previously sharing the same wearable art override a family.
const namedDyes=new Map([
  ['rimehorn crown',[0x467893,0xb5f6ff,6]],
  ['coalmaw helm',[0x3a3037,0xff8341,3]],
  ['crown of embers',[0x9f3523,0xffd46d,5]],
  ['bark bracer',[0x603b2c,0xbed980,4]],
  ['aegis',[0x284e89,0xffce6a,6]],
  ['arcane shield',[0x693db1,0xf0a7ff,7]],
  ['dragon shield',[0x9b2634,0xffa547,3]],
  ['glacial shield',[0x4187a5,0xcaffff,5]],
  ['marshal\u2019s standard',[0x344972,0xf3c168,4]],
  ['the last juror mantle',[0x763e42,0xffda87,4]],
  ['choir matriarch mantle',[0x54429a,0xfff0c7,6]],
  ['crown of cinders mantle',[0x9e3126,0xff8737,5]],
  ['pale mantle',[0xb7c4d1,0xf1efff,4]],
  ['astral codex',[0x4744a4,0x91edff,6]],
  ['blood grimoire',[0x8e1535,0xff7580,3]],
  ['book of cataclysm',[0x562934,0xff812d,5]],
  ['divine revelation',[0xd6bd7b,0xfff3b3,7]],
  ['eternity',[0x3d2569,0xbf9bff,8]],
  ['glacial codex',[0x327399,0xaff5ff,6]],
  ['judgment scripture',[0x533126,0xffc76b,4]],
  ['martyr testament',[0x993e35,0xffdb91,4]],
  ['purity',[0xacc1cf,0xffffff,5]],
  ['restoration',[0x286c62,0xadffcc,5]],
  ['sanctuary',[0x3f5984,0xffd982,4]],
  ['scripture of life',[0x547a3d,0xffefa9,6]],
  ['shadow tome',[0x352345,0xd98bfc,3]],
  ['stormcaller',[0x284790,0x95cbff,7]],
  ['tome of binding',[0x75523b,0xffc648,8]],
  ['tome of embers',[0xae3f24,0xffad3d,5]],
  ['iri\u2019s hymnal',[0x637bb4,0x91e5ff,6]],
  ['ashbound spellbook',[0x803632,0xff9752,5]],
  ['silent gavel',[0x465065,0xd1e9ff,4]],
  ['magistrate\u2019s warhammer',[0x8a342b,0xfcd574,4]],
  ['choir staff',[0x7858a4,0xf3dbff,5]],
  ['red crozier',[0xa32336,0xffc34c,3]],
  ['eternal light',[0xe2c773,0xfff8ca,6]],
  ['cataclysm staff',[0x8e341c,0xff8e36,3]],
  ['frostweaver',[0x3b8dc0,0xb0ffff,6]],
  ['divine conduit',[0x796acb,0xffecad,5]],
  ['worldbreaker',[0x6b534a,0xffad49,4]],
  ['bloodbound scythe',[0x902139,0xff7791,3]]
])
const finishes=new WeakMap()
const tone=(color,lift)=>new Color(color).multiplyScalar(lift).getHex()
export function armorFinish(item){
  if(finishes.has(item))return finishes.get(item)
  const name=item.name.toLowerCase().split(/ \+\d| \[/)[0],family=name.split(' ')[0].replace(/[\u2019']s$/,'')
  const [shape]=item.icon.split(':')
  const cloth=/\brobes?\b/.test(name),hide=/leather body|vest/.test(name)
  const veteran=name.includes(' veteran '),specialist=veteran||name.includes(' entry ')
  const colors=gearPalette(item.icon)
  const named=namedDyes.get(name)
  const dye=!named&&(cloth||hide||shape==='cape'||shape==='scroll')&&regionalDyes[family]
  const [face,trim,points]=dye?[dye[hide?1:0],dye[2],4]:named??themes[family]??[colors[2],colors[3],4]
  const middle=hide&&!dye?new Color(0x925638).lerp(new Color(face),.22).getHex():face
  const base=veteran?tone(middle,.7):middle
  // Distinguish folded cloth, burnished leather and cut metal at field scale.
  const plain=['iron','steel','blacksteel'].includes(family)
  const rim=cloth?0xd7d2d8:hide?0xffb568:plain?0xe0f2ff:0xfff5e1
  const polish=cloth?.075:hide?.18:plain?.52:.34
  const highlight=new Color(base).lerp(new Color(rim),polish).getHex()
  const palette=[tone(base,cloth?.21:.115),tone(base,cloth?.57:hide?.38:.34),base,highlight,tone(trim,cloth?1.14:1.44)]
  const edge=veteran?0xffdc8a:tone(trim,1.53)
  const shapeKey=cloth?'robe':hide?'hide':/buckler/i.test(name)?'roundShield':name==='tower shield'?'squareShield':shape
  const finish={family,named:!!named,familyName:name,palette,trim,edge,points,veteran,specialist,shape:shapeKey,cloth,hide,
    key:[shapeKey,named?name:family,item.icon,veteran].join('/')}
  finishes.set(item,finish)
  return finish
}
