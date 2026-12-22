import {buildHomeCatalog} from './district-homes.js'

// M08 is a plan only. Never change actor positions, gear, combat, rewards or saves.
const byId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0
const compareActors=(a,b)=>Number(a.id.slice(1))-Number(b.id.slice(1))
const kind=a=>a.boss||a.dragonType?'boss':a.species?'regular':'rival'
function compatible(a,h){
  if(kind(a)!==h.type)return false
  if(h.type==='boss')return a.name===h.name // Warden and Titan share a combat key.
  if(h.type==='regular')return (a.form??a.species)===(h.slot??h.name)
  return true
}
function scheduled(a){
  // The original save has 720 numbered camps. Player, shop, practice and
  // instance occupants are outside the assignment pool, even while travelling.
  if(!/^r(0|[1-9]\d*)$/.test(a.id)||Number(a.id.slice(1))>=720||a.player||a.merchant)return false
  const {x,z}=a.home??{}
  if(!Number.isFinite(x)||!Number.isFinite(z))throw Error('Invalid camp '+a.id)
  return Math.abs(x)<=425&&z<0&&z>=-1120
}
function unique(rows,label){
  const map=new Map()
  for(const row of rows){
    if(typeof row?.id!=='string'||!row.id||map.has(row.id))throw Error('Invalid or duplicate '+label+' '+row?.id)
    map.set(row.id,row)
  }
  return map
}
function validateCatalog(homes){
  const incoming=unique(homes,'home')
  const catalog=buildHomeCatalog()
  if(incoming.size!==catalog.length)throw Error('Incomplete home catalog')
  for(const h of catalog){
    const row=incoming.get(h.id)
    if(!row||Object.keys(h).some(k=>k!=='elite'&&row[k]!==h[k])||
      row.elite?.name!==h.elite?.name||row.elite?.family!==h.elite?.family||
      ['x','y','z'].some(k=>row.elite?.peak?.[k]!==h.elite?.peak?.[k]))
      throw Error('Invalid home '+h.id)
  }
  return catalog
}

// A previous plan is a complete checkpoint. Reject interrupted or conflicting
// results rather than silently allocating an actor for a second time.
function verifyPrevious(previous,plan){
  for(const key of ['assignments','appearanceChanges','reserved','preserved','pending']){
    const rows=previous[key],expected=plan[key]
    if(!Array.isArray(rows)||rows.length!==expected.length)throw Error('Incomplete checkpoint '+key)
    for(const [i,value] of expected.entries()){
      const row=rows[i]
      if(typeof value==='object'?Object.keys(value).some(k=>row?.[k]!==value[k]):row!==value)
        throw Error('Conflicting checkpoint '+key+' at '+i)
    }
  }
}

// API: assignments retain {actorId,homeId}. appearanceChanges lists only
// proposed regular form changes for M10. toForm is the underlying slot,
// while plannedName preserves named roles such as Sunspire Knight.
export function stageAssignments(actors,homes,previous=null){
  const catalog=homes===undefined?buildHomeCatalog():validateCatalog(homes)
  const roster=unique(actors,'actor')
  const preserved=[],pool=[]
  for(const a of roster.values()){
    if(scheduled(a))pool.push(a)
    else preserved.push(a.id)
  }
  pool.sort(compareActors)
  const available=new Map(pool.map(a=>[a.id,a]))
  const vacant=unique(catalog,'home')
  const assignments=[],appearanceChanges=[]
  const canChange=(a,h)=>a.pilotId==null&&h.zone!=='06'&&kind(a)==='regular'&&h.type==='regular'
  function bind(a,h,change=false){
    if(!a||!h||!vacant.has(h.id)||!available.has(a.id)||!(change?canChange(a,h):compatible(a,h)))
      throw Error('Invalid assignment '+a?.id+' to '+h?.id)
    if(change)appearanceChanges.push(Object.freeze({
      actorId:a.id,homeId:h.id,fromForm:a.form??a.species,toForm:h.slot,plannedName:h.name
    }))
    available.delete(a.id)
    vacant.delete(h.id)
    assignments.push(Object.freeze({actorId:a.id,homeId:h.id}))
  }
  // Keep the pilot roster and the named encounters independent of distance.
  for(const a of pool){
    if(a.pilotId!=null)bind(a,vacant.get('06:'+a.pilotId))
    else if(kind(a)==='boss'){
      const h=catalog.find(h=>h.type==='boss'&&h.name===a.name)
      if(h)bind(a,h)
    }
  }
  // Sort candidate pairs by original camp distance, then stable IDs. This
  // makes the allocation independent of spawn order and current wandering.
  function match(change){
    const pairs=[]
    for(const h of vacant.values()){
      if(h.type==='boss'||h.zone==='06')continue
      for(const a of available.values()){
        if(!(change?canChange(a,h):compatible(a,h)))continue
        const d2=(a.home.x-h.x)**2+(a.home.z-h.z)**2
        pairs.push({a,h,d2})
      }
    }
    pairs.sort((p,q)=>p.d2-q.d2||compareActors(p.a,q.a)||byId(p.h,q.h))
    for(const {a,h} of pairs)if(available.has(a.id)&&vacant.has(h.id))bind(a,h,change)
  }
  match(false)
  // Lock all exact matches before considering surplus regular actors.
  match(true)
  assignments.sort((a,b)=>Number(a.actorId.slice(1))-Number(b.actorId.slice(1)))
  const plan=Object.freeze({
    assignments:Object.freeze(assignments),
    appearanceChanges:Object.freeze(appearanceChanges),
    reserved:Object.freeze([...available.keys()]),
    preserved:Object.freeze(preserved.sort()),
    pending:Object.freeze([...vacant.keys()].sort())
  })
  if(previous!=null)verifyPrevious(previous,plan)
  return plan
}
