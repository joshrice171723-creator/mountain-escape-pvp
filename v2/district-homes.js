import batch from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {pilotBlocked,pilotTravel} from './pilot-ground.js'

// The pilot also contains a neighboring survey. Only Widow Glen belongs here.
const districts=[...batch.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
const species=new Set(['wolf','boar','spider','skeleton','giant','golem'])
const roles=new Set(['Farmer','Opportunist','Clan raider','Patrol PKer','Boss hunter','Bounty hunter','Elite roamer'])
const behaviors=new Set(['home','short patrol','regional patrol','independent roam'])
const assignments=new Set(['objective','small camp','regional patrol','independent'])

function requireHome(ok,message){
  if(!ok)throw new Error('Invalid home catalog: '+message)
}

// Derive the zone from the fixed west/east grid, independent of import order.
function zoneOf(d){
  const [w,n,e,s]=d.bounds_XZ
  const row=-s/112
  requireHome((w===-425||w===0)&&e===w+425&&n===s-112&&
    Number.isInteger(row)&&row>=0&&row<10,'district bounds '+d.district)
  return String(2*row+(w===0?2:1)).padStart(2,'0')
}

function sourceKey(t,zone){
  requireHome(typeof t.name==='string'&&t.name.trim()===t.name&&t.name.length,zone+' actor name')
  if(t.type==='boss'){
    // Boss rows have no survey ID. Two districts each contain two different bosses.
    requireHome(t.id==null||t.id==='','unexpected boss ID '+t.name)
    return 'boss:'+t.name
  }
  if(t.type==='rival'){
    requireHome(/^A[1-9]\d*$/.test(t.id)&&roles.has(t.name),zone+' rival '+t.id)
    return t.id
  }
  requireHome(t.type==='regular'&&/^E[1-9]\d*$/.test(t.id),zone+' type or ID '+t.id)
  requireHome(species.has(t.slot)&&(t.name===t.slot||(zone==='12'&&t.name==='Sunspire Knight')),
    'actor or slot '+t.id)
  requireHome(/^C[1-9]\d*$/.test(t.camp)&&behaviors.has(t.behavior)&&assignments.has(t.assignment)&&
    (t.home_behavior==='home'||t.home_behavior==='short patrol'),'camp or behavior '+t.id)
  return t.id
}

// A summit reservation annotates an ordinary slot. The base home stays put.
function eliteSlots(d){
  const slots=new Map()
  for(const {elite_slot:id,elite:name,family,peak} of d.survey.climbs){
    if(!id)continue
    requireHome(!slots.has(id)&&typeof name==='string'&&name.trim()&&species.has(family)&&
      [peak?.x,peak?.z,peak?.Y].every(Number.isFinite),'elite reservation '+id)
    slots.set(id,Object.freeze({name,family,peak:Object.freeze({x:peak.x,z:peak.z,y:peak.Y})}))
  }
  return slots
}

// No roster mutation, activation, relocation or save writes. The supplied records
// parameter lets migration fixtures exercise rejection without altering live data.
export function buildHomeCatalog(records=districts){
  requireHome(Array.isArray(records)&&records.length===20,'expected 20 districts')
  const zones=new Set(),positions=new Set(),homes=[]
  for(const d of records){
    const zone=zoneOf(d), [w,n,e,s]=d.bounds_XZ
    requireHome(!zones.has(zone)&&d.district,'duplicate or missing district '+zone)
    zones.add(zone)
    const local=new Map(), elites=eliteSlots(d)
    let regular=0,rival=0
    for(const t of d.survey.spawns){
      const sourceId=sourceKey(t,zone), id=zone+':'+sourceId
      const {x,z,Y:surveyY}=t
      requireHome(!local.has(sourceId),'duplicate ID '+id)
      requireHome([x,z,surveyY].every(Number.isFinite)&&x>=w&&x<=e&&z>=n&&z<s,
        'coordinates '+id)
      const key=x+','+z
      requireHome(!positions.has(key),'duplicate position '+id)
      positions.add(key)
      // The authored Y precedes final grading. Re-sample the actual walkable surface.
      const upper=false, y=pilotTravel(x,z,upper)
      requireHome(Number.isFinite(y)&&!pilotBlocked(x,z,upper),'blocked or missing surface '+id)
      const elite=elites.get(sourceId)??null
      if(elite)elites.delete(sourceId)
      if(t.type==='regular')regular++
      if(t.type==='rival')rival++
      const home=Object.freeze({
        id,sourceId,zone,district:d.district,type:t.type,name:t.name,actor:t.name,
        x,z,y,surveyY,upper,surface:'ground',elite,slot:t.slot??null,camp:t.camp??null,
        behavior:t.behavior??null,homeBehavior:t.home_behavior??null,assignment:t.assignment??null
      })
      homes.push(home)
      local.set(sourceId,home)
    }
    requireHome(regular===d.target_regular&&rival===d.rival_cap,'population '+zone)
    requireHome(elites.size===0,'unassigned elite '+zone)
    // The final survey already contains these corrections. Never apply a second offset.
    for(const move of d.survey.construction.moves){
      if(move.id.startsWith('N'))continue
      const h=local.get(move.id)
      requireHome(h&&h.x===move.to_XZ[0]&&h.z===move.to_XZ[1]&&h.surveyY===move.Y,
        'unapplied correction '+zone+':'+move.id)
    }
  }
  requireHome(homes.length===545,'expected 545 homes')
  return Object.freeze(homes.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0))
}
