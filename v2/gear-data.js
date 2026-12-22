// Regular equipment in unlock order. The suffixes are permanent save IDs.
// The ranged power is the strength of one fitted projectile. The game uses
// universal arrows and bolts, so the launcher determines the usable strength.
const suffixes=[1,2,4,5,6,3,7,8,9,10,11,12]
// Common metal comparisons use the OSRS Wiki equipment bonuses.
// The custom material tiers and rare drops keep their own progression.
// Family, game ticks, reach, hands, primary attack, power, aim, secondary aim.
// In particular, do not turn faster training into a faster attack clock.
const families=[
  ['dagger',4,1.8,1,'stab',
    [4,7,7,10,14,24,32,40,48,53,57,62],
    [5,8,10,11,15,25,33,40,52,61,68,75],
    [3,4,5,5,8,12,19,25,30,36,41,46]],
  ['shortSword',4,1.8,1,'stab',
    [7,12,12,17,24,39,48,63,69,74,78,82],
    [6,11,14,16,23,38,50,65,73,80,87,94],
    [4,8,10,11,18,26,37,55,56,59,65,72]],
  ['sword',5,1.8,1,'slash',
    [10,16,16,22,31,49,60,71,82,89,96,103],
    [8,14,18,20,29,47,58,69,83,91,99,107],
    [6,9,13,15,20,38,48,58,67,75,82,89]],
  ['hatchet',5,1.8,1,'slash',
    [7,9,12,13,19,29,36,42,64,72,80,88],
    [5,8,10,12,17,26,32,38,54,62,70,78],
    [3,6,8,10,15,24,28,32,43,49,56,63]],
  ['greataxe',6,2.2,2,'slash',
    [13,20,24,29,41,64,74,85,94,103,111,119],
    [8,16,20,22,31,48,59,70,80,89,98,107],
    [5,11,15,17,26,43,53,65,74,82,90,98]],
  ['greatSword',7,2.2,2,'slash',
    [14,22,26,31,44,70,81,93,103,114,125,136],
    [13,21,27,30,43,69,80,92,103,114,125,136],
    [10,16,21,24,30,50,60,80,88,96,104,112]],
  ['shortBow',4,7,2,'ranged',
    [7,10,16,22,31,40,49,55,60,65,70,75],
    [8,14,20,29,38,47,69,76,83,90,97,104]],
  ['bow',6,10,2,'ranged',
    [7,10,16,22,31,40,49,55,60,65,70,75],
    [8,14,20,29,38,47,69,76,83,90,97,104]],
  ['crossbow',6,7,1,'ranged',
    [10,16,28,46,64,82,91,100,110,117,124,130],
    [18,22,30,42,60,78,84,90,94,100,106,112]],
  ['heavyCrossbow',7,8,2,'ranged',
    [14,22,36,54,75,96,112,130,145,152,159,166],
    [22,28,37,51,68,86,94,105,115,122,129,136]],
  ['staff',5,10,1,'magic',
    [3,5,7,9,11,13,16,20,23,27,31,35],
    [4,6,8,10,12,14,15,16,18,20,23,26]]
]
export const gearData={}
for(const [family,ticks,reach,hands,type,power,aim,secondary] of families){
  suffixes.forEach((id,i)=>{
    gearData[family+id]=[power[i],aim[i],ticks,reach,hands,type,secondary?.[i]]
  })
}
