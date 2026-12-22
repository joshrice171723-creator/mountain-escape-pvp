export const SITES=[
  [-55,-92,'Old Mine','mine'],[-130,-145,'Briar Camp','camp'],
  [-242,-230,'Fallen Keep','ruin'],[197,-153,'Amber Camp','camp'],
  [-175,-379,'Wolf Camp','camp'],[90,-525,'Sunken Court','ruin'],
  [263,-703,'High Camp','camp'],[-178,-961,'Frosthold','ruin']
]
export const RIFTS=[
  [-215,-865,'The Rift'],[155,-320,'Emberwatch'],[-168,-452,'Thornwatch'],[137,-725,'Juniper Gate'],
  [-75,-206,'Blackpine Keep'],[355,-1270,'Icefall'],[-320,-600,'Dusk Court'],[320,-800,'Ashen Vault'],[0,-1490,'Ashfall']
]
export const PONDS=[
  [19,-12,3.6,2.35],[-62,-21,6,4],[-143,-62,9,5],[73,-35,5,7],
  [-89,-90,8,5],[48,-97,6,3.8],[146,-103,7,9],[-48,-132,8,6],
  [79,-142,10,5],[-115,-175,7,10],[25,-193,8,4],[103,-213,6,8],
  [-147,-247,9,5],[-44,-259,7,5],[67,-258,11,6],
  [-328,-49,13,9],[246,-79,10,7],[-241,-157,8,12],[379,-186,14,8],
  [-375,-257,13,9],[231,-265,9,6],[-186,-311,12,9],[315,-327,12,15],
  [158,-387,16,9],[-324,-404,10,13],[-122,-460,15,11],[364,-482,10,8],
  [-229,-527,12,14],[229,-541,16,9],[114,-604,11,14],[-170,-631,14,8],
  [385,-686,12,8],[-376,-696,10,13],[-129,-747,14,7],[208,-763,15,10],
  [-302,-807,15,11],[105,-842,9,14],[-175,-888,13,8],[306,-921,16,9],
  [-348,-946,10,12],[153,-969,11,9],[-113,-1017,13,7],[378,-1031,10,12],
  [-261,-1073,13,11],[213,-1084,15,9]
]
export const COURSE=[
  [-38,-1120],[-57,-1080],[-29,-1040],[39,-1000],[48,-960],[16,-920],
  [-41,-880],[-61,-840],[-26,-800],[34,-760],[58,-720],[11,-680],
  [-38,-640],[-65,-600],[-23,-560],[22,-520],[56,-480],[39,-440],
  [-13,-400],[-44,-360],[-8,-320],[29,-280],[18,-261],[21,-246],[7,-229],[-16,-212],[-19,-195],
  [-9,-178],[12,-162],[19,-145],[9,-129],[-13,-113],[-23,-96],
  [-15,-76],[-7,-63],[7,-50],[-4,-28],[3,-20],[6,-17],[6,-12],[9,-6],[10,1],[7,6],[4,10],[4,16]
]
export const BRIDGES=[...Array.from({length:21},(_,i)=>-1100+40*i),-269,-251,-234,-215,-197,-181,-165,-149,-131,-116,-98,-84,-66,-48,-32,-14,-4,5,12.5]
// The channel narrows at the town approach. Both ends are COURSE vertices.
export const riverScale=z=>1+3*Math.max(0,Math.min(1,(-12-z)/5))
export const riverHalf=z=>.9*riverScale(z)
export const bridgeBoards=z=>z>=-12?7:Math.ceil((riverHalf(z)+2.4)/.27)
export function riverX(z){
  if(z<=COURSE[0][1])return COURSE[0][0]
  if(z>=16)return 4
  let lo=0,hi=COURSE.length-1
  while(hi-lo>1){
    const mid=(hi+lo)>>1
    if(z<=COURSE[mid][1])hi=mid
    else lo=mid
  }
  const [x,a]=COURSE[lo],[y,b]=COURSE[hi]
  return x+(y-x)*(z-a)/(b-a)
}

// Carry the north road along the west bank, then cross on the bridge.
const winding=z=>2.35*Math.sin(z*.29)*Math.min(1,Math.abs(z)*.15);
const bankRoute=[[-12,winding(-12)],[-17,1.2],[-21,-1.4],[-27,-6.85],[-30,-6.45],[-32,-5.4],[-32.01,.98],[-36,1.92],[-40,4.24],[-45,7.81],[-48,9.42],[-50,10.14],[-54,6.15],[-58,1.84],[-61,winding(-61)]];
export function northRoad(z){
  if(z>=-12||z<=-61)return winding(z);
  for(let i=1;i<bankRoute.length;i++){
    const [b,v]=bankRoute[i];
    if(z>=b){
      const [a,u]=bankRoute[i-1];
      const target=u+(v-u)*(z-a)/(b-a);
      const edge=riverHalf(z)+2.35;
      return z>=-32?Math.min(target,riverX(z)-edge):Math.max(target,riverX(z)+edge);
    }
  }
}
