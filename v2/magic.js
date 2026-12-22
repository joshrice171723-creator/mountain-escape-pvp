function spell(name,level,runes,damage,desc,effects={}){
  const [rune,fireRune,voidRune]=runes
  const cost={rune}
  if(fireRune)cost.fireRune=fireRune
  if(voidRune)cost.voidRune=voidRune
  return {name,level,cost,damage,desc,...effects}
}
export const extraSpells={
  balm:spell('Balm',1,[2],0,'Restore up to 2 health without changing autocast.',{instant:'heal',heal:2}),
  townStep:spell('Alderwatch',3,[3],0,'Travel to Alderwatch Inn outside combat.',{instant:'teleport',destination:'town',xp:1}),
  gust:spell('Gale lash',4,[4],5,'Strike with a cutting gust of wind.'),
  mend:spell('Mend',7,[3,0,2],0,'Instantly restore up to 4 health.',{instant:'heal',heal:4}),
  arenaStep:spell('Dueling Grounds',10,[4,2],0,'Travel to the safe approach outside the dueling ring.',{instant:'teleport',destination:'arena',xp:2}),
  venom:spell('Venom thorn',12,[4,1,2],7,'Poison your target for 12 seconds.',{poison:12}),
  quake:spell('Earthbreaker',18,[5,3,1],17,'Shatter the ground beneath one foe.'),
  mineStep:spell('Emberpost',21,[5,3,2],0,'Travel to Emberpost Inn on the safe side of the mine.',{instant:'teleport',destination:'mine',xp:5}),
  recall:spell('Homeward',25,[6,1,4],0,'Return to your bound home outside combat.',{instant:'teleport',xp:5}),
  glacier:spell('Glacier',30,[6,2,4],14,'Freeze movement for 3 seconds unless immune.',{freeze:3}),
  weaken:spell('Enervate',42,[6,3,5],16,'Reduce enemy attack power by 25% for 10 seconds.',{weaken:10}),
  storm:spell('Thunderhead',50,[8,4,4],27,'Call down a bolt of lightning.'),
  restore:spell('Renewal',62,[8,3,7],0,'Instantly restore up to 12 health.',{instant:'heal',heal:12}),
  blight:spell('Blight',70,[8,4,7],23,'Poison your target for 24 seconds.',{poison:24}),
  permafrost:spell('Permafrost',78,[10,3,8],26,'Stand still for two ticks, then freeze movement for 5 seconds unless immune.',{freeze:5,castTicks:2}),
  eruption:spell('Eruption',90,[8,10,6],45,'Blast one enemy with molten stone.'),
  tempest:spell('Skyfall',99,[13,8,8],52,'Unleash a storm of ice, fire and lightning.')
}
const potions={
  energyPotion:['Energy draught','t',null,'Restore up to 60 run energy.'],
  antidote:['Antidote','a',null,'Cure active poison.']
}
// One minute of remaining time represents one live skill point. A fresh
// dose sets a ceiling, so a cheaper tonic cannot stack on a strong dose.
const boosts={
  attack:[[3,10],[4,12],[5,15]],strength:[[3,10],[4,12],[5,15]],defence:[[3,10],[4,12],[5,15]],
  ranged:[[2,6],[3,8],[4,10]],magic:[[2,0],[3,0],[4,0]]
}
export function tonicPoints(skill,level,size=2){
  const [flat,percent]=boosts[skill][size]
  return flat+Math.floor(Math.min(99,Math.max(1,level))*percent/100)
}
export function boostPoints(actor,key){
  const seconds=actor?.boosts?.[key]
  return Number.isFinite(seconds)?Math.max(0,Math.ceil((seconds-1e-8)/60)):0
}
export function restoreTonics(hero,source,levels){
  const timers={}
  for(const skill of Object.keys(boosts)){
    const seconds=source.boosts?.[skill]
    const cap=source.tonicRules===1?tonicPoints(skill,levels[skill]):5
    if(Number.isFinite(seconds)&&seconds>0)timers[skill]=Math.min(cap*60,seconds)
  }
  hero.boosts=timers
  hero.tonicRules=1
}
for(const [skill,tint] of Object.entries({attack:'r',strength:'g',defence:'b',magic:'p',ranged:'v'})){
  for(const [i,size] of ['Small','Medium','Large'].entries()){
    const id=skill+'Potion'+(i===0?'':size)
    const [flat,percent]=boosts[skill][i]
    const increase=flat+(percent?' plus '+percent+'% of your level up to 99':'')
    potions[id]=[size+' '+skill+' tonic',tint,skill,
      'Boost '+skill+' by '+increase+'. Lose one point per minute. Does not unlock equipment.',i]
  }
}
export function registerPotions(item){
  for(const [id,[name,tint,skill,desc,size]] of Object.entries(potions)){
    item(id,name,skill?64*(size+1):32,'potion','potion:'+tint,
      desc,
      1,null,{},{requirement:null,tonicSkill:skill,tonicSize:size})
  }
}
export function drinkPotion(game,index){
  const id=game.bag[index],hero=game.hero
  if(!Object.hasOwn(potions,id)||hero.hp<=0||hero.potionCd>0)return false
  if(Number.isInteger(game.worldTick)&&game.quickMealTick===game.worldTick)return false
  const [name,,skill,,size]=potions[id]
  if(skill){
    const seconds=60*tonicPoints(skill,game.levels[skill],size)
    hero.boosts??={}
    if(hero.boosts[skill]>=seconds-1e-8){game.log('That tonic cannot improve your current boost.');return false}
    hero.tonicRules=1
    hero.boosts[skill]=seconds
  }else if(id==='energyPotion'){
    if(game.energy>=100){game.log('Run energy is full.');return false}
    game.energy=Math.min(100,game.energy+60)
  }else{
    if(!(hero.poison>0)){game.log('You are free of poison.');return false}
    hero.poison=0
  }
  game.bag.splice(index,1)
  hero.potionCd=1.8
  game.potionTick=game.worldTick
  game.log('You drink the '+name.toLowerCase()+'.')
  return true
}
