// Creature names are exact keys. A region prefix never grants plate protection.
// Resistance per Defence skill, ordered slash, stab, crush, ranged, magic.
const profiles={
  hide:[.05,1.1,1.5,1.05,1.6], shell:[1.5,.05,1.1,1.45,1.8],
  scales:[1.8,.1,1.4,1.85,1.6], stone:[3.2,5.5,.03,5,4],
  plate:[2,1.6,.65,1.8,.04], cloth:[1.05,.9,1.2,.02,3.2],
  spirit:[3.3,3.6,3.8,2.3,.03]
}
const openings={stone:['crush',50],hide:['slash',15],scales:['stab',25],shell:['stab',20]}
const families=new Map()
function define(family,element,percent,bolts,names){
  const [type,bonus]=openings[family]||['',0]
  const profile={family,element,percent,bolts,type,bonus}
  for(const name of names)families.set(name,profile)
}
define("stone","",0,false,
  ["Abyssal sentinel","Amber golem","Amber golem Captain","Ashen golem","Ashen golem Captain","Bark guards","Basalt Golem","Basalt Golem Captain","Basalt Knuckle","Bone Guard","Bone Guard Captain","Construct","Duskhorn","Duskhorn Guard","Faultline Titan","Frost golem","Frost golem Captain","Glacier Golem","Glacier Golem Captain","Ironbound golem","Ironpine golem","Ironpine golem Captain","M2 Silent Judge","M3 Glass Herald","Marshal Venn","Redcliff golem","Redcliff golem Captain","Sentinel","Shardlings","Shardlings echo","Slate brute","Stamp beetle","The Ice Mason","The Last Engineer","The Rampart Breaker"])
define("hide","",0,false,
  ["Amber wolf","Ash jackals","Ashen wolf","Ashen wolf Captain","Balance hound","Cinderlings","Crank hound","Featherfang","Hollow Howl","Ironpine wolf","Ironpine wolf Captain","Kaia Moonclaw","Nettle wolves","Night stalker","Nyra Moonclaw","Pine sentries","Redcliff wolf","Redcliff wolf Captain","Rift hounds","Selene Moonclaw","Thornjaw","Void stalker"])
define("scales","",0,false,
  ["Amethyst Hydra","Elder Rift Wyrm","Vesper, the Last Dragon","Wyrm larva"])
define("scales","Frost",75,true,
  ["Ember Hatchling","Rune drakes"])
define("scales","Storm",45,true,
  ["Twin Azure Drake"])
define("shell","",0,false,
  ["Bone mite","Candle rat","Cell rats","Chalk crawler","Cinderweb","Coal mites","Gear rat","Lamp leech","Lava Spider","Lava spider","Lava spider Captain","M2 Brass Widow","Oil grub","Ore cricket","Poison spider","Poison spider Captain","Sap widow","Shadow spider","Shadow spider Captain"])
define("shell","",0,true,
  ["Amber boar","Amber boar Captain","Ashen boar","Ashen boar Captain","Flinttusk","Frost boar","Ironpine boar","Ironpine boar Captain","Redcliff boar"])
define("hide","Frost",75,false,
  ["Cinder Hound","Cinder dogs","Ember husks","Hellhounds","M1 Coalmaw","Magma Giant","Magma Giant Captain","Sun Giant","Sun Giant Captain"])
define("cloth","",0,false,
  ["Bell thief","Blind clerk","Bolt crews","Bond archer","Briar Archer","Briar Archer Guard","Briar scouts","Chain Mage","Choir Matriarch","Crypt Mage","Crypt Mage Captain","Echo archers","Ember Mage","Gloom archer","Hollow scouts","Hollow seer","Ice Mage","Ice Mage Captain","Kennel scouts","Kiln adepts","M1 Cantor Iri","M2 Captain Vey","M3 Red Bishop","Mill thieves","Oath mages","Pale hunter","Pay escort","Prism watchers","Prison Ice Mage","Revenue scouts","Rivet thrower","Scavenger","Seal thieves","The Auditor","The Bell Archer","The Bell Archer Guard","The Last Juror","Thorn Archer","Thorn Archer Captain","Veil archers","Wick slinger"])
define("plate","",0,false,
  ["Cinder magistrate","Court duelists","Echo knight","Foreman","Grave Lantern Guard","Keeper","Lock keepers","Lock wardens","M1 Gaoler Tarn","Prism Warden","Sunspire Knight","Worker"])
define("shell","Storm",45,true,
  ["Rainfang","Rainfang Guard"])
define("hide","Fire",50,false,
  ["Frost Hound","Frost wolf","M1 Rimehorn"])
define("spirit","",0,false,
  ["Echo wisps","Grave Lantern"])
define("hide","Earth",40,false,
  ["The Thunder Shepherd"])
define("plate","Earth",40,false,
  ["The Thunder Shepherd Guard"])
define("hide","Fire",75,false,
  ["Frost Giant","Glacier giants","Ice Giant","Ice Giant Captain","Whiteout"])
define("plate","",0,true,
  ["Barracks relief","Iron wardens","Rust diver","Skyhold Warden","Vault guards"])
define("shell","Fire",50,false,
  ["Ice Spider","Ice spiders"])
define("scales","Fire",50,false,
  ["Ice Dragon","Ice Dragon Captain","Ice dragons","M2 Pale Wyrm"])
define("scales","Frost",75,false,
  ["Crown of Cinders","Fire Dragon","Fire Dragon Captain"])
define("hide","Fire",25,false,
  ["Briar kits","Rootback","The Hollow Stag"])
define("spirit","Fire",25,false,
  ["Choir shades","Ink wraith","Shade","The Eclipse"])
define("stone","Earth",40,false,
  ["Slag trolls"])
define("plate","Frost",75,false,
  ["Kilnmaster Orr","M4 Ash Regent","Pyre knights"])
define("stone","",0,true,
  ["Coin mimics","Thorn beetles"])
define("plate","Fire",25,false,
  ["Thornwarden"])
define("spirit","Storm",45,false,
  ["Drowned ushers"])
define("hide","Storm",45,false,
  ["Mill eels","Reed eels"])
define("plate","Storm",45,false,
  ["Sluice Keeper"])
define("scales","Storm",45,false,
  ["Foam vipers"])
define("stone","Fire",50,false,
  ["Frost skeletons"])
const fallback={golem:'Construct',spider:'Poison spider',wyrm:'Amethyst Hydra',wolf:'Ironpine wolf'}
// Low-level weapons often lose the entire opening to integer rounding.
// Keep these advantages local to the named mine camps, including respawns.
const mineOpenings=new Map([
  ['Ore cricket',3],['Oil grub',3],['Chalk crawler',4],['Crank hound',4]
].map(([name,floor])=>[name,{...families.get(name),floor}]))
export function creatureProfile(name,form,mineSlot){
  if(mineSlot&&mineOpenings.has(name))return mineOpenings.get(name)
  return families.get(name)??families.get(fallback[form]||'Ironpine wolf')
}
export function weaknessText(p){
  return [p.type&&(p.floor?p.type:p.type+' +'+p.bonus+'%'),p.element&&p.element+' +'+p.percent+'%',p.bolts&&'bolts +25%'].filter(Boolean).join(' · ')
}
// Training prey last longer per pull. Guards and dragons put pressure on
// supplies. Ordinary farm targets are faster to kill for their ingredients.
export function fieldHealth(level,{training=false,heavy=false,dragon=false}={}){
  if(training)return Math.max(20,10+2*level)
  if(dragon)return 15+level*2
  return Math.ceil(heavy?8+level*1.28:5+level*.88)
}
// A species can be a shared model rig, especially underground. Select the
// physical attack by its weapon or anatomy, never by the player's armour.
const puncture=new Set(['spider','boar','coinMimic'])
const cutting=new Set(['wolf','ashJackal','knight'])
export function monsterMeleeType(a,technique=false){
  if(technique){
    switch(a.card?.action){
      case 'Shield drive':case 'Ice pound':case 'Chain sweep':case 'Stamp':return 'crush'
      case 'Horn drive':case 'Long thrust':case 'Root nip':case 'Gnaw':case 'Snap shut':return 'stab'
      case 'Tail rake':case 'Hook snag':return 'slash'
    }
  }
  if(puncture.has(a.form)||a.card?.action==='Long thrust'||
    /\brats?\b|spider|\bmites?\b|beetle|mimic|leech|widow|\bstag\b|tusk|horn\b|larva/i.test(a.name))return 'stab'
  if(cutting.has(a.form)||
    /wolf|wolves|jackal|hound|cinder dogs|knight|duelist|thief|thieves|stalker|scavenger|\beels?\b/i.test(a.name))return 'slash'
  return 'crush'
}
export function creatureArmor(name,form,skill){
  const {family}=creatureProfile(name,form)
  const [slash,stab,crush,ranged,magic]=profiles[family].map(x=>Math.round(x*skill))
  return {stab,slash,crush,ranged,magic}
}
