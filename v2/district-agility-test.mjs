import assert from 'node:assert/strict'
import data from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {townCourse} from './district-course.js'
import {playableTrail,agilityThreshold,levelForAgility,recoveryRate,observeAgility,
  resetAgilityAttempt,sanitizeAgilityRewards} from './district-agility.js'

let now=1700000000000
const start=(p=townCourse[0],xp=0)=>({
  hero:{x:p.x,z:p.z,hp:100},agilityXP:xp,agilityNow:()=>now,
  agilityRewards:{},agilityLevel:levelForAgility(xp)
})
function walk(g,to){
  const {x,z}=g.hero, n=Math.max(1,Math.ceil(Math.hypot(to.x-x,to.z-z)/.27))
  let earned=0
  for(let i=1;i<=n;i++){
    const u=g.hero.x,v=g.hero.z
    g.hero.x=x+(to.x-x)*i/n
    g.hero.z=z+(to.z-z)*i/n
    earned+=observeAgility(g,u,v,.05)
  }
  return earned
}
function follow(g,path){
  return path.reduce((sum,p)=>sum+walk(g,p),0)
}
for(let level=1;level<=99;level++){
  const xp=20*(level-1)**2
  assert.equal(agilityThreshold(level),xp)
  assert.equal(levelForAgility(xp),level)
  if(level>1)assert.equal(levelForAgility(xp-1),level-1)
}
assert.equal(levelForAgility(320),5)
assert.equal(levelForAgility(1e6),99)
for(const bad of [-1,Infinity,NaN,undefined,'320'])assert.equal(levelForAgility(bad),1)
for(const walking of [true,false]){
  const base=walking?2.5:5
  assert.equal(recoveryRate(1,walking,false),base)
  assert.equal(recoveryRate(99,walking,false),base*1.15)
  assert.equal(recoveryRate(99,walking,true),base)
}
const g=start(), reverse=[...townCourse].reverse()
// The unmarked promenade was retired. Bell Run requires deliberate obstacle actions.
assert.equal(follow(g,townCourse),0)
assert.equal(follow(g,reverse),0)
assert.equal(g.agilityLevel,1)
assert.equal(g.agilityProgress??null,null)
assert.deepEqual(sanitizeAgilityRewards({'course:1':now,'course:0':now,'course:loop':-1,
  'course:8':NaN,'course:2':'forged','summit:fake:1':now}),{'course:1':now})
assert.deepEqual(sanitizeAgilityRewards(null),{})

const districts=[...data.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
let routes=0
for(const d of districts)for(const c of d.survey.climbs)for(const [i,t] of c.trails.entries()){
  const coords=playableTrail(c,i)
  const path=coords.map(([x,z])=>({x,z}))
  const down=[...path].reverse()
  if(!routes){
    const base=agilityThreshold(Math.max(1,c.agility))
    const [a,b]=path,mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2}
    for(const cause of ['combatTimer','shortcutLock','shortcut','targetId','manual','reverse','jump']){
      const interrupted=start(a,base)
      walk(interrupted,mid)
      assert.equal(interrupted.agilityProgress?.kind,'summit')
      if(cause==='manual')resetAgilityAttempt(interrupted)
      else if(cause==='reverse')walk(interrupted,a)
      else if(cause==='jump')observeAgility(interrupted,a.x-80,a.z,.05)
      else{
        interrupted[cause]=1
        walk(interrupted,interrupted.hero)
        interrupted[cause]=null
      }
      assert.equal(interrupted.agilityProgress,null,cause)
      assert.equal(interrupted.agilityXP,base)
    }
  }
  const tile={x:Math.floor(path[0].x)+.5,z:Math.floor(path[0].z)+.5}
  const entrant=start(tile,agilityThreshold(Math.max(1,c.agility)))
  const dx=Math.sign(path[1].x-path[0].x),dz=Math.sign(path[1].z-path[0].z)
  entrant.hero.x+=dx
  entrant.hero.z+=dz
  observeAgility(entrant,tile.x,tile.z,.6)
  assert.equal(entrant.agilityProgress?.kind,'summit',t.name+' tile activation')
  const runner=start(path[0],agilityThreshold(Math.max(1,c.agility)))
  assert.equal(follow(runner,path),0,c.name+' ascent alone')
  assert.equal(runner.agilityProgress?.returning,true,t.name+' checkpoint order')
  if(c.name==='Cloudstep'){
    assert.equal(runner.agilityProgress.total,2*(path.length-1))
    const {x,z}=runner.agilityProgress.next
    assert.deepEqual({x,z},path.at(-2),t.name+' first return checkpoint')
  }
  assert.equal(follow(runner,down),120,t.name+' return')
  assert.equal(follow(runner,[...path,...down]),0,t.name+' repeat')
  assert.equal(Object.keys(runner.agilityRewards).length,1)
  if(c.agility>1)assert.equal(follow(start(path[0]),[...path,...down]),0,t.name+' level gate')
  if(!routes){
    const restored=start(path[0],runner.agilityXP)
    restored.agilityRewards=sanitizeAgilityRewards(JSON.parse(JSON.stringify(runner.agilityRewards)))
    now+=299999
    assert.equal(follow(restored,[...path,...down]),0)
    now++
    assert.equal(follow(restored,[...path,...down]),120)
  }
  routes++
}
assert.equal(routes,30)
console.log('M09: 99 thresholds, retired promenade, cooldown ledger, interruptions and 30 summit round trips passed')
