import batch from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {TERRITORIES} from './territories.js'
import {districtPatrolGoal} from './district-patrol.js'

// Review paths contain only movement. The isolated walker cannot claim a site,
// change a save, engage a creature or trigger a summit replacement.
const districts=[...batch.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
const zone=d=>d.routes[0].route_id.slice(0,2)
const leg=([x,z],caption)=>({x,z,upper:false,caption})
export const systemStops=[]
function add(group,id,d,title,change,checks,start,legs,extra={}){
  const [x,z]=start
  systemStops.push({id,group,revision:'09.14.1',zone:d?.district??'Town',title,change,checks,
    x,z,lookX:legs[0].x,lookZ:legs[0].z,legs,...extra,
    reference:'Isolated walk · Inspect the route and placement. Live actions require a separate check.'})
}
function roundTrip(points,out,back){
  return [...points.slice(1).map(p=>leg(p,out)),...points.slice(0,-1).reverse().map(p=>leg(p,back))]
}

add('Travel','travel-town',null,'Town · return from the border',
  'Follow the road from the arrival point to the Wilderness and back. The preview leaves your character and bank unchanged.',
  ['Can you pick out the safe side of the border?','Can you find the bank when you return?',
    'After a live rejoin, check saved gear, bank contents, portal return and previous scores.'],
  [0,2.7],[leg([0,-2],'Cross the town boundary.'),leg([0,2.7],'Return to the arrival point and look east for the bank.')])

const rivers=districts.flatMap(d=>d.survey.construction.water.crossings.map(path=>({d,path})))
for(const {d,path} of rivers.sort((a,b)=>a.path.trial_id-b.path.trial_id)){
  const {trial_id:id,name,crossing_type:kind,points_XZY:points}=path
  const low=kind==='Ford'||kind==='Rocks'
  add('Travel','travel-river-'+id,d,'Crossing '+id+' · '+name,
    kind+' crossing. Follow the surveyed line between both banks, then retrace it.',
    [low?'Can you follow the shallow route across the water?':'Can you see the deck edges against the water?',
      'Do both banks meet the path without a step or gap?'],points[0],
    roundTrip(points,low?'Watch the footing across the channel.':'Follow the crossing to the far bank.',
      'Check the return slope and the join with the bank.'))
}

for(const site of TERRITORIES){
  const d=districts.find(d=>zone(d)===site.districtId)
  const {defense_link:link}=d.survey.construction
  if(link){
    const points=link.points_XZY
    add('Travel','travel-link-'+site.id,d,site.name+' · flank return',
      'This branch joins the flank road to the banner. Follow it in both directions.',
      ['Is the entrance easy to find from the flank road?','Can you follow the return past the last bend?'],
      points[0],roundTrip(points,'Follow the branch toward the banner.','Return to the flank road and check the bends.'))
  }
  const castle=site.id==='sunspire',west=site.id==='west'
  const main=d.routes.find(r=>r.name==='Main approach').points_XZ
  // Westwatch captures take place in front of the tower. The flank reaches
  // the forecourt directly. Both Sunspire approaches meet on the south bridge.
  const approach=west?link.points_XZY.slice(-2,-1):main.slice(-3,-1)
  const points=[...approach,[site.x,site.z]]
  const guards=d.survey.spawns.filter(a=>a.name==='Sunspire Knight').map(a=>zone(d)+':'+a.id)
  add('Sieges','siege-'+site.id,d,site.name+' · '+(west?'forecourt':castle?'south bridge':'banner approach'),
    'The live capture area extends '+site.radius+' u from the banner. A solo claim takes '+site.duration+
    ' seconds. This walk shows the approach without starting a claim.',
    [castle?'Can you see the shared gate and the two groups of four knights?':
      west?'Can you distinguish the forecourt from the tower entrance?':'Can you see the banner before you enter the yard?',
      'Is the exit clear when you turn around?',
      'In live play, check contest, empty reset and the two-trout bank reward.'],
    points[0],roundTrip(points,castle?'Cross the south bridge and enter the shared gate.':'Approach the banner and check the sightline.',
      'Trace the retreat from the capture area.'),guards.length?{homeIds:guards}:{})
}

// Resolve the same shortened turnarounds as the live patrols, using disposable
// actor records. No progress is read from, or written to, a live creature.
for(const [districtId,slot,label] of [['04','E64','Copper Rise patrol'],['16','E369','High Scar · west shelf'],['16','E370','High Scar · east shelf']]){
  const d=districts.find(d=>zone(d)===districtId)
  const {x,z}=d.survey.spawns.find(a=>a.id===slot)
  const homeId=districtId+':'+slot
  const end=districtPatrolGoal({homeId,home:{x,z},x,z,hp:1},0)
  const shelf=districtId==='16'
  add('Encounters','encounter-'+slot.toLowerCase(),d,label,
    shelf?'The patrol turns along the shelf before the drop. Walk its line back to the home position.':
      'Follow the short patrol from its home to the turn and back. The preview shows placement only.',
    [shelf?'Can you see the separation between the shelf and the lower ground?':'Does the turn leave the main path clear?',
      'Can you see the home position on the return?','Check pursuit and retreat separately in live play.'],
    [x,z],[leg([end.x,end.z],'Walk to the patrol limit.'),leg([x,z],'Look back toward the home position.')],{homeIds:[homeId]})
}

for(const [key,name] of [['briar','Briar Bluff'],['divide','Red Divide'],['skyhold','Skyhold']]){
  const d=districts.find(d=>d.survey.climbs.some(c=>c.name===name))
  const c=d.survey.climbs.find(c=>c.name===name)
  const points=c.trails[0].waypoints_XZ_trailY_groundY.slice(-5)
  const sky=key==='skyhold',homeId=zone(d)+':'+(sky?'boss:Skyhold Warden':c.elite_slot)
  add('Encounters','encounter-'+key,d,name+' · '+c.tier+' summit',
    sky?'Inspect the Warden’s summit. In live play, '+c.elite+' can occupy the shelf after the Warden falls.':
      'Approach the '+c.tier+' shelf reserved for '+c.elite+'. The preview cannot trigger a fight or award loot.',
    ['Does the last bend reveal the summit clearly?','Can you find the descent without crossing the drop?',
      sky?'After a live Warden defeat, check the replacement and reward once.':'Check pursuit limits and reward ownership in a live fight.'],
    points[0],roundTrip(points,'Follow the upper trail onto the summit.','Check the descent from the shelf.'),
    {level:Math.max(1,c.agility),homeIds:[homeId]})
}
