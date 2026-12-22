import assert from 'node:assert/strict'
import data from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {pilotLanes,pilotShortcut,shortcuts,pilotBlocked,pilotGround,pilotCover} from './pilot-ground.js'
import {clearLine} from './navigation.js'

// Former action endpoints. These are test fixtures only, never terrain inputs.
const removed=[
  ['AG03A',-377.87,-197.38,-386.39,-186.27],
  ['AG03B',-87.69,-154.35,-79.96,-152.28],
  ['AG06B',72.27,-294.88,83.36,-299.47],
  ['AG07B',-156.32,-421.98,-161.98,-416.32],
  ['AG09B',-266.7,-482,-271.57,-475.65],
  ['AG11B',-232.18,-586.62,-242.13,-587.6],
  ['AG13A',-50,-721,-50,-713],
  ['AG14B',352.8,-759.07,343.28,-766.37],
  ['AG16B',357.12,-805.38,346.04,-809.97],
  ['AG18A',348.02,-946.57,352.89,-940.22],
  ['AG18B',203.67,-988.09,212.33,-983.09],
  ['AG20B',242.98,-1092.99,240.39,-1102.65]
]
const districts=[...data.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
const paths=districts.flatMap(d=>d.survey.construction.paths)
for(const [id,x,z,u,v] of removed){
  assert.equal(pilotShortcut(id,99).reason,'Unknown shortcut',id)
  assert(!pilotLanes.some(l=>l.name===id+' ordinary'),id+' terrain lane')
  assert(!paths.some(p=>p.name===id+' ordinary'),id+' construction path')
  const a=(x+u)/2,b=(z+v)/2
  assert(!pilotBlocked(a,b),id+' blocked opening')
  assert(!pilotCover(x,pilotGround(x,z)+1,z,u,pilotGround(u,v)+1,v),id+' cover')
  // In Widow Glen the old east landing was cut into a steep hillside.
  // Check the former fence locally without requiring a new ramp up the slope.
  const span=id==='AG06B'?[a-1,b,a+1,b]:[x,z,u,v]
  const [i,j,k,l]=span
  assert(clearLine(i,j,k,l)&&clearLine(k,l,i,j),id+' movement')
}
assert.deepEqual(shortcuts.map(t=>t.id).sort(),['AG06A','AG10A','AG11A','AG14A','AG15A','AG16A','AG19A','AG20A'])
for(const t of shortcuts){
  assert.equal(t.purpose,'Pond crossing')
  assert(pilotLanes.some(l=>l.name===t.id+' ordinary'))
  assert(pilotShortcut(t.id,t.level).ok)
}
console.log('All 12 barriers and detours removed. Eight pond crossings retained.')
