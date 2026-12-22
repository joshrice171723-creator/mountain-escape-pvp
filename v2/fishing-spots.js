// Each row identifies a surveyed pond, a dry bank, the cast and the creature spawn.
// Icefall and Rime Peaks use the existing membership and gate checks.
const sites=[
  [1,'Tusk Run shallows',1,19.5,-8.5,19,-11.65,19.5,-4.5],
  [2,'Briar Vale bank',5,-61.5,-15.5,-62,-19,-61.5,-11.5],
  [4,'Tusk Run reeds',10,79.5,-33.5,76,-35,79.5,-37.5],
  [5,'Briar Vale pool',15,-98.5,-89.5,-95,-90,-102.5,-89.5],
  [9,'Copper Rise inlet',22,79.5,-135.5,79,-139,79.5,-131.5],
  [13,'Stoneford pool',30,-146.5,-253.5,-147,-250,-142.5,-253.5],
  [25,'Bone Hollow bank',38,-335.5,-403.5,-332,-404,-339.5,-403.5],
  [26,'Old Cairns pool',45,-121.5,-447.5,-122,-451,-121.5,-443.5],
  [29,'Crag Pass bank',52,229.5,-530.5,229,-534,229.5,-526.5],
  [31,'Dusk Fen reeds',60,-169.5,-621.5,-170,-625,-169.5,-617.5],
  [35,'Cinder Gulch pool',68,208.5,-751.5,208,-755,208.5,-747.5],
  [36,'Grave March inlet',75,-301.5,-794.5,-302,-798,-301.5,-790.5],
  [37,'High Scar bank',84,105.5,-826.5,105,-830,105.5,-822.5],
  [42,'Icefall pool',92,-112.5,-1008.5,-113,-1012,-112.5,-1004.5],
  [45,'Rime Peaks bank',99,196.5,-1083.5,200,-1084,192.5,-1083.5]
]
export const fishingSpots=Object.freeze(sites.map(([pond,name,level,x,z,waterX,waterZ,mobX,mobZ])=>
  Object.freeze({id:'fish-P'+pond,name,level,x,z,waterX,waterZ,mobX,mobZ})))
