import assert from 'node:assert/strict'
import data from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {cloudPaths} from './district-cloud.js'
import {Game} from './game.js'
import {clearLine,pathTo,walkable} from './navigation.js'
import {pilotTravel} from './pilot-ground.js'
import {requiredLevel} from './district-high-gates.js'

const districts=[...data.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
const peaks=districts.flatMap(d=>d.survey.climbs)
assert.equal(peaks.length,15)
const xy=([x,z])=>({x,z})
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const pos=p=>[p.x,p.z].join(',')
const dt=.05
let walks=0,nearby=0,locks=0,legs=0
function walker(p,level){
  const g=new Game({server:true,shared:true})
  Object.assign(g.hero,p,{id:'walker',player:true,upper:false,route:null})
  g.agilityLevel=level
  g.agilityXP=20*(level-1)**2
  g.actors=[g.hero];g.rivals=[]
  return g
}
function click(g,end,label){
  const h=g.hero,path=pathTo(h.x,h.z,end.x,end.z)
  assert(path.length&&dist(path.at(-1),end)<1e-5,label+' no route to '+pos(end))
  let last=h,length=0
  for(const p of path){
    assert(dist(last,p)>1e-8&&clearLine(last.x,last.z,p.x,p.z),label+' invalid leg '+pos(last)+' -> '+pos(p))
    length+=dist(last,p);last=p;legs++
  }
  g.walk(end.x,end.z)
  const limit=100+Math.ceil(length*12)+path.length
  for(let i=0;dist(h,end)>1e-5;i++){
    assert(i<limit&&g.goal,label+' stopped at '+pos(h))
    const prev={x:h.x,z:h.z}
    g.energy=100;g.running=true
    g.step(h,g.goal,0,dt)
    assert(dist(prev,h)<=6.5*dt+1e-6&&!h.upper,label+' skipped step '+pos(h))
    assert(walkable(h.x,h.z)&&Number.isFinite(pilotTravel(h.x,h.z)),label+' unsafe floor '+pos(h))
  }
  walks++
}
function followGate(points,i,level,label){
  const gate=points[i],b=points[i+1]
  const g=walker(gate,level-1),peer={...b,id:'leader',player:true,name:'Leader',hp:100,upper:false}
  g.rivals=[peer];g.actors.push(peer)
  assert(g.follow(peer.id),label+' follow failed')
  for(let k=0;k<100&&g.goal;k++){
    g.step(g.hero,g.goal,0,dt)
    assert(requiredLevel(g.hero.x,g.hero.z)<level,label+' follow bypass '+pos(g.hero))
  }
  assert(!g.goal&&dist(g.hero,b)>.05,label+' failed to stop at gate')
  locks++
}

for(const peak of peaks){
  assert.equal(peak.trails.length,2)
  for(const [index,t] of peak.trails.entries()){
    const cloud=peak.name==='Cloudstep'
    const points=(cloud?cloudPaths[index]:t.waypoints_XZ_trailY_groundY).map(xy)
    const start=points[0],end=points.at(-1),level=Math.max(1,peak.agility)
    assert(dist(end,peak.peak)<.001,t.name+' wrong summit')
    const g=walker(start,level)
    click(g,end,t.name+' uphill')
    click(g,start,t.name+' downhill')
    if(level>1)followGate(points,cloud?points.length-3:t.gate_index,level,t.name)
    // Direct short clicks on open grades should not produce a detour.
    const a=points[Math.floor(points.length/2)],b=points[Math.floor(points.length/2)+1]
    const k=Math.min(.5,3/dist(a,b)),u=a.x+(b.x-a.x)*k,v=a.z+(b.z-a.z)*k
    assert(clearLine(a.x,a.z,u,v),t.name+' blocked local path '+pos(a))
    const local=pathTo(a.x,a.z,u,v)
    assert(local.length===1&&dist(local[0],{x:u,z:v})<1e-6,t.name+' local click changed')
    nearby++
  }
}
assert.equal(walks,60)
assert.equal(nearby,30)
assert.equal(locks,6)
console.log('Mountain click paths',{walks,nearby,locks,legs})
