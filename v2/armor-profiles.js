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
  medHelm:     [22,23,21,22,-1,0,-3],
  shield:      [44,48,46,46,-1,-3,-8],
  squareShield:[38,40,36,38,0,0,-6],
  roundShield: [31,41,43,30,1,0,-4],
  boots:       [12,13,14,0,0,-1,-3],
  gloves:      [8,8,8,8,4,0,0],
  cape:        [5,5,5,7,5,0,0]
}
// The early materials do not scale uniformly. In particular a low-level
// plate has a real crushing weakness and chain trades stab defence for crush.
// Four physical defences in order. Shape penalties still apply separately.
const metalProtection={
  1:{plate:[21,20,12,20],chain:[10,15,19,12],legs:[11,10,10,10],medHelm:[4,5,3,4],fullHelm:[6,7,5,6],shield:[8,10,9,9],squareShield:[8,9,7,8],boots:[2,3,4,0]},
  2:{plate:[32,31,24,31],chain:[17,25,30,19],legs:[17,16,15,16],medHelm:[7,8,6,7],fullHelm:[9,10,7,9],shield:[13,15,14,14],squareShield:[12,13,11,12],boots:[5,6,7,0]},
  4:{plate:[41,40,30,40],chain:[22,32,39,24],legs:[21,20,19,20],medHelm:[9,10,8,9],fullHelm:[12,13,10,12],shield:[17,19,18,18],squareShield:[15,16,14,15],boots:[7,8,9,0]},
  5:{plate:[46,44,38,44],chain:[25,35,42,27],legs:[24,22,20,22],medHelm:[10,11,9,10],fullHelm:[13,14,11,13],shield:[18,22,20,20],squareShield:[17,19,15,17],boots:[8,9,10,0]},
  6:{plate:[65,63,55,63],chain:[36,50,61,38],legs:[33,31,29,31],medHelm:[14,15,13,14],fullHelm:[19,21,16,19],shield:[27,31,29,29],squareShield:[24,26,22,24],boots:[10,11,12,0]}
}
for(const profile of Object.values(metalProtection)){
  profile.helm=profile.medHelm.map((value,i)=>Math.round((value+profile.fullHelm[i])/2))
}
const factorByTier=[0,.26,.39,1,.50,.57,.78,1.12,1.33,1.47,1.58,1.68,1.77]
// Contributions use rounded cumulative shares so a complete kit adds up
// to its published total. Mixed grades keep each individual piece's stats.
const slots=[
  ['armor','body',0,38],['helm','hood',38,54],['legs','leggings',54,75],
  ['boots','boots',75,84],['gloves','gloves',84,92],['cape','mantle',92,100]
]
const aimLadder=[
  [1,3,2],[5,5,3],[10,10,6],[20,17,9],[30,22,23],[40,37,42],
  [50,37,47],[60,44,64],[70,53,82],[80,62,105],[90,68,122],[99,71,134]
]
function interpolate(rows,level){
  const end=rows.findIndex(row=>row[0]>=level)
  if(end<0)return rows.at(-1)
  if(!end)return rows[0]
  const lo=rows[end-1],hi=rows[end]
  return lo.map((n,i)=>Math.round(n+(hi[i]-n)*(level-lo[0])/(hi[0]-lo[0])))
}
const leather=[[1,9,9,9,10,6],[40,55,55,55,60,45],[99,85,85,85,90,115]]
const fabric=[[1,2,2,2,1,5],[40,10,10,10,8,60],[99,20,20,20,16,110]]
export function registerLightArmor(item){
  for(const [level,tier,name] of [[1,1,'Brook'],[5,2,'Alder'],[10,4,'Cairn'],[20,5,'Briar'],[40,3,'Hawthorn'],[60,8,'Ashwood']]){
    for(const ranger of [true,false]){
      for(const [slot,label,start,end] of slots){
        const family=ranger?'Hide':'Robe'
        const title=name+(ranger?' leather ':' silk ')+label
        const desc=ranger?'Improves ranged aim. Light protection against weapons.':'Improves spell accuracy. Little protection against weapons.'
        const price=Math.ceil((35+level*level*2)*(end-start)/100)
        item('field'+family+slot+tier,title,price,slot,slot+(ranger?':v':':p'),desc,tier,null,
          {Defence:1,Level:level},{lightStyle:ranger?'ranged':'magic'})
      }
    }
  }
}
function lightProfile(id,it){
  const style=it.lightStyle||(/^(craftedHide|pine|kitDeadeye)/.test(id)?'ranged':
    /^(craftedRobe|dusk|kitArchmage|underCinderboundrobes)/.test(id)?'magic':null)
  if(!style)return false
  const part=slots.find(([slot])=>it.slot===slot)
  if(!part)return false
  const [,,start,end]=part
  const share=n=>Math.round(n*end/100)-Math.round(n*start/100)
  const rangedKit=style==='ranged',level=it.requirement.level
  const [,stab,slash,crush,ranged,magic]=interpolate(rangedKit?leather:fabric,level).map(share)
  const aim=share(interpolate(aimLadder,level)[rangedKit?1:2])
  it.weight=it.slot==='armor'?(rangedKit?5:3):it.slot==='legs'?2:1
  it.aimByStyle=rangedKit?{ranged:aim,magic:share(-12)}:{magic:aim}
  it.resistances={stab,slash,crush,ranged,magic}
  it.stats.Defence=Math.round((stab+slash+crush)/3)
  it.stats[rangedKit?'Ranged aim':'Magic aim']=aim
  if(id.startsWith('craftedHide'))delete it.stats['Ranged power']
  if(id==='underCinderboundrobes')it.stats['Magic power']=4
  if(id.startsWith('craftedRobe')&&it.slot==='armor')it.stats['Magic power']=Math.ceil(level/20)
  return true
}
export function armorProfile(id,it,icon){
  if(lightProfile(id,it))return true
  if(it.requirement?.pvp||it.requirement?.level>99||it.shieldKind||it.book)return
  const base=shapes[icon]
  if(!base||!it.stats.Defence)return
  const regular=id===icon+it.tier
  let factor=factorByTier[it.tier]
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
  const physical=regular?metalProtection[it.tier]?.[icon]:null
  const [stab,slash,crush,ranged,magic]=values.map((n,i)=>
    physical?.[i]??(i<4||i===4&&n>0?Math.round(n*factor):n))
  const aim=n=>n>0?Math.round(n*factor):n
  it.aimByStyle={ranged:aim(values[5]),magic:aim(values[6])}
  it.stats.Defence=Math.round((stab+slash+crush)/3)
  it.resistances={stab,slash,crush,ranged,magic}
  return true
}
