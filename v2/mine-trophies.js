// Keep all legacy item IDs, equipment slots and material gates. These are
// sidegrades for existing builds. Values below are applied to equipped gear.
const trophies={
  // Defence, melee power, ranged power, magic power, optional jewelry effect.
  'Amber button':     [1,0,0,0,{foodBonus:4}],
  'Chitin pin':       [2,0,0,0,{armor:.02}],
  'Bark bracer':      [2,1,0,0],
  'Worn brass clasp': [1,1,0,0,{accuracy:1}],
  'Wick cord':        [1,0,2,0],
  'Resin charm':      [1,0,0,2],
  'Orchard antler':   [3,2,2,0,{runDrain:-.05}],
  'Oil gland':        [1,0,1,1,{energyRecovery:.04}],
  'Gear stud':        [2,2,0,0],
  'Chain collar':     [4,1,0,0],
  'Axle bearing':     [2,0,0,0,{runDrain:-.06}],
  'Rivet pouch':      [2,0,3,0],
  'Bell clapper':     [2,2,0,1],
  'Foreman handle':   [3,3,0,0,{heavyDamage:.04}],
  'Diver lens':       [2,0,2,2,{accuracy:2}],
  'Steam gauntlet':   [7,4,0,0],
  'Chalk eye':        [3,0,1,3],
  'Stamp die':        [4,2,1,0],
  'Ink vial':         [3,0,0,5],
  'Bond string':      [3,0,3,0,{accuracy:2}],
  'Etched plate':     [15,0,0,3],
  'Slate haft':       [4,5,0,0],
  'Clerk ring':       [4,0,0,3,{foodBonus:6}],
  'Balance tooth':    [5,2,2,2],
  'Audit seal':       [6,0,0,0,{accuracy:4,armor:.03}],
  'Ivory bead':       [6,0,0,2,{healing:.06}],
  'Lamp oil':         [4,0,2,4],
  'Pale claw':        [3,6,0,0,{crit:.01}],
  'Dusk bowstring':   [4,0,5,0],
  'Echo plate':       [24,3,0,0],
  'Shadow setting':   [4,1,0,4,{runDrain:-.04}],
  'Seer lens':        [5,0,3,5],
  'Night mantle':     [7,0,4,1],
  'Eclipse stone':    [7,4,4,4,{foodBonus:12}],
  // Dungeon trophies compete for the same slots as crafted gear. A strong
  // damage focus gives up defence, travel efficiency or healing.
  'Pine crest':       [3,0,0,0,{armor:.025}],
  'Cell key charm':   [1,0,0,2,{energyRecovery:.05}],
  'Bolt crank':       [1,0,3,0,{accuracy:1}],
  'Warden visor':     [6,0,0,0],
  'Tarn’s grip':      [3,4,0,0],
  'Marshal’s standard':[5,3,2,0],
  'Coalheart':        [2,3,0,0,{heavyDamage:.04}],
  'Ash collar':       [5,0,0,0,{healing:.05}],
  'Slag buckler':     [7,2,0,0],
  'Spark ring':       [1,0,0,3,{accuracy:2}],
  'Kilnheart ring':   [3,5,0,0,{heavyDamage:.055}],
  'Briar tuft':       [2,0,3,0,{runDrain:-.08}],
  'Thorn shell':      [7,0,0,0,{armor:.045}],
  'Bark guard':       [9,0,0,2],
  'Scout’s bracer':   [5,0,4,0],
  'Thornwarden bracer':[7,0,7,0],
  'Usher seal':       [4,0,0,2,{energyRecovery:.09}],
  'Veil thread':      [3,0,5,0,{accuracy:4}],
  'Choir ash':        [5,0,0,5,{healing:.04}],
  'Duelist glove':    [6,7,0,0],
  'Juror’s mask':     [11,0,0,5],
  'Reed filament':    [2,0,6,0,{runDrain:-.07}],
  'Mill purse':       [4,0,0,1,{foodBonus:15}],
  'Lockpick charm':   [2,4,0,0,{accuracy:6}],
  'Foam scale':       [8,0,0,0,{healing:.08}],
  'Mill strand':      [3,0,2,4,{energyRecovery:.07}],
  'Sluice seal':      [5,0,0,7,{healing:.055}],
  'Counterfeiter’s ring':[3,3,3,0,{crit:.02}],
  'Magistrate’s bulwark':[15,0,0,0],
  'Shadowledger gloves':[7,0,4,5],
  'Splitglass shard': [2,0,0,8,{accuracy:5}],
  'Scout’s clasp':    [5,0,5,0,{energyRecovery:.12}],
  'Echo string':      [2,0,7,0,{accuracy:5}],
  'Rift tooth':       [4,8,0,0,{crit:.015}],
  'Wisp lantern':     [6,0,0,5,{foodBonus:14}],
  'Frost silk':       [5,0,0,7,{healing:.09}],
  'Rime marrow':      [8,4,0,0,{foodBonus:17}],
  'Glacial splinter': [3,0,9,0,{accuracy:5}],
  'Ice scale':        [11,0,0,0,{armor:.065}],
  'Rimehorn crown':   [15,6,0,0],
  'Pale mantle':      [8,0,8,0],
  'Glass chime':      [4,0,0,9,{accuracy:7}],
  'Embercloth':       [6,0,0,10,{runDrain:-.10}],
  'Cinder chain':     [4,9,0,0,{heavyDamage:.07}],
  'Coalmaw helm':     [18,7,0,0],
  'Pyre cuirass':     [35,0,0,8],
  'Runic scale':      [10,0,4,4,{healing:.07}],
  'Widow’s spindle':  [3,0,10,0,{crit:.025}],
  'Regent crown':     [16,0,8,0],
  'Crown of Embers':  [23,0,0,11]
}
const labels={
  foodBonus:['Food healing (%)',1],armor:['Armor',100],runDrain:['Run drain',100],energyRecovery:['Run recovery',100],
  accuracy:['Aim',1],heavyDamage:['Heavy damage',100],healing:['Healing bonus',100],crit:['Critical chance',100]
}
export function tuneTrophy(item){
  const row=trophies[item.name]
  if(!row)return
  const [Defence,melee,ranged,magic,effects]=row
  const stats={Defence}
  for(const [style,n] of [['Melee',melee],['Ranged',ranged],['Magic',magic]])if(n)stats[style+' power']=n
  const traits=[]
  for(const [key,n] of Object.entries(effects||{})){
    const [label,scale]=labels[key]
    traits.push(label+' '+(n>0?'+':'')+Math.round(n*scale)+(scale===100?'%':''))
  }
  Object.assign(item,{stats,trophyEffects:effects,desc:[...Object.entries(stats).map(([k,n])=>k+' +'+n),...traits].join(' · ')+'.'})
}
