import {stairs as icefall} from './district-19.js'
import {stairs as briar} from './district-01.js'
import {stairs as copper} from './district-04.js'
import {stairs as stoneford} from './district-05.js'
import {stairs as watchtower} from './district-07.js'
import {stairs as gateTower} from './district-10.js'

// The inner edge of the northwest wall is the common origin for deck and shaft.
// Keep this list independent of the renderer and the order of district-data.json.
export const extraTowers = [
  {s:watchtower, width:watchtower.innerWidth, depth:watchtower.innerDepth, district:'Bone Hollow'},
  {s:gateTower, width:9, depth:9, district:'Crag Pass'}
]
export const towers = [
  {s:briar, width:12.8, depth:10.8, district:'Briar Vale'},
  {s:copper, width:8.2, depth:8.2, district:'Copper Rise'},
  {s:stoneford, width:7.2, depth:7.2, district:'Stoneford'},
  {s:icefall,width:icefall.innerWidth,depth:icefall.innerDepth,district:'Icefall'},
  ...extraTowers
]

export const insideTower = ({s,width,depth},x,z) =>
  x>=s.xMin && x<=s.xMin+width && z>=s.zNorth && z<=s.zNorth+depth
export const towerAt = (x,z) => towers.find(t=>insideTower(t,x,z))
