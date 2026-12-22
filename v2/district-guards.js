import data from './district-data.json' with {type:'json'}

// Only the two existing four-knight camps guard Sunspire. Never create
// duplicates or borrow any of the twelve Broken Tor slots outside the moat.
const district=data.districts.find(d=>d.district==='Broken Tor')
const [west,north,east,south]=district.survey.construction.structures
  .find(p=>p.name==='Rampart envelope').bounds_XZ
const posts=district.survey.spawns.filter(h=>h.type==='regular'&&h.name==='Sunspire Knight')
const ids=new Set(posts.map(h=>'12:'+h.id))
const inYard=h=>h.hp>0&&!h.dead&&h.x>=west&&h.x<=east&&h.z>=north&&h.z<=south

// Called before Game.bot decrements wait. Once released, normal respawn
// occupancy and cooldown checks still apply to the same living-world actor.
export function suppressGuardRespawn(a){
  return a.hp<=0&&a.siegeHeld===true&&ids.has(a.homeId)
}

export function createSiegeGuards(actors){
  const guards=actors.filter(a=>ids.has(a.homeId))
  if(ids.size!==8||guards.length!==8||new Set(guards.map(a=>a.id)).size!==8)
    throw Error('Sunspire requires eight unique guard actors')
  const byHome=new Map(guards.map(a=>[a.homeId,a]))
  for(const post of posts){
    const a=byHome.get('12:'+post.id)
    if(!a||a.districtRole!=='regular'||a.districtCamp!==post.camp||a.form!=='knight'||
      a.dormant||a.home.x!==post.x||a.home.z!==post.z)
      throw Error('Invalid Sunspire guard '+post.id)
  }
  for(const camp of ['C68','C69'])if(guards.filter(a=>a.districtCamp===camp).length!==4)
    throw Error('Sunspire needs four guards in '+camp)

  // Actors are serialized by the realm. Rebind the same references after a
  // restart without replacing casualties or advancing the simulation clock.
  let active=guards.some(a=>a.siegeHeld===true)
  const hp=guards.map(a=>a.hp)
  const alive=()=>guards.reduce((n,a)=>n+Number(a.hp>0),0)
  function update(hostile,challengers=[],captured=false){
    // Banner contention and an attack on the outer guard posts are distinct
    // starts. Walking through the yard alone does not start a siege.
    const intruders=new Set()
    for(const h of challengers)if(inYard(h))intruders.add(h.id)
    let engaged=false
    for(const [i,a] of guards.entries()){
      if(a.hp<hp[i]||intruders.has(a.foe))engaged=true
      hp[i]=a.hp
    }
    active=!captured&&(!!hostile||intruders.size>0&&(active||engaged))
    for(const a of guards)a.siegeHeld=active
    return alive()
  }
  return {
    update,
    get active(){return active},
    get alive(){return alive()},
    guardIds:Object.freeze(guards.map(a=>a.id))
  }
}
