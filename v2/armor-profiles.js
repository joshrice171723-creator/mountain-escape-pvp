// Stab, slash, crush, missile defence, spell defence, bow aim, casting aim.
// Scale physical protection by material. Metal's casting penalty is a
// property of the shape, so a higher tier never buys away its weakness.
const shapes={
  plate:       [82,80,72,80,-6,-15,-30],
  chain:       [63,72,78,65,-3,0,-15],
  armor:       [66,69,61,62,-2,-4,-10],
  legs:        [51,49,47,49,-4,-11,-21],
  fullHelm:    [30,32,27,30,-1,-3,-6],
  helm:        [26,28,24,24,-1,-2,-4],
  medHelm:     [22,25,20,22,-1,-1,-3],
  shield:      [44,48,46,46,-1,-3,-8],
  squareShield:[38,40,36,38,0,0,-6],
  roundShield: [31,41,43,30,1,0,-4],
  boots:       [12,13,14,0,-3,-1,-3],
  gloves:      [8,8,8,8,4,0,0],
  cape:        [5,5,5,7,5,0,0]
}
const factorByTier=[0,.26,.39,1,.50,.57,.78,1.12,1.33,1.47,1.58,1.68,1.77]
export function armorProfile(id,it,icon){
  if(it.requirement?.pvp||it.requirement?.level>99||it.shieldKind||it.book)return
  const base=shapes[icon]
  if(!base||!it.stats.Defence)return
  const regular=id===icon+it.tier
  let factor=factorByTier[it.tier]
  // The crafted suits and underground drops retain distinct roles. Fabric
  // gives casting accuracy and mage protection at a physical cost.
  let values=base
  if(!regular){
    const style=id.startsWith('pine')?'range':id.startsWith('dusk')||id==='underCinderboundrobes'||it.slot==='armor'&&it.stats['Magic power']?'mage':null
    const part={armor:1,helm:.42,shield:.58}[it.slot]
    if(style&&part){
      values=(style==='mage'?[18,15,21,6,34,0,16]:[34,30,40,34,36,16,-10]).map(n=>Math.round(n*part))
      it.weight=it.slot==='armor'?(style==='mage'?3:5):2
      if(id==='underCinderboundrobes')it.stats['Magic power']=4
    }else if(/^(basalt|ember|dawn)/.test(id)){
      factor=id.startsWith('basalt')?.69:id.startsWith('ember')?.73:1.44
    }else if(id.startsWith('under')){
      const guard=[0,1,2,7,3,4,5,9,11,14,17,20,24][it.tier]
      const typical=it.slot==='armor'?guard*2:it.slot==='cape'?Math.ceil(guard/2):guard
      factor*=Math.max(.75,Math.min(1.25,it.stats.Defence/typical))
    }else return
  }
  const [stab,slash,crush,ranged,magic]=values.map((n,i)=>i<4||i===4&&n>0?Math.round(n*factor):n)
  const aim=n=>n>0?Math.round(n*factor):n
  it.aimByStyle={ranged:aim(values[5]),magic:aim(values[6])}
  it.stats.Defence=Math.round((stab+slash+crush)/3)
  it.resistances={stab,slash,crush,ranged,magic}
  return true
}
