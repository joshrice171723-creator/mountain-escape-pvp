import {shortcutLanding,linkTicks} from './grid-links.js'
import {playableTrail} from './district-agility.js'
import assert from 'node:assert/strict'
import batch from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {ascents,shortcuts,pilotShortcut,pilotGround,pilotBlocked} from './pilot-ground.js'
import {summitAllowed,requiredLevel} from './district-high-gates.js'
import {clearLine,walkable,pathTo,gridSweep,gridCenter} from './navigation.js'
import {Realm} from './realm.js'

const glen=pilot.districts.find(d=>d?.district==='Widow Glen')
const peaks=[...batch.districts,glen].flatMap(d=>d.survey.climbs)
const open=peaks.filter(p=>p.agility===0)
const same=([x,z],[u,v])=>Math.hypot(x-u,z-v)<.001
assert.equal(open.length,12)
assert.equal(ascents.length,12)
assert.equal(shortcuts.length,8)
assert.equal(new Set([...ascents,...shortcuts].map(r=>r.id)).size,20)
assert.deepEqual(peaks.filter(p=>p.agility).map(p=>p.name).sort(),['Cloudstep','Glacier Spine','Red Divide'])
const realm=new Realm(null,()=>false,{iceMembers:new Set(['p1','p2'])})
realm.sim.rivals=[]
realm.syncActors()
let runner=realm.join('p1','Climber')
const peer=realm.join('p2','Pursuer')
const place=(g,[x,z])=>Object.assign(g.hero,{x,z,upper:false,route:null,moving:false})
const at=(g,p)=>same([g.hero.x,g.hero.z],p)
const advance=n=>{for(let i=0;i<n;i++)runner.tick(.6,false)}
const pad=p=>{const {x,z}=shortcutLanding(...p);return [x,z]}
function rejoin(){
  const saved=JSON.parse(JSON.stringify(realm.profile('p1')))
  realm.leave('p1')
  runner=realm.join('p1','Climber',saved)
  return saved
}
function setLevel(g,level){
  g.agilityXP=20*(level-1)**2
  g.agilityLevel=level
}
// A survey chord can clip a steep lip even when the grid path stays in
// the marked lane. Check every actual sweep and require the exact mark.
function trailOpen(a,b,c,d,width){
  if(!walkable(a,b)||!walkable(c,d))return false
  if(clearLine(a,b,c,d))return true
  const steps=pathTo(a,b,c,d,false,false,120)
  let prev=gridCenter(null,a,b)
  for(const p of steps){
    if(!gridSweep(null,prev.x,prev.z,p.x,p.z))return false
    const lateral=Math.abs((p.x-a)*(d-b)-(p.z-b)*(c-a))/Math.hypot(c-a,d-b)
    if(lateral>width/2||!summitAllowed(prev,p.x,p.z,1))return false
    prev=p
  }
  const end=gridCenter(null,c,d)
  return steps.length>0&&prev.x===end.x&&prev.z===end.z
}
let legs=0
for(const peak of open){
  const {name,shortcut:s}=peak
  assert(s,name+' missing survey shortcut')
  const r=ascents.find(t=>same(t.travel_XZY[0],s.from_XZY)&&same(t.travel_XZY.at(-1),s.to_XZY))
  assert(r,name+' missing measured endpoints')
  const {id,level,travel_XZY:points}=r
  const start=pad(points[0]),end=pad(points.at(-1))
  const label=name+' '+id
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    for(let j=0;j<=60;j++){
      const [x,z,y]=a.map((v,k)=>v+(b[k]-v)*j/60)
      assert(y>=pilotGround(x,z)-1e-6,label+' inside terrain')
      assert(!pilotBlocked(x,z),label+' intersects obstacle at '+[x,z])
    }
  }
  const ticks=linkTicks(r.action_s)
  assert.equal(r.direction,'Ascent',label)
  assert.equal(level,s.level,label)
  assert(r.action_s>r.animation_overhead_s&&r.saved_run_s>0,label+' invalid timing')
  assert(points.every(p=>p.length===3&&p.every(Number.isFinite)),label+' invalid travel path')
  assert.equal(requiredLevel(peak.peak.x,peak.peak.z)??0,0,label+' summit became restricted')
  for(const [index,trail] of peak.trails.entries()){
    const path=playableTrail(peak,index)
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i]
      for(const [a,b,c,d] of [[x,z,u,v],[u,v,x,z]]){
        assert(trailOpen(a,b,c,d,trail.width),trail.name+' blocked at '+[a,b,c,d])
        assert(summitAllowed({x:a,z:b},c,d,1),trail.name+' level 1 rejected at '+[c,d])
        legs++
      }
    }
  }

  place(peer,[0,3])
  for(const rank of [level-1,level,level+1]){
    place(runner,start)
    setLevel(runner,rank)
    rejoin()
    assert.equal(runner.agilityLevel,rank,label+' restored permanent level')
    assert.equal(pilotShortcut(id,rank,false).ok,rank>=level,label+' server threshold')
    assert.equal(pilotShortcut(id,rank,true).ok,rank>=level,label+' combat threshold')
    if(rank<level){
      runner.hero.boosts={agility:99}
      assert(!runner.useShortcut(id,99)&&!runner.shortcut&&at(runner,start),label+' forged level')
      runner.hero.boosts={}
      continue
    }
    const xp=runner.agilityXP
    assert(runner.useShortcut(id),label+' entry at level '+rank)
    assert(!runner.useShortcut(id),label+' concurrent attempt')
    advance(ticks-1)
    assert(runner.shortcut&&Number.isFinite(runner.hero.shortcutY),label+' premature finish')
    advance(1)
    assert(!runner.shortcut&&at(runner,end)&&runner.hero.shortcutY==null,label+' arrival')
    assert.equal(runner.agilityXP,xp,label+' bypass earned ordinary trail XP')
    assert(!runner.useShortcut(id)&&at(runner,end),label+' reverse travel')
  }

  place(runner,start)
  runner.combatTimer=8
  runner.agilityHit()
  const blocker={x:end[0],z:end[1],hp:10,species:'wolf'}
  runner.actors.push(blocker)
  assert(!runner.useShortcut(id)&&at(runner,start),label+' occupied landing')
  runner.actors.pop()
  place(peer,start)
  setLevel(peer,level)
  runner.target(peer.hero.id)
  assert.equal(runner.targetId,peer.hero.id)
  assert(runner.useShortcut(id),label+' combat escape before reconnect')
  assert.equal(runner.combatTimer,8,label+' cleared combat')
  assert(peer.useShortcut(id),label+' shared landing')
  peer.finishShortcut(false)
  const halfway=Math.floor(ticks/2)
  advance(halfway)
  assert(!at(runner,start)&&!at(runner,end),label+' mid-crossing movement')
  const saved=rejoin()
  assert(at(saved,start)&&saved.hero.shortcutY==null,label+' saved suspended position')
  assert(at(runner,start)&&!runner.shortcut,label+' reconnect recovery')
  assert(runner.useShortcut(id),label+' reservation after restore')
  advance(halfway)
  runner.hero.hp--
  runner.emit('damage',runner.hero,{amount:1,sourceId:peer.hero.id})
  advance(1)
  assert(runner.shortcut&&!at(runner,start),label+' damage interrupted ascent')
  advance(ticks-halfway-1)
  assert(at(runner,end)&&!runner.shortcut&&runner.hero.shortcutY==null,label+' arrival after damage')
  place(runner,start)
  assert(runner.useShortcut(id),label+' restart after damage')
  advance(halfway)
  runner.actors.push(blocker)
  advance(ticks-halfway)
  runner.actors.pop()
  assert(!runner.shortcut&&at(runner,start)&&runner.hero.shortcutY==null,label+' landing blocked in transit')
}
console.log('Optional mountain ascents passed', {ascents:ascents.length,thresholds:ascents.length*3,ordinaryDirectedLegs:legs})


