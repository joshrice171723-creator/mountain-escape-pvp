import {shortcutLanding,linkTicks} from './grid-links.js'
import {pathTo,clearLine} from './navigation.js'
import assert from 'node:assert/strict'
import data from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {Game} from './game.js'
import {shortcuts,pilotLanes,pilotShortcut,pilotClear} from './pilot-ground.js'
import {requiredLevel,summitAllowed} from './district-high-gates.js'

const districts=[...data.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
const levels=[[5,12],[8,16],[10,20],[14,23],[18,27],[21,30],[24,33],[28,36],[30,40],[32,44],
  [35,48],[38,50],[40,54],[43,57],[46,60],[50,64],[53,68],[56,72],[60,76],[65,80]]
const totals=new Map(),failures=[]
const dt=.6, gap=([x,z],[u,v])=>Math.hypot(x-u,z-v)
const length=path=>path.slice(1).reduce((sum,p,i)=>sum+gap(p,path[i]),0)
const close=(a,b,eps=.00051)=>assert(Math.abs(a-b)<=eps,a+' differs from '+b)
const here=a=>[a.x,a.z]
const point=([x,z])=>({x,z})

function audit(r){
  const {id,level,ordinary_XZY:path,travel_XZY:cross}=r
  const survey=districts.find(d=>d.district===r.district).survey
  const lane=pilotLanes.find(l=>l.name===id+' ordinary')
  assert.equal(lane?.width,r.ordinary_width_u)
  assert.deepEqual(lane.points_XZY,path)
  assert.equal(r.direction,'Both')
  assert.equal(level,levels[Number(id.slice(2,4))-1][id.endsWith('A')?0:1])
  assert.equal(pilotShortcut(id,level,false).route,r)
  assert(!pilotShortcut(id,level-1,false).ok&&pilotShortcut(id,level,false).ok)
  assert.deepEqual(pilotShortcut(id,level,true),pilotShortcut(id,level))
  assert(!pilotShortcut(id,level-1,true).ok)
  for(const i of [0,-1])close(gap(path.at(i),cross.at(i)),0)
  // Survey run time uses horizontal distance. Gameplay also charges for grade and ticks.
  close(length(path),r.ordinary_u)
  close(length(r.shortcut_XZY),r.shortcut_u)
  close(r.ordinary_u/6.5,r.ordinary_run_s,.0051)
  close(r.shortcut_u/6.5+r.animation_overhead_s,r.action_s,.0051)
  close(r.ordinary_run_s-r.action_s,r.saved_run_s,.011)
  assert(r.shortcut_u<r.ordinary_u&&r.saved_run_s>0)
  if(r.purpose==='Patrol bypass'){
    const patrol=survey.construction.patrols.find(p=>p.id===r.anchor)
    assert(patrol?.members.length&&patrol.duration_s>0,'missing patrol '+r.anchor)
    close(gap(patrol.home_XZ,r.anchor_XZ),0)
  }
  // Sample intermediate travel too. A low-level action must never enter a gated finish.
  for(const [line,rank] of [[path,1],[cross,level]]){
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[u,v]=line[i],count=Math.ceil(gap(line[i-1],line[i])/.25)
      for(let j=0;j<=count;j++){
        const a=x+(u-x)*j/count,b=z+(v-z)*j/count
        assert(requiredLevel(a,b)<=rank,'restricted finish '+a+','+b)
      }
    }
  }
}

function compare(r,reverse){
  const path=r.ordinary_XZY.slice()
  if(reverse)path.reverse()
  const g=new Game({server:true,shared:true}),a=g.hero,start=path[0],end=path.at(-1)
  g.iceMember=true
  Object.assign(a,point(start),{player:true,upper:false,route:null})
  g.actors=[a];g.rivals=[];g.running=true;g.agilityLevel=1
  assert(!pilotClear(...start.slice(0,2),...end.slice(0,2)),'ungated direct line')
  const origin=shortcutLanding(...start),destination=shortcutLanding(...end)
  const walk=pathTo(origin.x,origin.z,destination.x,destination.z)
  assert.deepEqual(walk.at(-1),destination)
  let previous=origin
  for(const p of walk){
    assert(clearLine(previous.x,previous.z,p.x,p.z),'bank path blocked')
    previous=p
  }
  const steps=Math.ceil(walk.length/2)
  Object.assign(a,origin,{route:null})
  g.agilityLevel=r.level-1
  g.agilityXP=20*(g.agilityLevel-1)**2
  a.boosts={agility:99}
  assert(!g.useShortcut(r.id,99),'boost bypass')
  g.agilityLevel=r.level+30
  g.agilityXP=20*(g.agilityLevel-1)**2
  g.combatTimer=8
  g.agilityHit()
  assert(g.useShortcut(r.id),g.events.at(-1)?.text)
  assert.equal(g.combatTimer,8,'Escape cleared combat')
  let ticks=0
  while(g.shortcut&&ticks<1000){g.tickShortcut(dt);ticks++}
  assert.equal(ticks,linkTicks(r.action_s))
  close(gap(here(a),here(destination)),0)
  assert(ticks<steps,'no timed advantage')
  const t=totals.get(r.purpose)??{runs:0,detour:0,action:0}
  t.runs++;t.detour+=steps;t.action+=ticks
  totals.set(r.purpose,t)
}

// Removing the trunk must preserve both the direct crossing and the old trail.
assert(!shortcuts.some(r=>r.id==='AG07A'))
const westwatch=pilotLanes.find(l=>l.name==='Westwatch footpath')
assert.equal(westwatch.width,3)
assert.equal(westwatch.points_XZY.length,6)
for(const line of [westwatch.points_XZY,[...westwatch.points_XZY].reverse()]){
  const [x,z]=line[0],[u,v]=line.at(-1)
  assert(pilotClear(x,z,u,v))
  for(let i=1;i<line.length;i++)assert(pilotClear(...line[i-1].slice(0,2),...line[i].slice(0,2)))
}
assert.equal(shortcuts.length,8)
assert.equal(new Set(shortcuts.map(r=>r.id)).size,8)
for(const r of shortcuts){
  let stage='survey'
  try{
    audit(r)
    for(const reverse of [false,true]){
      stage=reverse?'return':'outbound'
      compare(r,reverse)
    }
  }catch(e){failures.push(r.id+' '+stage+' '+e.message.slice(0,130))}
}
for(const [purpose,t] of totals)console.log(purpose,t.runs,'runs, mean seconds ordinary / shortcut',
  (t.detour*dt/t.runs).toFixed(2),(t.action*dt/t.runs).toFixed(2))
console.log('Patrol checks cover assigned routes only. No live encounter outcomes measured.')
if(failures.length){console.error(failures.join('\n'));process.exitCode=1}
else assert.deepEqual([...totals.values()].map(t=>t.runs).sort((a,b)=>a-b),[16])

// Check all restricted peaks in the active data, including the two outside the pilot.
for(const [name,level] of [['Red Divide',25],['Cloudstep',55],['Glacier Spine',75]]){
  const m=data.districts.flatMap(d=>d.survey.climbs).find(c=>c.name===name)
  assert.equal(requiredLevel(m.peak.x,m.peak.z),level,name)
  for(const t of m.trails){
    const [x,z]=t.gate_XZY,[u,v]=t.waypoints_XZ_trailY_groundY[t.gate_index+1]
    assert(!summitAllowed({x,z},u,v,level-1),t.name+' uphill bypass')
    assert(summitAllowed({x,z},u,v,level)&&summitAllowed({x:u,z:v},x,z,1),t.name+' return')
  }
}
