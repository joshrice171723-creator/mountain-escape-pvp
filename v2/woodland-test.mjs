import {PACK_SIZE} from './pack-size.js'
import {MAX_XP,xpForLevel,levelForXP} from './resource-xp.js'
import {timberLevel,groves} from './timber-groves.js'
import {treeCounts,regrowMinutes,logGrades,publicRecipes} from './woodland.js'
import assert from 'node:assert/strict'
import {ITEMS} from './game.js'
import {updateWoodland} from './woodland-ui.js'
import {woodRates,woodlandData,woodlandCommand as act,woodlandState as state,tickWoodland as tick,woodlandBusy,nearFire,registerWoodland} from './woodland.js'
import {walkable} from './navigation.js'
import {pilotTrees} from './pilot-ground.js'
const realm={}
const player=()=>({resourceRealm:realm,resourceRoll:()=>0,hero:{x:11.46,z:-10.52,hp:100,equipped:{weapon:"hatchet1"}},meetsRequirement:id=>!!ITEMS[id],bag:[],usedSlots:b=>b.length,log(){},...woodlandData()})
const g=player(),other=player(),id='P1W2'
assert.deepEqual(woodlandData({woodXP:-1,fireXP:Infinity,fletchXP:MAX_XP+1}),{woodXP:0,fireXP:0,fletchXP:MAX_XP})
registerWoodland((key,name,price,slot,icon,desc,tier,style,stats,flags)=>{
  assert(logGrades.some(l=>l.id===key));assert.equal(slot,'raw');assert.equal(flags.requirement,null);assert(flags.monsterOnly)
})
assert.equal(state(g).trees[0].id,id)
const hits=[],view={game:g,woodlandUI:{box:{},pool:[]},project:(t,y)=>({visible:true,x:t.x*100,y:t.z*100-y*10})}
g.inDuel=()=>false
function treeHits(){
  g.woodland=state(g)
  hits.length=0
  updateWoodland(view,new Set(),hits)
  return hits.length
}
assert.equal(state(g).trees[0].chance,58)
assert.match(woodRates(g)[0].detail,/Iron hatchet.*58%.*1.72 swings/)
assert.equal(woodRates(g).length,6)
assert(treeHits()>0)
g.hero.equipped.weapon='sword1'
assert.equal(treeHits(),0);assert(!act(g,'cut',id))
g.hero.equipped.weapon='hatchet3'
g.meetsRequirement=()=>false
assert.equal(treeHits(),0);assert(!act(g,'cut',id))
g.meetsRequirement=()=>true
assert.equal(state(g).trees[0].chance,73)
g.woodXP=MAX_XP;assert.equal(state(g).trees[0].chance,95)
g.woodXP=0;g.hero.equipped.weapon='hatchet1'
assert(act(g,'cut',id));tick(g,2.4,()=>.58)
assert.equal(g.woodXP,0);assert(woodlandBusy(g));assert(!g.bag.length)
g.hero.equipped.weapon=null;tick(g,2.4,()=>0)
assert(!woodlandBusy(g));assert(!g.bag.length)
g.hero.equipped.weapon='hatchet1'
assert(!act(g,'cut','invented'))
assert(!act(g,'cut','RW01'))
assert(act(g,'cut',id),state(g).status)
g.hero.x-=.2;tick(g,3);assert(!woodlandBusy(g));assert.equal(g.bag.length,0)
g.hero.x+=.2
g.bag=Array(PACK_SIZE-1).fill('food');assert(act(g,'cut',id));act(g,'stop')
g.bag.push('food');assert(!act(g,'cut',id));g.bag=[]
assert(act(g,'cut',id));assert(act(other,'cut',id))
const now=Date.now
let time=now()
Date.now=()=>time
try{
  tick(g,2.4,()=>.579);tick(g,2.4,()=>.57);tick(g,2.4,()=>0);tick(other,2.4,()=>0)
  assert.equal(state(g).logs,1);assert.equal(state(other).logs,0)
  assert.equal(state(g).wood,levelForXP(26));assert(!woodlandBusy(other))
  assert(!state(other).trees.some(t=>t.id===id))
  assert(!act(g,'light'));assert(!act(g,'fletch','arrow'))
  g.bag.push("logs","logs","toolBox") // Separate supplies for crafting checks after the starter tree is depleted.
  assert(!act(g,'fletch','bow1'));assert(!act(g,'fletch','invalid'))
  assert(act(g,'fletch','arrow'));assert.equal(g.bag.filter(i=>i==='arrow').length,12)
  assert(!act(g,'light'));time+=1000
  assert(act(g,'light'),state(g).status);assert(nearFire(other));assert(!act(g,'light'))
  assert.equal(state(g).logs,1)
  assert.deepEqual(logGrades.map(l=>regrowMinutes(l.level)),[3,4,5,6,7,8])
  time+=178999;assert(!act(other,'cut',id));assert.equal(state(other).stumps[0].remaining,1)
  time+=1;assert.equal(state(other).stumps.length,0);assert(act(other,'cut',id));act(other,'stop');assert(!woodlandBusy(other))
  time+=30000;assert(!nearFire(g))
  g.fletchXP=xpForLevel(5);assert(act(g,'fletch','bow1'));assert(g.bag.includes('bow1'))
  assert(!act(g,'light'))
  assert.deepEqual(logGrades.map(l=>l.id),['logs','logs5','logs15','logs30','logs50','logs75'])
  for(const log of logGrades){
    const user=player()
    user.resourceRealm={}
    user.bag=[log.id,log.id,'toolBox']
    if(log.level>1){
      user.fireXP=xpForLevel(log.level)-1
      assert(!act(user,'light',log.id))
      assert.deepEqual(user.bag,[log.id,log.id,'toolBox'])
    }
    user.fireXP=xpForLevel(log.level)
    const start=time,base=user.fireXP
    assert(act(user,'light',log.id))
    assert.equal(user.fireXP,base+log.xp)
    assert(!act(user,'light',log.id));assert.deepEqual(user.bag,[log.id,'toolBox'])
    time+=1000
    const nextSkill=state(user).fire
    assert(act(user,'light',log.id));assert.deepEqual(user.bag,['toolBox'])
    assert.equal(state(user).fires.length,1)
    time=start+(2*log.seconds+log.level+nextSkill-2)*1000-1
    assert(nearFire(user));time++;assert(!nearFire(user))
  }
  const counts=Object.values(treeCounts)
  assert(counts.every((n,i)=>n>0&&(!i||n<counts[i-1])))
  assert.equal(treeCounts[75],12);assert.equal(treeCounts[50],80)
  for(const [level,x,z,ids] of groves)for(const id of ids){
    const t=pilotTrees.find(t=>t.name===id)
    assert(t&&Math.hypot(x-t.x,z-t.z)<24&&timberLevel(id,t.z)===level)
    const worker=player()
    worker.woodXP=xpForLevel(level);worker.iceMember=true
    assert(Array.from({length:8},(_,i)=>i*Math.PI/4).some(angle=>{
      const x=t.x+2.2*Math.cos(angle),z=t.z+2.2*Math.sin(angle)
      Object.assign(worker.hero,{x,z})
      return walkable(x,z)&&act(worker,'cut',id)
    }),'Unreachable grove tree '+id)
  }
  // Gather at the actual minimum skill in each surveyed tree belt.
  for(const [index,z] of [-55,-150,-300,-500,-750,-1050].entries()){
    const log=logGrades[index],user=player()
    user.resourceRealm={};user.iceMember=true;user.woodXP=xpForLevel(log.level)
    const chosen=pilotTrees.find(tree=>{
      if(Math.abs(tree.z-z)>40||timberLevel(tree.name,tree.z)!==log.level)return false
      Object.assign(user.hero,{x:tree.x+2.2,z:tree.z})
      return act(user,'cut',tree.name)
    })
    assert(chosen,'Expected a reachable tree for '+log.id)
    tick(user,2.4,()=>0)
    assert.deepEqual(user.bag,[log.id])
    assert.equal(user.woodXP,xpForLevel(log.level)+25+Math.round(1.4*log.level))
    tick(user,2.4,()=>0);tick(user,2.4,()=>0)
    assert.equal(state(user).stumps[0].remaining,(3+index)*60)
    time+=(3+index)*60000-1
    assert(!act(user,'cut',chosen.name))
    time++
    assert(act(user,'cut',chosen.name))
  }
  const bars=[null,null,'steelBar','mithrilBar','adamantBar','runiteBar']
  for(const [i,r] of publicRecipes.filter(r=>r.id.startsWith('bow')).entries()){
    const user=player(),log=logGrades[i].id,bar=bars[i]
    user.fletchXP=xpForLevel(r.level)
    assert(r.needs&&ITEMS[log])
    if(i){
      user.bag=['logs','toolBox']
      assert(!act(user,'fletch',r.id));assert.deepEqual(user.bag,['logs','toolBox'])
    }
    user.bag=[log,'toolBox']
    if(bar){
      assert(ITEMS[bar]);assert(!act(user,'fletch',r.id));assert.deepEqual(user.bag,[log,'toolBox'])
      user.bag.unshift(bar)
    }
    assert(act(user,'fletch',r.id));assert.deepEqual(user.bag,[r.id,'toolBox'])
    assert.equal(user.fletchXP,xpForLevel(r.level)+25+Math.round(1.1*r.level))
  }
  const ammo=player()
  ammo.bag=['logs75','logs','toolBox'];ammo.fletchXP=xpForLevel(3)
  assert(act(ammo,'fletch','bolt'));assert.equal(ammo.bag[0],'logs75')
  assert.equal(ammo.bag.filter(x=>x==='bolt').length,10)
  assert(!act(ammo,'fletch','arrow'));time+=1000;assert(act(ammo,'fletch','arrow'))
  const frost=pilotTrees.find(t=>t.biome==='frost'&&t.z< -975)
  Object.assign(g.hero,{x:frost.x+2,z:frost.z});g.woodXP=MAX_XP
  assert(!act(g,'cut',frost.name));assert(g.iceNotice)
}finally{Date.now=now}
console.log('Woodland gathering, shared resources, access, recipes and timers passed.')

