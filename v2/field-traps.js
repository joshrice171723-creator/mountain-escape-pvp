import {combatDistance,applyRoot} from './combat-grid.js'
import {walkable,clearLine} from './navigation.js'
import {instanceAt,GATES} from './instances.js'
import {FLIGHTS,GLIDER} from './glider.js'
import {ICE_GATES,ICE_WALL_Z,ICE_GATE_HALF} from './ice-gates.js'
import {WAYPOINTS} from './waypoints.js'
import {shortcuts,ascents,pilotTravel} from './pilot-ground.js'
import {zoneLevel} from './pvp-zones.js'
import {combatOpen,multiAt} from './combat-areas.js'
import {inVenue} from './duel-venue.js'
import {requiredLevel} from './district-high-gates.js'
import {breakConcealment} from './mastery-visibility.js'
import data from './district-data.json' with {type:'json'}

export const TRAP_TYPES=[
  ['rope','Rope',10,1,'Root for 1.5s','thread'],
  ['tripwire','Tripwire',20,1.5,'Slow by 40% for 4s','jewelWire'],
  ['caltrops','Caltrops',25,2,'5% health over 5s of movement','ironBar'],
  ['net','Hunting net',35,2,'Root for 2.5s','thread','thread'],
  ['smoke','Smoke pot',40,3,'Block new targets for 5s','coal'],
  ['poison','Poison spikes',45,1.5,'1% health every 3s for 15s','venom'],
  ['frost','Frost rune',55,2,'Root for 3s','sapphire'],
  ['rock','Rock release',60,4,'Surveyed downhill lane. 3s warning, then 15% health once','ironBar','ironBar'],
  ['binding','Binding circle',70,3,'Root up to three in multi for 2s','amethyst'],
  ['decoy','Spectral decoy',80,1,'False silhouette for 6s','onyx']
].map(([id,name,level,radius,effect,...reagents])=>({id,name,level,radius,effect,materials:['logs','strap',...reagents],disabled:false}))
const types=new Map(TRAP_TYPES.map(t=>[t.id,t]))
export function registerTrapItems(item,items={}){
  for(const id of ['strap','thread','venom','sapphire','amethyst','onyx']){
    if(!items[id])item(id,id[0].toUpperCase()+id.slice(1),5,'raw','ore','Field trap material.',1,null,{}, {requirement:null,trapMaterial:true})
  }
}

const protectedPoints=[...GATES,...FLIGHTS,GLIDER,...Object.values(WAYPOINTS)]
for(const g of GATES)protectedPoints.push({x:g.toX,z:g.toZ})
for(const x of ICE_GATES)for(const offset of [-ICE_GATE_HALF,0,ICE_GATE_HALF])protectedPoints.push({x:x+offset,z:ICE_WALL_Z})
function protect(point){
  if(point)protectedPoints.push({x:point[0],z:point[1]})
}
for(const route of [...shortcuts,...ascents]){
  protect(route.travel_XZY?.[0])
  protect(route.travel_XZY?.at(-1))
}
for(const {survey} of data.districts){
  protectedPoints.push(...survey.spawns)
  for(const climb of survey.climbs)for(const trail of climb.trails)protect(trail.gate_XZY)
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// Survey points are [x,z,trail elevation,ground elevation]. Keep each segment
// separate so a rolling rock cannot turn corners or cross a trail switchback.
const lanes=[]
for(const {survey} of data.districts)for(const climb of survey.climbs)for(const trail of climb.trails){
  const points=trail.waypoints_XZ_trailY_groundY
  for(let i=1;i<points.length;i++){
    const [high,low]=points[i][2]>points[i-1][2]?[points[i],points[i-1]]:[points[i-1],points[i]]
    if(high[2]<=low[2])continue
    const length=Math.hypot(low[0]-high[0],low[1]-high[1])
    if(length<4)continue
    lanes.push({name:trail.name,high,low,length,half:trail.width/2,
      dx:(low[0]-high[0])/length,dz:(low[1]-high[1])/length})
  }
}
function downhillLane(t){
  const start=pilotTravel(t.x,t.z)
  if(!Number.isFinite(start))return null
  for(const lane of lanes){
    const {high,length,half,dx,dz}=lane
    const x=t.x-high[0],z=t.z-high[1],along=x*dx+z*dz
    if(along<-.001||along+t.radius>length+.001||Math.abs(x*dz-z*dx)>half)continue
    const endX=t.x+t.radius*dx,endZ=t.z+t.radius*dz
    if(!clearLine(t.x,t.z,endX,endZ))continue
    let last=start
    for(let i=1;i<=t.radius;i++){
      const y=pilotTravel(t.x+i*dx,t.z+i*dz)
      if(!Number.isFinite(y)||y>last){last=null;break}
      last=y
    }
    if(last!=null&&last<start)return lane
  }
  return null
}
function downhillTarget(t,b){
  const {high,dx,dz,half}=t.lane
  const y=pilotTravel(b.x,b.z)
  return combatDistance(t,b)<=t.radius&&Number.isFinite(y)&&y<pilotTravel(t.x,t.z)&&
    (b.x-t.x)*dx+(b.z-t.z)*dz>0&&Math.abs((b.x-high[0])*dz-(b.z-high[1])*dx)<=half&&
    clearLine(t.x,t.z,b.x,b.z)
}
const byHero=new WeakMap()
let serial=0
function owner(game){
  const h=game.hero
  if(!byHero.has(h))byHero.set(h,{game,traps:[],effects:[],action:null})
  return byHero.get(h)
}
function nearby(game){
  const result=[]
  for(const actor of game.trapActors??game.actors){
    const state=byHero.get(actor)
    if(state)for(const trap of state.traps)if(distance(game.hero,trap)<=72)result.push(trap)
  }
  return result
}
function remove(trap){
  const list=trap.owner.traps,index=list.indexOf(trap)
  if(index>=0)list.splice(index,1)
}
function wild(p){
  return p.z<0&&!inVenue(p)&&instanceAt(p.x)==='wild'&&p.shortcutY==null&&!p.upper&&p.towerY==null&&p.galleryY==null
}
function usable(game,t,reach){
  const h=game.hero
  return h.hp>0&&!game.shortcut&&!game.inDuel()&&wild(h)&&wild(t)&&
    game.agilityLevel>=types.get(t.type).level&&distance(h,t)<=reach&&
    zoneLevel('wild',h.z)===zoneLevel('wild',t.z)&&clearLine(h.x,h.z,t.x,t.z)
}
function bypass(t){
  // Keep a walkable arc outside the footprint on at least one side.
  const r=t.radius+.8
  for(let start=0;start<8;start++){
    let last=null,ok=true
    for(let i=start;i<=start+8;i++){
      const angle=i*Math.PI/8,x=t.x+r*Math.sin(angle),z=t.z+r*Math.cos(angle)
      if(!walkable(x,z)||!wild({x,z})||last&&!clearLine(last.x,last.z,x,z)){ok=false;break}
      last={x,z}
    }
    if(ok)return true
  }
  return false
}
function site(game,t){
  return usable(game,t,3)&&walkable(t.x,t.z)&&requiredLevel(t.x,t.z)<=game.agilityLevel&&
    (t.type!=='binding'||multiAt(t))&&!protectedPoints.some(p=>distance(p,t)<12+t.radius)&&
    !nearby(game).some(p=>p!==t&&distance(p,t)<Math.max(4,p.radius+t.radius))&&bypass(t)
}
function inventory(game,recipe){
  const bag=game.bag.slice()
  for(const id of recipe.materials){
    const i=bag.indexOf(id)
    if(i<0)return null
    bag.splice(i,1)
  }
  return bag
}
export function fieldTrap(game,type,x,z){
  const s=owner(game),h=game.hero
  const reject=message=>{game.log(message);return false}
  if(s.action||game.shortcutBusy?.())return reject('Finish your current action first.')
  let trap,remaining
  if(type==='disarm'){
    trap=nearby(game).find(t=>t.id===x)
    if(!trap||!['armed','arming'].includes(trap.state)||!usable(game,trap,2))return reject('Check disarm distance and Agility.')
    remaining=1
  }else{
    const recipe=types.get(type)
    if(!recipe||recipe.disabled||!Number.isFinite(x)||!Number.isFinite(z))return reject('No approved placement here.')
    if(s.traps.length>=3)return reject('Three traps are already active.')
    x=Math.floor(x)+.5;z=Math.floor(z)+.5
    trap={id:++serial,type,x,z,radius:recipe.radius,state:'placing',remaining:1.5,owner:s}
    if(type==='rock'){
      trap.lane=downhillLane(trap)
      if(!trap.lane)return reject('Choose the high end of a surveyed downhill trail segment.')
    }
    if(!site(game,trap))return reject('Check Agility, reach, open ground and protected areas.')
    if(!inventory(game,recipe))return reject('Need '+recipe.materials.join(' + ')+'.')
    s.traps.push(trap)
    remaining=1.5
  }
  s.action={trap,kind:type==='disarm'?'disarm':'place',remaining,x:h.x,z:h.z}
  return true
}
function advanceAction(s,dt){
  const {game,action}=s,{trap,kind}=action,place=kind==='place'
  const valid=distance(game.hero,action)<.1&&trap.owner.traps.includes(trap)&&
    usable(game,trap,place?3:2)&&!game.shortcutBusy?.()&&(place||['armed','arming'].includes(trap.state))
  action.remaining-=dt
  if(place)trap.remaining=action.remaining
  if(valid&&action.remaining>1e-8)return
  s.action=null
  if(!place){if(valid)remove(trap);return}
  const bag=valid&&site(game,trap)&&inventory(game,types.get(trap.type))
  if(!bag){remove(trap);return}
  game.bag.splice(0,game.bag.length,...bag)
  trap.state='arming';trap.remaining=2
  game.save?.()
}
function legal(game,b){
  const a=game.hero
  return a!==b&&a.hp>0&&b.hp>0&&!b.species&&!b.dormant&&!b.merchant&&wild(a)&&wild(b)&&
    !game.inDuel()&&!byHero.get(b)?.game.inDuel()&&game.canFight(b)&&combatOpen(a,b)
}
// Test the intermediate tile before a runner can spend the second step.
export function triggerStep(game,a){
  if(!wild(a)||a.merchant)return
  if(!game.trapActors&&!game.fieldTraps?.length&&!byHero.get(game.hero)?.traps.length)return
  for(const actor of game.trapActors??game.actors){
    const s=byHero.get(actor)
    if(!s||s.game.hero===a||!s.traps.length)continue
    for(const t of [...s.traps]){
      if(t.state==='armed'&&combatDistance(a,t)<=t.radius&&legal(s.game,a))trigger(s,t)
    }
  }
}
function trigger(s,t){
  const g=s.game,h=g.hero
  const targets=g.actors.filter(b=>combatDistance(b,t)<=t.radius&&legal(g,b)&&(t.type!=='rock'||downhillTarget(t,b))&&
    (t.type!=='binding'||multiAt(b)&&multiAt(h))&&clearLine(t.x,t.z,b.x,b.z))
    .sort((a,b)=>distance(a,t)-distance(b,t)).slice(0,t.type==='binding'?3:1)
  if(!targets.length)return
  for(const b of targets){
    if(!combatOpen(h,b,true))continue
    breakConcealment(h)
    if(!b.skull&&!b.aggro[h.id]&&!h.aggro[b.id])h.skull=120
    h.aggro[b.id]=15
    g.combatTimer=8
    byHero.get(b)?.game.log(types.get(t.type).name+' triggered.')
    if(t.type==='rock'){
      t.state='warning';t.remaining=3;t.victim=b
      byHero.get(b)?.game.log('Rock release in 3 seconds. Move out of the downhill lane.')
      g.log('Rock release in 3 seconds on '+t.lane.name+'.')
      return
    }
    const root={rope:1.5,net:2.5,frost:3,binding:2}[t.type]
    if(root)applyRoot(b,root)
    if(t.type==='tripwire'&&!b.immunity&&!b.slow){b.slow=4;b.slowFactor=.6}
    if(t.type==='caltrops'||t.type==='poison'){
      s.effects=s.effects.filter(e=>e.b!==b||e.type!==t.type)
      s.effects.push({type:t.type,b,elapsed:0,ticks:0,paid:0,x:b.x,z:b.z,hp:b.maxHp})
    }
  }
  if(t.type==='smoke'||t.type==='decoy'){t.state=t.type;t.remaining=t.type==='smoke'?5:6}
  else remove(t)
}
function damage(game,e,dt){
  const {b}=e
  if(!game.actors.includes(b)||!legal(game,b))return false
  const moved=distance(e,b)>.001
  e.x=b.x;e.z=b.z
  if(e.type==='poison'||moved)e.elapsed+=dt
  const period=e.type==='poison'?3:1
  while(e.ticks<5&&e.elapsed+1e-8>=(e.ticks+1)*period){
    if(!legal(game,b)||!combatOpen(game.hero,b,true))return false
    const due=Math.round(e.hp*.01*++e.ticks)
    if(due>e.paid)game.trapDamage(game.hero,b,due-e.paid)
    e.paid=due
  }
  return e.ticks<5
}
export function smokeBlocked(a,b){
  const game=byHero.get(a)?.game??byHero.get(b)?.game
  if(!game)return false
  const dx=b.x-a.x,dz=b.z-a.z
  return nearby(game).some(t=>{
    if(t.state!=='smoke')return false
    const f=Math.max(0,Math.min(1,((t.x-a.x)*dx+(t.z-a.z)*dz)/(dx*dx+dz*dz||1)))
    return Math.hypot(t.x-a.x-f*dx,t.z-a.z-f*dz)<=t.radius
  })
}
export function trapSnapshot(game){
  const s=owner(game),a=s.action
  return {fieldTraps:nearby(game).map(({id,type,x,z,radius,state,remaining,lane})=>({id,type,x,z,radius,state,remaining,
    ...(lane?{lane:lane.name,downhillX:x+radius*lane.dx,downhillZ:z+radius*lane.dz}:{})})),
    trapAction:a?{id:a.trap.id,kind:a.kind,remaining:a.remaining}:null}
}
export function tickTraps(game,dt){
  if(!(dt>0&&Number.isFinite(dt)))return
  const s=owner(game)
  if(!game.hero.hp||game.inDuel()){clearTraps(game);return}
  s.effects=s.effects.filter(e=>damage(game,e,dt))
  for(const t of [...s.traps]){
    if(distance(game.hero,t)>60||game.area!=='wild'){remove(t);continue}
    if(t.state==='placing')continue
    t.remaining-=dt
    if(t.remaining<=1e-8){
      if(t.state==='warning'){
        const b=t.victim
        remove(t)
        if(game.actors.includes(b)&&legal(game,b)&&downhillTarget(t,b)&&combatOpen(game.hero,b,true))
          game.trapDamage(game.hero,b,Math.round(b.maxHp*.15))
        continue
      }
      if(t.state==='arming'){t.state='armed';t.remaining=180}
      else {remove(t);continue}
    }
    if(t.state==='armed')trigger(s,t)
  }
  if(s.action)advanceAction(s,dt)
  Object.assign(game,trapSnapshot(game))
}
export function clearTraps(game){
  const s=byHero.get(game.hero)
  if(s){s.traps.length=0;s.effects.length=0;s.action=null}
  byHero.delete(game.hero)
  game.fieldTraps=[];game.trapAction=null
}
