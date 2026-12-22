import batch from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}

const windowMs=90_000
const sightSquared=44**2 // Same near-actor radius as Realm.snapshot.
const districts=[...batch.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
const plans=districts.map(d=>({
  id:d.routes[0].route_id.slice(0,2),bounds:d.bounds_XZ,
  allowance:Math.round(d.rival_cap*.7)
}))

function idle(a,players){
  if(a.foe||a.moving||a.returning||a.pickup||a.shopTarget||a.dead>0||a.hp<=0||
    a.attack>0||a.hurt>0||a.retreat>0||a.combatTimer>0||a.poison>0||a.root>0)return false
  for(const id in a.aggro)if(a.aggro[id]>0)return false
  for(const hero of players){
    if(hero.foe===a.id||hero.targetId===a.id||hero.aggro?.[a.id]>0)return false
    if((hero.x-a.x)**2+(hero.z-a.z)**2<=sightSquared)return false
  }
  return true
}

// Each realm owns its clock history. Reconnecting replaces the hero object,
// while its persistent account ID still occupies the same district entry.
export function createRivalCaps(){
  const groups=new Map(plans.map(p=>[p.id,{...p,seen:new Map(),residents:[]}]))
  return function update(actors,players,nowMs){
    if(!Number.isFinite(nowMs))throw new TypeError('Rival caps require a millisecond clock')
    for(const group of groups.values()){
      group.residents.length=0
      for(const [id,last] of group.seen)if(nowMs-last>=windowMs)group.seen.delete(id)
    }
    for(const hero of players){
      if(hero.id==null||hero.inactive||hero.player===false)continue
      // The center line belongs to the east. Depth boundaries stay in the
      // shallower band, consistent with pvpLevel. Town starts at Z zero.
      for(const group of groups.values()){
        const [w,n,e,s]=group.bounds
        if(hero.x>=w&&(hero.x<e||e===425&&hero.x===e)&&hero.z>=n&&hero.z<s){
          group.seen.set(hero.id,nowMs)
          break
        }
      }
    }
    for(const a of actors){
      if(a.rosterId||!a.homeId||a.species||a.player||a.districtRole&&a.districtRole!=='rival')continue
      groups.get(a.districtId)?.residents.push(a)
    }
    let changed=false
    for(const {residents,seen,allowance} of groups.values()){
      const target=Math.max(0,allowance-seen.size)
      let active=0
      for(const a of residents)if(!a.dormant)active++
      // Keep established residents in roster order. Protected actors can
      // temporarily exceed the target. Retry them on the next update.
      for(let i=residents.length-1;i>=0&&active>target;i--){
        const a=residents[i]
        if(a.dormant||!idle(a,players))continue
        a.dormant=true
        active--
        changed=true
      }
      for(let i=0;i<residents.length&&active<target;i++){
        const a=residents[i]
        if(!a.dormant)continue
        a.dormant=false
        active++
        changed=true
      }
    }
    return changed
  }
}
