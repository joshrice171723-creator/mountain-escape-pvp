import {shortcutLanding,linkTicks} from './grid-links.js'
import data from './district-data.json' with {type:'json'}
import {bindIceAccess} from './ice-access.js'
import {Game} from './game.js'
import {pilotLanes,pilotTravel} from './pilot-ground.js'
import {clearLine,walkable} from './navigation.js'

const dt=.05, failures=[]
let passed=0
const point=([x,z])=>({x,z})
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const pos=a=>a.x.toFixed(2)+','+a.z.toFixed(2)
function check(ok,reason,a,b){
  if(!ok)throw Error([reason,a&&pos(a),b&&pos(b)].filter(Boolean).join(' '))
}
function test(id,run){
  try{run();passed++}
  catch(e){failures.push(id+' '+e.message.slice(0,140))}
}
function player(id,start){
  const g=new Game({server:true,shared:true})
  Object.assign(g.hero,start,{id,player:true,upper:false,cd:1000,route:null})
  // Pursuit inside Frostfields requires authenticated members on both sides.
  bindIceAccess(g,true)
  g.running=true
  g.actors=[g.hero]
  g.rivals=[]
  return g
}

function shortcut({id,level,action_s},[start,end]){
  start=shortcutLanding(start.x,start.z)
  end=shortcutLanding(end.x,end.z)
  const g=player('escape',start), a=g.hero
  check(!clearLine(start.x,start.z,end.x,end.z,false),'direct bypass',start,end)
  g.agilityLevel=level-1
  g.agilityXP=20*(g.agilityLevel-1)**2
  a.boosts={agility:99}
  check(!g.useShortcut(id,99),'boost bypass',a)
  g.agilityLevel=level
  g.agilityXP=20*(g.agilityLevel-1)**2
  g.actors.push({...end,species:'wolf',hp:10})
  check(!g.useShortcut(id),'occupied landing',end)
  g.actors.pop()
  for(const rank of [level+30,99]){
    Object.assign(a,start)
    g.agilityLevel=rank
    g.agilityXP=20*(g.agilityLevel-1)**2
    const xp=g.xp
    g.combatTimer=8
    const strike=rank===level+30?{b:a}:{a}
    g.pendingStrikes.push(strike)
    check(g.useShortcut(id),'entry '+rank+' '+g.events.at(-1)?.text,a,end)
    check(g.combatTimer===8&&g.pendingStrikes.pop()===strike,'combat state erased',a)
    check(!g.useShortcut(id)&&dist(a,start)<1e-5,'duplicate or instant',a)
    const ticks=linkTicks(action_s)
    for(let i=1;i<ticks;i++){
      if(i===Math.floor(ticks/2)){
        a.hp--
        g.emit('damage',a,{amount:1})
      }
      check(g.shortcut,'damage interrupted escape',a)
      g.tickShortcut(dt)
    }
    check(g.shortcut&&Number.isFinite(a.shortcutY)&&dist(a,end)>1e-5,'timing',a,end)
    g.tickShortcut(dt)
    check(!g.shortcut&&dist(a,end)<1e-5&&a.shortcutY==null,'arrival',a,end)
    check(g.xp===xp&&g.agilityLevel===rank,'progression changed',a)
  }
}

function chase(points){
  const runner=player('escape',points[0]), hunter=player('pursuit',points[0])
  const a=runner.hero,b=hunter.hero
  runner.rivals=[b];hunter.rivals=[a]
  runner.actors=hunter.actors=[a,b]
  hunter.target(a.id)
  let ticks=0,together=0
  function verify(old,p){
    check(!p.upper&&walkable(p.x,p.z,false)&&Number.isFinite(pilotTravel(p.x,p.z,false)),'floor '+p.id,p)
    check(dist(old,p)<=6.5*dt+1e-5&&clearLine(old.x,old.z,p.x,p.z,false),'step '+p.id,old,p)
  }
  function tick(goal){
    const oldA={x:a.x,z:a.z},oldB={x:b.x,z:b.z}
    runner.energy=hunter.energy=100
    if(goal)runner.step(a,goal,0,dt)
    if(++ticks>9)hunter.fight(b,a,dt)
    verify(oldA,a);verify(oldB,b)
    if(dist(a,oldA)>.001&&dist(b,oldB)>.001)together++
    check(hunter.targetId===a.id&&dist(a,b)<10,'lost pursuit',a,b)
  }
  for(const p of points.slice(1)){
    if(dist(a,p)<.0001)continue
    runner.walk(p.x,p.z)
    check(runner.goal&&dist(runner.goal,p)<.001,'clamped',a,p)
    const limit=ticks+100+Math.ceil(dist(a,p)*10)
    while(dist(a,p)>.0001){
      check(ticks<limit,'stalled',a,p)
      tick(runner.goal)
    }
  }
  for(let i=0;i<40&&dist(a,b)>1.8;i++)tick(null)
  check(dist(a,b)<=1.8&&clearLine(b.x,b.z,a.x,a.z,false),'melee',a,b)
  check(together>ticks*.45&&!hunter.pendingStrikes.length,'pursuit',a,b)
}

function both(label,path,run){
  for(const reverse of [false,true])test(label+(reverse?' <':' >'),()=>{
    check(path?.length>=2,'missing path')
    const points=path.map(point)
    run(reverse?points.reverse():points)
  })
}
for(const id of ['01','02','03','04','05','07','08','09','10','11','12','13','14','15','16','17','18','19','20']){
  const d=data.districts.find(d=>d.routes[0].route_id.startsWith(id))
  if(!d){failures.push(id+' missing district');continue}
  const routes=d.survey.ground_shortcuts
  const lanes=pilotLanes.filter(l=>l.districtId===id)
  test(id+' shortcut count',()=>check(routes.length===(['10','11','14','15','16','19','20'].includes(id)?1:0),'unexpected count'))
  for(const r of routes)both(r.id,r.shortcut_XZY,points=>shortcut(r,points))
  const names=[...d.routes.filter(r=>r.name!=='Crownspan'),...d.survey.construction.water.crossings].map(r=>r.name)
  names.push(...d.survey.construction.paths.filter(p=>p.points_XZY).map(p=>p.name))
  names.push(...routes.map(r=>r.id+' ordinary'))
  for(const name of names)both(id+' '+name,lanes.find(l=>l.name===name)?.points_XZY,chase)
}
console.log('District movement',passed,'passed',failures.length,'failed')
if(failures.length){console.error(failures.join('\n'));process.exitCode=1}
