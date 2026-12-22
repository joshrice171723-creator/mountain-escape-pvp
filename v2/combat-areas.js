import {RIFTS} from './geography.js'
import {PRISON_CENTER} from './prison-site.js'
import {instanceAt} from './instances.js'

export const multiAreas=[...RIFTS.map(([x,z])=>({x,z,r:30})),{...PRISON_CENTER,r:32}]
export function multiAt(a){
  if(instanceAt(a.x)!=='wild')return true
  return multiAreas.some(p=>(a.x-p.x)**2+(a.z-p.z)**2<=p.r*p.r)
}
// Both participants must stand in multi to share a fight.
// Actor identity keeps simultaneous sessions on the same server lock.
import {protectedWinner} from './winner.js'
export {protectedWinner,protectWinner,startAttack} from './winner.js'
const locks=new WeakMap()
export function combatOpen(a,b,claim=false,now=Date.now()){
  if(protectedWinner(b,now))return false
  if(multiAt(a)&&multiAt(b))return true
  const busy=(p,q)=>{
    const lock=locks.get(p)
    return lock&&lock.until>now&&lock.other!==q&&lock.other.hp>0&&
      lock.other.aggro===lock.otherState&&p.aggro===lock.state&&lock.other.z<0
  }
  if(busy(a,b)||busy(b,a))return false
  if(claim){
    const set=(p,q)=>locks.set(p,{other:q,until:now+6000,state:p.aggro,otherState:q.aggro})
    set(a,b);set(b,a)
  }
  return true
}
