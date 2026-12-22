// Local coordinates are tile centres. +Z leads down the haul road.
export const shaftX=1382.5,shaftZ=-295.5
export const atWorks=(x,z)=>Math.abs(x-shaftX)<39&&z>=shaftZ-5&&z<shaftZ+59
export const gantryHeight=z=>2.65*Math.max(0,Math.min(1,(z-shaftZ-2)/5,(shaftZ+36-z)/5))
// Inclusive tile bounds. Low troughs stop feet but allow arrows over water.
export const worksFootprints=[
  [-7,-4,7,-1,true],[-7,0,-2,1,true],[2,0,7,1,true],
  [-15,-2,-8,2,true],[8,-2,16,2,true],
  [-10,3,-6,7,true],[-13,10,-7,21,true],[-6,11,-5,20,true],
  [-10,25,-6,28,true],[-19,13,-16,18,true],
  [8,3,11,11,false],[7,12,12,20,true],[8,21,11,27,false],
  [13,12,16,17,true],[13,19,15,21,true],[8,28,11,29,true],
  [4,12,5,14,true],[4,18,5,19,true],
  [-4,29,-3,30,true],[3,29,4,30,true],
  [-15,37,-12,39,true],[-28,20,-18,25,true],[-30,29,-28,29,true]
]
export const tramRun={x:shaftX+6,near:shaftZ+2,far:shaftZ+36,seconds:4.8}
export const gateD='mine-out-D'
// Four-centimetre risers, independent of the collision grid and its tier checks.
export function settHeight(x,z){
  if(!((x>=-3.5&&x< -1.5)||(x>=1.5&&x<3.5))||z<12.5||z>=22.5)return 0
  return .04*Math.min(3,Math.floor(z-11.5),Math.ceil(22.5-z))
}
