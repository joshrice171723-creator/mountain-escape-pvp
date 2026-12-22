import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {Game,SKILLS,SPELLS} from './game.js'
import {Realm} from './realm.js'
import {skillNames,skillRows,skillState} from './skill-book.js'
import {craftState} from './craft.js'
import {agilityThreshold} from './district-agility.js'
import {xpForLevel,earnedPoints,validBuild} from './progression.js'
import {beginRound,endRound,STEP} from './gameplay-clock.js'
import {MASTERIES} from './mastery.js'
import {manaState} from './mana.js'

const storage=new Map()
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}
const results={skills:{},statuses:[],rounds:[],failures:[]}
function check(label,value,expected){
  try{assert.deepEqual(value,expected)}
  catch{results.failures.push({label,value,expected})}
}
const r=new Realm()
const keys=Object.keys(skillNames)
for(const key of keys){
  const scale=key in SKILLS?12:1,threshold=key==='agility'?agilityThreshold:xpForLevel
  results.skills[key]={name:skillNames[key],scale,thresholds:Array.from({length:99},(_,i)=>threshold(i+1))}
}
for(const [mode,g] of [['Solo',new Game()],['Realm',r.join('p1','First')]]){
  // Supply measured XP totals directly. Check the real character and skill-book paths.
  const restored=new Game({server:true})
  for(const level of [1,2,15,30,50,70,85,99]){
    for(const key of keys){
      const xp=results.skills[key].thresholds[level-1]
      if(key in SKILLS){
        g.skillXP[key]=xp*12
        g.levels[key]=level
      }else g[key+'XP']=xp
    }
    g.stats()
    assert(validBuild(g))
    const profile=mode==='Solo'?structuredClone(g.character()):r.profile('p1')
    assert(restored.restoreCharacter(profile))
    Object.assign(restored,craftState(restored,true))
    for(const key of keys){
      const info=results.skills[key]
      assert.deepEqual(skillState(restored,key),{base:level,current:level,level,xp:info.thresholds[level-1]},key)
      if(level===1){
        const rows=skillRows(restored,key)
        info.rows=rows.length
        info.experienceRecipes=rows.filter(row=>row.recipe?.xp>0).map(({recipe:{id,xp,level}})=>({id,xp,level}))
      }
    }
  }
  g.xp=xpForLevel(47)
  g.points=earnedPoints(g.xp)
  while(g.points)g.train(g.points>21?'attack':'strength')
  assert(g.setMasteryLoadout(['Vanish']))
  const profile=mode==='Solo'?g.character():r.profile('p1')
  assert(restored.restoreCharacter(profile))
  check(mode+' Vanish reload',restored.masteryLoadout,['Vanish'])
  const h=g.hero
  const use=id=>g.use(g.bag.push(id)-1)
  const tick=n=>{for(let i=0;i<n;i++)g.tickActor(h,STEP)}
  h.bag=[]
  const tonicXP={...g.skillXP}
  const tonicPoints=(key,size)=>{
    const level=Math.min(99,Math.max(1,g.levels[key]))
    const flat=(key==='ranged'||key==='magic'?2:3)+size
    const percent=key==='magic'?0:key==='ranged'?[6,8,10][size]:[10,12,15][size]
    return flat+Math.floor(level*percent/100)
  }
  for(const [size,suffix] of ['', 'Medium','Large'].entries()){
    for(const key of ['attack','strength','ranged','magic','defence']){
      const points=tonicPoints(key,size)
      assert(use(key+'Potion'+suffix))
      assert.equal(h.boosts[key],points*60)
      assert.equal(skillState(g,key).current,g.levels[key]+points)
      tick(3)
    }
  }
  assert.deepEqual(g.skillXP,tonicXP)
  const prior=h.boosts.attack
  const bagBefore=[...g.bag]
  assert.equal(use('attackPotion'),false)
  assert.deepEqual(g.bag,[...bagBefore,'attackPotion'])
  assert.equal(h.boosts.attack,prior)
  g.energy=100
  assert.equal(use('energyPotion'),false)
  g.energy=80
  tick(3)
  assert(g.use(g.bag.indexOf('energyPotion')))
  assert.equal(g.energy,100)
  tick(3)
  h.poison=18
  assert(use('antidote'))
  assert.equal(h.poison,0)
  const equipmentBoosts={...h.boosts}
  assert(use('sword1')&&use('bow1'))
  assert.deepEqual(h.boosts,equipmentBoosts)
  const attackPoints=tonicPoints('attack',2)
  assert.equal(skillState(g,'attack').current,g.levels.attack+attackPoints)
  assert.deepEqual(g.skillXP,tonicXP)
  const minuteTicks=Math.round(60/STEP)
  tick(minuteTicks)
  assert(Math.abs(h.boosts.attack-(equipmentBoosts.attack-60))<1e-8)
  assert.equal(skillState(g,'attack').current,g.levels.attack+attackPoints-1)
  const expiryTicks=Math.ceil(Math.max(...Object.values(equipmentBoosts))/STEP)+1
  tick(expiryTicks-minuteTicks)
  assert.deepEqual(h.boosts,{})
  assert.equal(skillState(g,'attack').current,g.levels.attack)
  assert.deepEqual(g.skillXP,tonicXP)
  assert(use('strengthPotion'))
  Object.assign(h,{poison:12,root:2,fragile:3,slow:4,weaken:5})
  const xp={...g.skillXP}
  g.die(h,g.rivals.find(a=>a.species))
  assert.equal(h.hp,0)
  g.respawn()
  assert.deepEqual(g.skillXP,xp)
  assert.deepEqual(h.boosts,{})
  for(const key of ['poison','root','fragile','slow','weaken'])assert.equal(h[key],0)
  assert.equal(h.hp,h.maxHp)
  results.statuses.push({mode,tonics:15,refreshSeconds:prior,expiryTicks,respawnHp:h.hp})
}
check('implemented mastery save filter',MASTERIES.filter(row=>row.implemented&&!manaState({masteryLoadout:[row.id]}).masteryLoadout.length).map(row=>row.id),[])

// Controlled already-committed hits. Run the real resolution and death queues.
for(const scenario of ['mutual','level','drain']){
  const world=new Realm(),a=world.join('p1','Left'),b=world.join('p2','Right')
  Object.assign(a.hero,{x:.5,z:-25.5,hp:scenario==='mutual'?1:50})
  Object.assign(b.hero,{x:1.5,z:-25.5,hp:1})
  if(scenario==='level')b.gainSkill('hitpoints',(xpForLevel(11)*12-b.skillXP.hitpoints)-4)
  beginRound([a,b],1)
  for(const [x,y] of [[a,b],[b,a]]){
    const drain=scenario==='drain'&&x===b
    x.queueHit({a:x.hero,b:y.hero,style:drain?'magic':'melee',stance:'accurate',rolled:10,spell:drain?SPELLS.drain:undefined})
  }
  endRound([a,b])
  const row={scenario,hp:[a.hero.hp,b.hero.hp],kills:[a.kills,b.kills],dead:[a.hero.dead>0,b.hero.dead>0]}
  results.rounds.push(row)
  check(scenario+' lethal outcomes',row.dead,[scenario==='mutual',true])
  if(scenario==='level')assert.equal(b.levels.hitpoints,11)
  if(scenario==='mutual')check('mutual credits',row.kills,[1,1])
}
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(results,null,2))
console.log(JSON.stringify({...results,skills:keys.length}))
assert.equal(results.failures.length,0)
