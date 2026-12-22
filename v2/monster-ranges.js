// Distances in tiles from the closest occupied edge. Detection is local tuning.
// Reference families: OSRS Waterfiend (4), Skeletal Wyvern (5/6), Wyrm (6),
// shortbow (7), longbow (10), Jad (15). Exact analogues do not exist for all packs.
const profiles=new Map()
function group(style,attack,detect,names){
  const profile=Object.freeze({style,attack,detect})
  for(const name of names.split('|'))profiles.set(name,profile)
}
group('melee',1,6,'Kennel scouts|Lock wardens|Barracks relief')
group('magic',6,6,'Prism watchers')
group('ranged',4,6,'Revenue scouts|Pay escort')
group('melee',1,3,'Coin mimics|Cell rats|Briar kits')
group('melee',1,4,'Coal mites|Thorn beetles|Amber boar|Poison spider|Shardlings')
group('melee',1,5,'Ice spiders|Lava spider|Ironpine boar|Reed eels|Mill thieves|Amber wolf')
group('melee',1,6,'Bone Guard|Shadow spider|Redcliff boar|Ash jackals|Bark guards|Cinder dogs|Ironpine wolf|Amber golem')
group('melee',1,7,'Ironbound golem|Ashen boar|Redcliff wolf|Ironpine golem|Hollow scouts|Lock keepers|Nettle wolves|Pine sentries|Ember husks')
group('melee',1,8,'Frost boar|Redcliff golem|Ashen wolf|Sun Giant|Rift hounds|Vault guards|Iron wardens|Drowned ushers|Court duelists|Pyre knights')
group('melee',1,9,'Frost wolf|Ashen golem|Frost Giant|Glacier giants|Hellhounds|Void stalker')
group('melee',1,10,'Frost golem|Abyssal sentinel|Cinder magistrate|M1 Gaoler Tarn|M1 Rimehorn|M1 Coalmaw')
group('melee',1,11,'M2 Silent Judge|M4 Ash Regent|Marshal Venn')
group('ranged',4,6,'Seal thieves|Foam vipers')
group('ranged',5,8,'Briar scouts|Slag trolls')
group('ranged',7,9,'Thorn Archer|Echo archers|Bolt crews')
group('ranged',8,10,'Veil archers|M2 Captain Vey|M2 Brass Widow')
group('magic',4,6,'Echo wisps|Mill eels|Cinderlings')
group('magic',5,7,'Choir shades|Kiln adepts|Frost skeletons')
group('magic',6,8,'Crypt Mage|Oath mages|Ember Mage|Ice Mage')
group('magic',6,9,'Ice dragons|Rune drakes|Elder Rift Wyrm|M2 Pale Wyrm')
group('magic',8,10,'M3 Glass Herald|M1 Cantor Iri|M3 Red Bishop')
group('magic',10,12,'Choir Matriarch|The Last Juror|Crown of Cinders')
group('magic',10,10,'binder|iceMage')
group('magic',6,9,'fireDragon|iceDragon|wyrm')
group('melee',1,4,'spider|boar|coinMimic')
group('melee',1,6,'wolf|skeleton|ashJackal')
group('melee',1,7,'golem|guard|troll')
group('melee',1,8,'giant|iceGiant|knight|vaultGuard')
group('magic',6,8,'oathMage')
group('ranged',4,6,'sealThief')
// World boss attack means maximum warning lock distance, not blast radius.
group('boss',10,8,'Skyhold Warden')
group('boss',10,9,'Nyra Moonclaw|Kaia Moonclaw')
group('boss',10,10,'Faultline Titan|Selene Moonclaw')
group('boss',15,11,'Ember Hatchling')
group('boss',15,13,'Twin Azure Drake')
group('boss',15,15,'Amethyst Hydra|Vesper, the Last Dragon')
group('melee',1,4,'Brook spider|Lava Spider')
group('melee',1,5,'Ice Spider|Marsh spider')
group('melee',1,6,'Reef spider')
group('melee',1,7,'Abyss spider')
group('melee',1,8,'Glacial spider|Sunspire Knight|Ice Giant')
group('melee',1,9,'Cinder Hound|Frost Hound|Magma Giant|Glacier Golem|Basalt Golem')
group('ranged',7,9,'Briar Archer')
group('ranged',8,10,'The Bell Archer')
group('magic',6,9,'Ice Dragon|Fire Dragon')
group('melee',1,6,'Cinderweb|Flinttusk|Duskhorn')
group('melee',1,7,'Thornjaw|Rainfang|Featherfang|Hollow Howl')
group('melee',1,8,'Basalt Knuckle|Grave Lantern|The Ice Mason|Whiteout')
group('melee',1,9,'The Rampart Breaker|The Thunder Shepherd')
for(const [name,p] of [...profiles]){
  if(p.style==='boss')continue
  for(const title of [' Captain',' Guard'])if(!profiles.has(name+title))
    profiles.set(name+title,{...p,detect:Math.min(13,p.detect+1)})
}
export const hasMonsterProfile=name=>profiles.has(name)
const defaults={magic:{attack:6,detect:8},ranged:{attack:7,detect:9},melee:{attack:1,detect:6}}
export function monsterProfile(a){
  if(a.card)return a.card
  if(a.wardIndex!=null)return profiles.get('binder')
  const p=profiles.get(a.name)??profiles.get(a.form)??profiles.get(a.species)
  return p??defaults[a.style]??defaults.melee
}
export function monsterDetect(a){
  return monsterProfile(a).detect
}
export function monsterReach(a){
  if(a.style==='melee')return 1
  const p=monsterProfile(a)
  return p.style===a.style?p.attack:defaults[a.style]?.attack??1
}
export function configurePackAttack(a){
  const p=profiles.get(a.name)
  if(!p||p.style==='boss')return
  a.style=p.style
  if(p.style==='magic')a.spell=/Ice|Frost|Pale|Choir/.test(a.name)?'frost':/Cinder|Kiln|Rune drakes/.test(a.name)?'flame':'spark'
}
