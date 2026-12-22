import {cloudPaths} from './district-cloud.js'
import batch from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {townCourse} from './district-course.js'

const maximum=99, capXP=20*(maximum-1)**2, cooldown=300000
const permanent=level=>Number.isInteger(level)?Math.min(maximum,Math.max(1,level)):1
const total=xp=>Number.isSafeInteger(xp)&&xp>=0?Math.min(xp,capXP):0
export const agilityThreshold=level=>20*(permanent(level)-1)**2
export const levelForAgility=xp=>1+Math.floor(Math.sqrt(total(xp)/20))

// Call only while resting or walking. The movement system owns energy drain.
export function recoveryRate(level,walking,locked){
  return (walking?2.5:5)*(locked?1:1+.15*(permanent(level)-1)/98)
}

const marks=townCourse.slice(0,-1)
const wrap=i=>(i+marks.length)%marks.length
const courseKey=(i,direction)=>'course:'+(1+wrap(direction===1?i:i-1))
const districts=[...batch.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
// Keep the original terrain survey. Use the accessible approaches for the
// course, signs and travel overlay. Neither route adds permission to an edge.
export function playableTrail(peak,i){
  if(peak.name==='Cloudstep')return cloudPaths[i]
  const path=peak.trails[i].waypoints_XZ_trailY_groundY
  if(peak.name==='Stormback'&&i===1){
    // The east face has a ten-unit drop. Join the southern trail, then
    // cross the level bench to the eastern switchbacks.
    return [[-283.5,-490.5],[-284.5,-490.5],[-284.5,-487.5],[-290.5,-487.5],[-290.5,-480.5],
      ...peak.trails[0].waypoints_XZ_trailY_groundY.slice(0,19),
      [-351.5,-511.5],[-345.5,-511.5],[-339.5,-511.5],[-333.5,-511.5],
      [-328.5,-512.5],...path.slice(22)]
  }
  if(peak.name==='Rime Stair'&&i===0){
    // The ice wall seals the former southern approach. Start on the ice
    // field, share the north ascent and take the western summit loop.
    return [[48.5,-986.5],[53.5,-981.5],[58.5,-976.5],[65.5,-970.5],
      [70.5,-965.5],[75.5,-960.5],...peak.trails[1].waypoints_XZ_trailY_groundY.slice(2,35),
      [103.5,-919.5],[103.5,-915.5],[101.5,-912.5],...path.slice(38)]
  }
  return path
}
const trails=districts.flatMap(d=>d.survey.climbs.flatMap(c=>c.trails.map((trail,i)=>({
  key:'summit:'+c.name+':'+(i+1),name:trail.name,required:Math.max(1,c.agility),
  width:trail.width,
  points:playableTrail(c,i).map(([x,z])=>({x,z}))
}))))
const rewardKeys=['lap:yard','lap:balcony','lap:bell','lap:wheel','lap:signal','course:loop',...marks.map((_,i)=>courseKey(i,1)),...trails.map(t=>t.key)]

export function sanitizeAgilityRewards(value){
  const clean={}
  if(!value||typeof value!=='object'||Array.isArray(value))return clean
  for(const key of rewardKeys){
    if(!Object.hasOwn(value,key))continue
    const stamp=value[key]
    if(Number.isSafeInteger(stamp)&&stamp>=0&&stamp<=8640000000000000)clean[key]=stamp
  }
  return clean
}

// Never restore partial attempts from a save, a reconnect or a client packet.
// Persist only the XP total and the last award time for each canonical route.
const attempts=new WeakMap()
export function resetAgilityAttempt(g){
  attempts.delete(g)
  g.agilityProgress=null
}

function grant(g,key,amount,now){
  const last=g.agilityRewards[key]
  if(!Number.isSafeInteger(now)||now<0||last!=null&&now-last<cooldown)return 0
  const before=g.agilityXP
  g.agilityXP=Math.min(capXP,before+amount)
  g.agilityLevel=levelForAgility(g.agilityXP)
  g.agilityRewards[key]=now
  return g.agilityXP-before
}

const distance=(p,x,z)=>Math.hypot(p.x-x,p.z-z)
const courseRadius=.48
// A surveyed mark can lie at a tile corner. Its nearest center is then 0.707 units away.
const atMark=(p,x,z)=>distance(p,x,z)<=courseRadius||
  Math.abs(x%1)===.5&&Math.abs(z%1)===.5&&Math.abs(p.x-x)<=.5&&Math.abs(p.z-z)<=.5
function start(g,x,z,dx,dz){
  if(z>=0)return
  for(const t of trails){
    if(g.agilityLevel<t.required||!atMark(t.points[0],x,z))continue
    const [a,b]=t.points
    if((b.x-a.x)*dx+(b.z-a.z)*dz<=0)continue
    return {...t,kind:'summit',index:0,dir:1,done:0,total:2*(t.points.length-1),best:0}
  }
}

const nextIndex=a=>a.kind==='course'?wrap(a.index+a.dir):a.index+a.dir
function report(g,a){
  const index=nextIndex(a),{x,z}=a.points[index]
  g.agilityProgress={kind:a.kind,name:a.name,completed:a.done,total:a.total,
    returning:a.kind==='summit'&&a.dir<0,next:a.kind==='course'?{x,z,index}:{x,z}}
}

function interrupted(g,h){
  return !h||h.hp<=0||h.dead>0||h.root>0||h.upper||h.towerY!=null||
    g.shortcut||g.shortcutLock>0||g.combatTimer>0||g.targetId!=null||
    g.ownerReview?.active||g.inDuel?.()||g.area!=null&&g.area!=='wild'||
    g.pendingStrikes?.some(s=>s.a===h||s.b===h)
}

// Call once after each authoritative movement tick, including idle/combat ticks.
// Previous X/Z must be the actual pre-tick position. All time intervals are seconds.
export function observeAgility(g,previousX,previousZ,dt){
  const h=g.hero
  g.agilityXP=total(g.agilityXP)
  g.agilityLevel=levelForAgility(g.agilityXP)
  let a=attempts.get(g)
  if(interrupted(g,h)||![previousX,previousZ,h.x,h.z,dt].every(Number.isFinite)||
      dt<=0||dt>1||a&&(a.hero!==h||a.x!==previousX||a.z!==previousZ||a.xp!==g.agilityXP)){
    resetAgilityAttempt(g)
    return 0
  }
  const dx=h.x-previousX,dz=h.z-previousZ,step=Math.hypot(dx,dz)
  if(step>6.5*dt+1e-6){
    resetAgilityAttempt(g)
    return 0
  }
  if(step<1e-9)return 0
  if(!a){
    a=start(g,previousX,previousZ,dx,dz)
    if(!a)return 0
    a.hero=h
    g.agilityRewards=sanitizeAgilityRewards(g.agilityRewards)
    attempts.set(g,a)
    report(g,a)
  }
  const next=nextIndex(a),from=a.points[a.index],to=a.points[next]
  const ux=to.x-from.x,uz=to.z-from.z,length=Math.hypot(ux,uz)
  const along=((h.x-from.x)*ux+(h.z-from.z)*uz)/length
  const lateral=Math.abs((h.x-from.x)*uz-(h.z-from.z)*ux)/length
  const course=a.kind==='course'
  // Cumulative reversal, not per-frame delta, detects slow backtracking.
  if(lateral>a.width/2+.001||along<a.best-.55||along>length+.55&&!atMark(to,h.x,h.z)){
    resetAgilityAttempt(g)
    return 0
  }
  a.best=Math.max(a.best,along)
  a.x=h.x
  a.z=h.z
  a.xp=g.agilityXP
  if(!atMark(to,h.x,h.z)&&along<length-1e-6)return 0

  const now=g.agilityNow?.()??Date.now()
  let earned=course?grant(g,courseKey(a.index,a.dir),30,now):0
  a.index=next
  a.done++
  a.best=0
  a.xp=g.agilityXP
  if(a.done===a.total){
    earned+=grant(g,course?'course:loop':a.key,120,now)
    resetAgilityAttempt(g)
  }else{
    if(!course&&a.index===a.points.length-1)a.dir=-1
    report(g,a)
  }
  return earned
}
