import batch from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {ascents} from './pilot-ground.js'
import {townCourse} from './district-course.js'

const districts=[...batch.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
  .sort((a,b)=>a.routes[0].route_id.localeCompare(b.routes[0].route_id))
const walk=([x,z],caption)=>({x,z,upper:false,caption})
const point=({x,z})=>[x,z]
const same=([x,z],[u,v])=>Math.hypot(x-u,z-v)<.001
function stop(id,title,zone,level,[x,z],[lookX,lookZ],change,reference,checks,legs){
  return {id:'tour-'+id,revision:'09.14.1',group:'Agility',title,zone,level,
    x,z,lookX,lookZ,change,reference,checks,legs}
}

const course=stop('town-course','Alderwatch starter course','Alderwatch',1,
  point(townCourse[0]),point(townCourse[1]),
  'Follow the eight numbered tiles around the north promenade and return between the posts.',
  'North promenade · west of the town bank.',
  ['Can you find tile 2 from the starting posts?',
    'Do the arrows lead you around the exchange turn without cutting across the inn?',
    'Is it clear that the lap ends back at tile 1?'],
  townCourse.slice(1).map((p,i)=>walk(point(p),i===7?'Return to tile 1 between the brass posts.':
    'Tile '+(i+2)+' · '+p.name+'.')))

// Name the actual action at the landing. The return always uses the surveyed
// ordinary route in reverse, including intermediate bends around the obstacle.
const prompts={
  AG01A:'Balance across the log and watch the far bank.',
  AG01B:'Vault the hedge below the lookout.',
  AG02B:'Clear the fence on the Skyhold approach.',
  AG04A:'Cross the pond on the ore-haul beam.',
  AG05A:'Balance on the log beside the stockade.',
  AG05B:'Vault the timbers on the Wolfspine bypass.',
  AG08A:'Follow the sloping beam past the kiln.',
  AG08B:'Vault the dark cinder wall.',
  AG09A:'Scramble across the cairn wall.',
  AG10A:'Balance on the log or follow the dry bank.',
  AG10B:'Vault the barricade beside the toll road.',
  AG11A:'Balance on the log or follow the dry bank.',
  AG12A:'Cross the rubble outside Sunspire.',
  AG12B:'Vault the fence beside the supply route.',
  AG13B:'Vault the stockpile near the giant camp.',
  AG14A:'Balance on the log or follow the dry bank.',
  AG15A:'Balance on the log or follow the dry bank.',
  AG15B:'Clear the wall on the crypt bypass.',
  AG16A:'Balance on the log or follow the dry bank.',
  AG17A:'Traverse the snow shelf below Frostgate.',
  AG17B:'Vault the snowbank beside the watch.',
  AG19A:'Balance on the log or follow the dry bank.',
  AG19B:'Vault the rib fence beside the patrol route.',
  AG20A:'Balance on the log or follow the dry bank.',
}
function groundStop(d,r){
  const [start,end]=r.shortcut_XZY
  const pond=r.purpose==='Pond crossing'
  const ordinary=r.ordinary_XZY
  if(!prompts[r.id]||!same(start,ordinary[0])||!same(end,ordinary.at(-1)))
    throw Error('Check Agility tour landings for '+r.id)
  const back=ordinary.slice(0,-1).reverse()
  const route=pond?'bank path':r.purpose==='Patrol bypass'?'patrol detour':'outer path'
  const legs=[{shortcut:r.id,caption:prompts[r.id]},...back.map((p,i)=>walk(p,
    i===0?'Turn onto the '+route+' for the return.':
    i===back.length-1?'Finish at the original landing and compare the two routes.':
    pond?'Follow the dry bank around the water.':'Follow the '+route+' around the obstacle.'))]
  return stop(r.id,r.name,d.district,r.level,start,end,
    prompts[r.id]+' Return on foot by the '+route+'.',
    d.site+' · Agility '+r.level+' · '+r.action_s+' s crossing.',
    ['Can you spot the entry to '+r.name+' before the action starts?',
      pond?'Can you see the footing and the far bank throughout the crossing?':
        'Does the movement clear the obstacle without passing through it?',
      'Is the '+route+' easy to follow back to the starting point?'],legs)
}

function ropeStop(d,peak){
  const s=peak.shortcut
  const r=ascents.find(a=>same(a.shortcut_XZY[0],s.from_XZY)&&same(a.shortcut_XZY[1],s.to_XZY))
  if(!r)throw Error('Missing owner rope route for '+peak.name)
  const [start,end]=r.shortcut_XZY
  const path=peak.trails[0].waypoints_XZ_trailY_groundY
  const exit=path.findIndex(p=>same(p,end))
  if(exit<0||exit+2>=path.length)throw Error('Check upper landing for '+peak.name)
  return stop(r.id,peak.name+' rope climb',d.district,r.level,start,end,
    'Ride the rope to the upper landing and rejoin the ordinary ascent.',
    peak.name+' · Agility '+r.level+' · '+r.action_s+' s uphill.',
    ['Can you distinguish the rope from the ordinary path at '+peak.name+'?',
      'Does the climber stay clear of the rock face?',
      'Can you see where to continue after stepping off the rope?'],
    [{shortcut:r.id,caption:'Ride the rope uphill toward '+peak.name+'.'},
      walk(path[exit+1],'Step off onto the upper trail.'),
      walk(path[exit+2],'Follow the ordinary climb beyond the landing.')])
}

function finishStop(d,peak){
  const [main,escape]=peak.trails
  const up=main.waypoints_XZ_trailY_groundY,down=escape.waypoints_XZ_trailY_groundY
  const start=main.gate_index-2
  if(start<0||!same(up.at(-1),down.at(-1)))throw Error('Check summit join at '+peak.name)
  const legs=[]
  for(let i=start+1;i<up.length;i++){
    const caption=i===main.gate_index-1?'Look for the last turn before the level check.':
      i===main.gate_index?'Pass the Agility '+peak.agility+' check.':
      i===up.length-1?'Reach '+peak.name+' and turn onto the escape trail.':
      'Follow the last climb to '+peak.name+'.'
    legs.push(walk(up[i],caption))
  }
  for(let i=down.length-2;i>=escape.gate_index-1;i--){
    legs.push(walk(down[i],i===escape.gate_index?'Pass the second level marker on the way down.':
      i<escape.gate_index?'Finish below the gate on the open trail.':'Descend the escape side of '+peak.name+'.'))
  }
  return stop('gate-'+peak.name.replaceAll(' ',''),peak.name+' summit gates',d.district,peak.agility,
    up[start],up[start+1],'Pass the upper gate, cross the summit and descend past the escape gate.',
    peak.name+' · Agility '+peak.agility+' · final approach and return.',
    ['Can you identify the last safe turn before the gate?',
      'Does the route over '+peak.name+' stay visible as the camera turns?',
      'Is the escape gate easy to recognize from above?'],legs)
}

const peaks=districts.flatMap(d=>d.survey.climbs.map(peak=>({d,peak})))
export const agilityStops=[
  course,
  ...districts.flatMap(d=>d.survey.ground_shortcuts.filter(r=>r.id!=='AG06A').map(r=>groundStop(d,r))),
  ...peaks.filter(({peak})=>peak.shortcut).map(({d,peak})=>ropeStop(d,peak)),
  ...peaks.filter(({peak})=>peak.agility>0).map(({d,peak})=>finishStop(d,peak))
]
