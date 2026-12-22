import {pursuitFloor} from './dungeons.js'
import {walkable,clearLine,gridSize,gridSweep} from './navigation.js'

// Width in world units. Static player paths already allow a normal footstep.
export function monsterWidth(a){
  return a.species&&!a.player&&!a.rosterId?gridSize(a):.8
}
export function pursuitMode(a){
  if(!a.species||a.player||a.rosterId||a.boss||a.dragonType||a.wardIndex!=null||a.kind==='Boss'||a.kind==='Mini-boss'||a.vaultGuardian)return 'full'
  return a.style==='melee'?'direct':'firing'
}

export function greedyStep(a,b){
  if(!!a.upper!==!!b.upper||a.floor!=null&&b.floor!=null&&a.floor!==b.floor)return null
  const dx=b.x-a.x,dz=b.z-a.z,X=Math.abs(dx),Z=Math.abs(dz)
  const r=(gridSize(a)+gridSize(b)-2)/2
  const overlap=Math.max(X,Z)<=r
  const sx=Math.sign(dx)||1,sz=Math.sign(dz)||1
  // Leave a shared footprint by its nearest edge. Large bodies may need
  // several rounds before the target clears the last occupied cell.
  const axes=X>=Z?[[sx,0],[0,sz]]:[[0,sz],[sx,0]]
  const choices=overlap?[...axes.map(([x,z])=>[-x,-z]),...axes]:[[sx,sz],...axes]
  for(const [u,v] of choices){
    if(!overlap&&((u&&X<=r)||(v&&Z<=r)))continue
    const next=Math.max(Math.abs(dx-u),Math.abs(dz-v))
    if(overlap?next<=Math.max(X,Z):next<=r)continue
    const x=a.x+u,z=a.z+v
    if(gridSweep(a,a.x,a.z,x,z,!!a.upper))return {x,z}
  }
  return null
}
const floors=new WeakMap()
export function sameOpenFloor(a,x,z){
  if(a.x<5000)return false
  const r=monsterWidth(a)/2
  let t=floors.get(a)
  if(!t||Math.abs(a.x-t.x)>t.w/2-r||Math.abs(a.z-t.z)>t.d/2-r){
    t=pursuitFloor(a.x,a.z,r)
    if(!t)return false
    floors.set(a,t)
  }
  return Math.abs(x-t.x)<=t.w/2-r&&Math.abs(z-t.z)<=t.d/2-r
}
// Recheck local obstruction every round, including edits under stationary targets.
export function holdPosition(a){
  a.route=null
}
// Sweep both shoulders at the next position. Keep the centre segment check
// separate so a thin barrier cannot be skipped in a long simulation step.
export function fitsApproach(a,x,z,direct=true){
  const r=monsterWidth(a)/2,dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz)
  if(!d||!direct&&r<=.5)return true
  const sx=-dz*r/d,sz=dx*r/d
  const open=(u,v)=>r>1?clearLine(x,z,u,v,!!a.upper):walkable(u,v,!!a.upper)
  const left=open(x+sx,z+sz),right=open(x-sx,z-sz)
  // Routed actors may round one corner. Check a full body width toward
  // the open side when a path waypoint lies right on the wall.
  if(!direct)return left&&right||left&&open(x+2*sx,z+2*sz)||right&&open(x-2*sx,z-2*sz)
  return left&&right&&
    open(x+dx*r/d,z+dz*r/d)
}
export function withinDetour(a,b,steps,extra){
  let len=0,p=a
  for(const q of steps){len+=Math.hypot(q.x-p.x,q.z-p.z);p=q}
  return len<=Math.hypot(b.x-a.x,b.z-a.z)+extra
}
