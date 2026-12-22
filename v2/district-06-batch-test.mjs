import {checkBatch} from './district-batch-checks.mjs'
import {pilotBounds,inPilot,pilotGround,pilotTravel,pilotBlocked,pilotCover} from './pilot-ground.js'
import {stairs} from './district-19.js'
import {towerRoute,towerLevelAt} from './district-stairs.js'

// ID, name, trees, all surveyed spawn records, ponds, crossings, summit trails.
const zones=[
  ['17','Pale Watch',144,19,1,1,2],
  ['18','Cold Barrow',118,21,2,1,2],
  ['19','Icefall',105,19,2,1,0],
  ['20','Rime Peaks',107,20,2,1,0]
]

function landmarks({check,close,passage}){
  check(pilotBounds.join() === '-425,-1120,425,0','M06 bounds',...pilotBounds)
  for(let x=-425;x<=425;x+=5){
    check(inPilot(x,-1120)&&!inPilot(x,-1120.001),'Northern limit',x)
    check(Number.isFinite(pilotGround(x,-1120)),'Northern grade',x)
  }
  for(let z=-1120;z<=-896;z+=2)for(const sign of [-1,1]){
    check(inPilot(425*sign,z)&&!inPilot(425.001*sign,z),'Side limit',425*sign,z)
  }

  // Walk the inside edges as well as the centerline of each measured aisle.
  for(const [name,x,s,n,width,y] of [
    ['Gatehouse',-195,-954,-978,5,6.2],
    ['Guard room',-155,-977,-985,3,6.1],
    ['Windbreak',245,-931,-953,6,6.1],
    ['Shelter',285,-953,-961,3,5.8],
    ['Rib shelter',-193,-1034,-1042,3,6],
    ['Lookout shelf',-110,-1059,-1071,3,6.05],
    ['Observatory',220,-1042,-1078,5,5.8],
    ['Ice shelf',260,-1068,-1082,3,5.85]
  ]){
    for(const offset of [-1,0,1]){
      const u=x+offset*(width/2-.03)
      passage(name+' full aisle',u,s,u,n,y+1.5)
      for(let z=s;z>=n;z-=.5)
        check(close(pilotTravel(u,z),y,.025),name+' floor',u,z,pilotTravel(u,z),y)
    }
  }
  // The capture area must not extend into the granite walls.
  for(let dx=-10;dx<=10;dx++)for(let dz=-10;dz<=10;dz++){
    if(dx*dx+dz*dz<=100)check(!pilotBlocked(-195+dx,-966+dz),'Gatehouse disk',dx,dz)
  }
  for(const [name,x,z,y] of [
    ['Gatehouse pier',-213.5,-966,7.7],['Windbreak screen',229.25,-941,7.1],
    ['Beacon wall',-155.7,-1048,7.5],['Observatory drum',237.5,-1060,7.4],
    ['Lens west foot',216.3,-1060,6.5],['Lens east foot',223.7,-1060,6.5],
    ['Ice shelf rear screen',251,-1081.75,6.3]
  ]){
    check(pilotBlocked(x,z),name+' collision',x,z)
    check(pilotCover(x-.1,y,z,x+.1,y,z),name+' cover',x,z,y)
  }

  // The entrance joins the low landing without cutting across the shaft.
  passage('Beacon entry',-150,-1044,-150,-1049.79,7.75)
  passage('Beacon landing',-150,-1049.79,-154.65,-1049.79,7.75)
  check(stairs.flights===8&&close(stairs.deckY,27.05)&&close(stairs.padY,6.25),'Beacon levels')
  const route=towerRoute(stairs)
  for(const {x,z,y} of route.slice(1)){
    const floor=towerLevelAt(x,z,y)
    check(floor&&close(floor.y,y),'Beacon stair',x,z,y)
  }
  check(towerLevelAt(-149,-1050,27.05)?.level==='deck','Beacon gallery')
  // The two approaches cross district boundaries in different directions.
  passage('Pale Watch retreat',-124,-990,-142,-1010)
  passage('Icefall Crossing seam',-1.1,-1020,11.1,-1020,3.64)
}

checkBatch('M06',zones,[-896,-1008,-1120],landmarks)


