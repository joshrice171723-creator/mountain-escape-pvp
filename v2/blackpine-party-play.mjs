// The original Blackpine trial also supports the explicit --entry-case option.
// Give each character equipment, skill XP, supplies and an entrance. From
// there every attack, move, dodge and gate action uses the real simulation.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {Realm} from './realm.js'
import {SKILLS,ITEMS} from './game.js'
import {MATERIALS} from './equipment.js'
import {PACK_SIZE} from './pack-size.js'
import {combatLevel,xpForLevel,validBuild} from './progression.js'
import {soloGame} from './solo-profiles.js'
import {bindIceAccess} from './ice-access.js'
import {partyRoles,entryTier,entryKit,entrySpell,mealAt,coverLanes,routePlan,
  completeStep,mechanic,approach,tracker} from './dungeon-party-cases.mjs'
import {DUNGEONS,dungeonFloor,prepareDungeons} from './dungeons.js'
import {nearestGrid,serviceRoutes} from './navigation.js'
import {beginRound,endRound,STEP,TICK_MS} from './gameplay-clock.js'

const matrix=process.argv.includes('--entry-case')
const index=matrix?Number(process.env.DUNGEON):4
const size=matrix?Number(process.env.PARTY):5
assert(Number.isInteger(size)&&size>=1&&size<=5&&Number.isSafeInteger(index)&&DUNGEONS[index])
const solo=size===1
if(solo)globalThis.localStorage={getItem:()=>null,setItem(){}}
prepareDungeons()
const keep=DUNGEONS[index]
const entry=keep.gates[0]
const style=matrix&&solo?process.env.QA_STYLE||'hybrid':null
if(style)assert(['melee','ranged','magic','hybrid'].includes(style))
const roles=style==='ranged'?['bow']:style==='magic'?['staff']:partyRoles(size)
const soloSearch=matrix&&solo&&process.env.QA_SEARCH==='first-clear'
const trace=process.argv.includes('--trace')
const tactics=process.env.TACTICS||'direct'
const west=!matrix&&process.env.ROUTE==='west'
assert(['direct','cover','team'].includes(tactics))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// Play through the same inputs as a player. Never change encounter geometry,
// monster positions, enemy targets, attack times or the linked-pull rules.
import {shotClear,meleeContact,combatDistance} from './combat-grid.js'
import {greedyStep} from './monster-pursuit.js'
import {gridSweep} from './navigation.js'
const lanes=coverLanes(keep)
const across=(p,t)=>((t.w>t.d?p.z-t.z:p.x-t.x)*t.side)
const along=(p,t)=>t.w>t.d?p.x-t.x:p.z-t.z
const atLane=(t,i)=>{
  const depth=(1+Math.floor(i/3))*t.side,side=[-1,1,0,-1,1][i]
  return t.w>t.d?{x:t.x+side,z:t.z+depth}:{x:t.x+depth,z:t.z+side}
}
function railShot(h,a){
  if(!a||a.style!=='melee'||h.style==='melee'||meleeContact(a,h)||!shotClear(h,a,10)||greedyStep(a,h))return
  return lanes.find(c=>across(a,c)<0&&across(h,c)>0&&Math.abs(along(a,c))<=2.5&&Math.abs(along(h,c))<=2.5&&combatDistance(c,a)<=3)
}
function avoidWarning(g,view,focus){
  const h=g.hero
  const danger=p=>view.some(c=>Math.hypot(c.x-p.x,c.z-p.z)<=c.r)
  if(!view.length||!danger(h))return false
  let best,low=Infinity
  for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){
    const q={x:h.x+dx,z:h.z+dz}
    if(danger(q)||!gridSweep(h,h.x,h.z,q.x,q.z))continue
    const score=Math.hypot(dx,dz)+(focus?.hp?(h.style==='melee'?combatDistance(q,focus)*.5:shotClear(q,focus,9)?0:2):0)
    if(score<low){best=q;low=score}
  }
  if(!best)return false
  if(!g.running&&g.energy>4)g.toggleRun()
  if(g.goal?.x!==best.x||g.goal?.z!==best.z)g.walk(best.x,best.z)
  return true
}
function useRail(g,i,t,prey,progress){
  const h=g.hero
  if(style==='melee')return false
  if(roles[i]==='sword'&&h.style==='melee'&&!g.setStyle('ranged'))return false
  const dest=atLane(t,i)
  if(progress<25&&combatDistance(dest,h)>0){
    if(g.goal?.x!==dest.x||g.goal?.z!==dest.z)g.walk(dest.x,dest.z)
    return true
  }
  const sight=prey.filter(a=>shotClear(h,a,h.style==='magic'?8:10))
  const victim=sight.sort((a,b)=>Number(b.foe===h.id)-Number(a.foe===h.id)||a.hp-b.hp||distance(h,a)-distance(h,b))[0]
  if(!victim)return false
  if(g.targetId!==victim.id)g.target(victim.id)
  return true
}

// Example: PACK_POWER=7 BOSS_HP=1.4 LEVEL=25 SEED=1 SAMPLES=2 node blackpine-party-play.mjs --trace
const option=(name,fallback,min=0,integer=false)=>{
  const n=Number(process.env[name]??fallback)
  assert(Number.isFinite(n)&&n>=min&&(!integer||Number.isSafeInteger(n)),name)
  return n
}
const level=matrix?option('QA_LEVEL',keep.minCombat,keep.minCombat,true):option('LEVEL',20,1,true)
const startingLevels=matrix&&process.env.QA_LEVELS?JSON.parse(process.env.QA_LEVELS):Array(size).fill(level)
assert(Array.isArray(startingLevels)&&startingLevels.length===size&&startingLevels[0]===level)
if(matrix)assert(startingLevels.every(n=>Number.isInteger(n)&&n>=keep.minCombat&&n<=99))
const tiers=startingLevels.map(n=>!matrix?option('TIER',5,1,true):n===keep.minCombat?entryTier[index]:
  MATERIALS.findLast(m=>m.level<=n).tier)
const mealIds=startingLevels.map(n=>matrix?mealAt(n):'food')
const meals=matrix?20:option('FOOD',20,0,true),meal=mealIds[0],tier=tiers[0]
const runes=soloSearch?4800:matrix?600:option('RUNES',600,1,true)
const arrows=soloSearch?2400:matrix?400:option('ARROWS',400,1,true)
const modifiers=group=>({
  hp:option(group+'_HP',1,.01),
  power:option(group+'_POWER',0,0,true),
  skill:option(group+'_SKILL',0,0,true),
  special:option(group+'_SPECIAL',1,.01)
})
const pack=matrix?null:modifiers('PACK'),bosses=matrix?null:modifiers('BOSS')
// All modifiers belong to this trial's fresh monsters. Never write to shared encounter cards.
function tune(a){
  const m=a.kind==='Pack'?pack:bosses
  if(m.hp!==1)a.maxHp=a.hp=Math.ceil(a.maxHp*m.hp)
  a.gearPower+=m.power
  a.beastSkill+=m.skill
  if(a.card.clock&&m.special!==1){
    const clock=a.card.clock.slice()
    clock[3]*=m.special
    a.card={...a.card,clock}
  }
}
function prepare(realm,party,id,i){
  const level=startingLevels[i],tier=tiers[i],meal=mealIds[i]
  const g=solo?soloGame():realm.join(id,id),h=g.hero,weapon=roles[i]
  // Set the normal prerequisites on disposable in-memory profiles.
  if(solo){bindIceAccess(g,true,new Set(index===8?[h.id]:[]));g.save=()=>true}
  else realm.social.parties.set(id,party)
  if(index===5)g.icefallTime=()=>60000
  for(const key of Object.keys(SKILLS)){
    g.levels[key]=level
    g.skillXP[key]=xpForLevel(level)*12
  }
  // Odd levels can fall one point short under the scaled strongest-style formula.
  if(combatLevel(g.levels)<level){
    g.levels.hitpoints++
    g.skillXP.hitpoints=xpForLevel(g.levels.hitpoints)*12
  }
  g.stats()
  assert(validBuild(g))
  // Use the available crafted hide and robes instead of making the two back rows wear plate.
  const craft=level>=30?2:level>=15?1:0
  const kit=matrix?entryKit(weapon,level,tier):weapon==='sword'?['plate','helm','legs','gloves','boots','cape','shield',weapon].map(k=>k+tier):
    [(weapon==='bow'?'craftedHide':'craftedRobe')+craft,'gloves'+tier,'cape'+tier,weapon+tier]
  for(const item of kit){
    assert(g.use(g.bag.push(item)-1),item)
    assert.equal(g.equipped[ITEMS[item].slot],item)
  }
  if(weapon==='bow')assert(g.setStance('aggressive'))
  if(weapon==='staff'){
    const spell=soloSearch&&level>=95?'fire4':matrix?entrySpell(level):level>=40?'earth2':level>=20?'earth1':'spark'
    assert(g.setSpell(spell));assert.equal(g.spell,spell)
    if(spell!=='spark')for(const id of ['fireRune','voidRune'])g.bag.push(...Array(Math.ceil(runes/2)).fill(id))
  }
  if(weapon!=='sword')g.bag.push(...Array(weapon==='bow'?arrows:runes).fill(weapon==='bow'?'arrow':'rune'))
  if(weapon==='sword'&&style!=='melee')g.bag.push('bow'+tier,...Array(arrows).fill('arrow'))
  g.bag.push(...Array(meals).fill(meal))
  assert(g.usedSlots(g.bag)<=PACK_SIZE&&g.bag.length<=10000)
  assert(!h.inactive&&!h.immortal&&!g.testUnlock)
  assert.equal(h.level,level)
  assert.equal(h.style,ITEMS[weapon+tier].style)
  h.hp=h.maxHp
  Object.assign(h,nearestGrid(h,entry.x,entry.z))
  return g
}
export function trial(seed,observe){
  const started=performance.now()
  let state=seed*477+177,t=0
  const start=Date.now()
  Date.now=()=>start+t*TICK_MS
  Math.random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const party=new Set(roles.map((_,i)=>'ally'+i))
  const realm=solo?null:new Realm(null,()=>false,matrix?{
    iceMembers:new Set(party),fireKeys:index===8?new Set(party):new Set()
  }:{})
  const team=[...party].map((id,i)=>prepare(realm,party,id,i))
  // Reserve seats only after every profile is connected, equipped and eligible.
  for(const g of team)assert(g.enterGate(entry.id))
  const combatXP=g=>['attack','strength','ranged','magic','defence','hitpoints','prayer'].reduce((sum,k)=>sum+g.skillXP[k],0)
  const initial=team.map(combatXP)
  const loadout=team.map((g,i)=>{
    const supplies={}
    for(const id of g.bag)supplies[id]=(supplies[id]||0)+1
    return {gear:{...g.equipped},meal:mealIds[i],spell:g.hero.style==='magic'?g.spell:null,level:g.hero.level,supplies}
  })
  const food=team.map(()=>0),damage=team.map(()=>0)
  const deaths=[],safeShots=lanes.map(()=>0),safeTargets=new Set(),safeTicks=lanes.map(()=>0)
  let dodges=0,railTime=0,previousRail,coveredAttacks=0
  const laneStart=new Map()
  function step(stage=0){
    beginRound(team,++t)
    serviceRoutes(3)
    for(const g of team)g.tick(STEP,solo)
    if(!solo)realm.dungeons.tick(STEP)
    endRound(team)
    // The QA desk records a read-only view before the existing event queues drain.
    observe?.({tick:t,team,stage,food,dodges})
    for(const [i,g] of team.entries()){
      for(const e of g.events)if(e.actorId===g.hero.id){
        if(e.type==='damage')damage[i]+=e.amount
        if(e.type==='attack'&&e.style!=='melee'){
          const target=g.run?.monsters.find(a=>a.id===e.targetId)
          const c=railShot(g.hero,target)
          if(c){safeShots[lanes.indexOf(c)]++;safeTargets.add(target.id);if(target.foe===g.hero.id)coveredAttacks++}
        }
        if(e.type==='death'){
          deaths.push([t,i,e.text.split(' defeated')[0],food[i]])
          if(trace)console.log('down',t,i,g.hero.x,g.hero.z,food[i])
        }
      }
      g.events.length=0
    }
  }
  step()
  const r=team[0].run
  assert(r&&team.every(g=>g.run===r))
  assert.equal(r.monsters.length,keep.spawns.length)
  assert.equal(r.members.size,size)
  if(!matrix)for(const a of r.monsters)tune(a)
  const {steps,bosses:ordered}=routePlan(r)
  // The Ledger cache is the win condition. In a solo search, stop there.
  if(soloSearch&&index===7)steps.splice(steps.findIndex(p=>p.name==='Ledger cache')+1)
  const record=tracker(r,team,ordered)
  const venn=ordered.at(-1)
  const route=[...(west?lanes.slice(0,2).map((c,i)=>({kind:'rally',name:c.prey+' rail',c,i,...atLane(c,2)})):[]),...steps]
  record.observe(t)
  const alive=()=>team.filter(g=>g.hero.hp>0&&g.run===r)
  const kills=()=>r.monsters.filter(m=>!m.hp).length
  const report=()=>team.map(g=>[g.hero.x,g.hero.z,g.hero.hp,g.food,g.targetId,g.goal?.id??g.goal?.x])
  const milestone=[],levels=()=>team.map(g=>g.hero.level)
  let atVenn,lowestVennHp=venn.hp
  let next=0,focus,lastMove=t,prior=''
  const maxTicks=index===4?7000:18000
  while(t<maxTicks&&alive().length&&next<route.length){
    const live=alive(),objective=route[next]
    if(r.confirmSeal)for(const g of live)if(r.confirmSeal?.carriers.includes(g.hero.id))
      g.undergroundAction({action:'cache',choice:'Open now',id:r.confirmSeal.id})
    const done=objective.kind==='rally'?live.some(g=>distance(g.hero,objective)<4)&&!r.monsters.some(a=>a.hp&&a.foe&&distance(a,objective)<17)||t-(laneStart.get(objective.c)??t)>195:
      completeStep(r,objective,live)
    if(done){
      if(trace)console.log('done',t,objective.name,kills(),food)
      milestone.push([t,objective.name,kills()])
      next++;lastMove=t
      continue
    }
    if(!focus?.hp||(!focus.foe&&!focus.engaged&&focus!==objective)){
      const attackers=r.monsters.filter(a=>a.hp>0&&a.foe&&live.some(g=>distance(g.hero,a)<=14))
      const nearest=a=>Math.min(...live.map(g=>distance(g.hero,a)))
      focus=attackers.sort((a,b)=>nearest(a)-nearest(b))[0]
      if(!focus&&objective.hp&&nearest(objective)<=12)focus=objective
      if(!focus&&objective.group)focus=r.monsters.filter(a=>a.hp&&a.encounterId===objective.group&&nearest(a)<=12)
        .sort((a,b)=>nearest(a)-nearest(b))[0]
      if(!atVenn&&focus===venn)atVenn={t,levels:levels(),food:live.map(g=>g.food)}
      if(trace&&focus)console.log('fight',t,focus.name,focus.id,focus.x,focus.z,attackers.length)
    }
    const assignment=mechanic(r,live,venn)
    const warned=tactics==='team'?r.monsters.filter(a=>a.hp>0&&a.floor===dungeonFloor(live[0].hero.x,live[0].hero.z)).flatMap(a=>a.warning?.circles||[]):[]
    const lane=tactics==='direct'?null:lanes.find(c=>{
      if(c.floor!==dungeonFloor(live[0].hero.x,live[0].hero.z)||!live.some(g=>distance(g.hero,c)<23))return false
      if((laneStart.get(c)||0)>0&&t-laneStart.get(c)>195)return false
      return r.monsters.some(a=>a.hp&&a.name===c.prey&&distance(a,c)<14&&across(a,c)<0)
    })
    if(lane&&!laneStart.has(lane))laneStart.set(lane,t)
    const behind=lane?r.monsters.filter(a=>a.hp&&a.name===lane.prey&&distance(a,lane)<14&&across(a,lane)<0):[]
    if(lane!==previousRail){previousRail=lane;railTime=0}
    if(lane){railTime++;safeTicks[lanes.indexOf(lane)]++}
    for(const [i,g] of team.entries()){
      const h=g.hero
      if(!live.includes(g))continue
      if(h.hp<h.maxHp*.58&&g.food&&g.eat())food[i]++
      if(tactics==='team'&&avoidWarning(g,warned,focus)){dodges++;continue}
      if(r.channels?.has(h.id))continue
      if(assignment?.g===g){
        if(g.goal?.id!==assignment.gate.id)g.enterGate(assignment.gate.id)
        continue
      }
      if(lane&&distance(h,lane)<32&&lastMove>t-26&&useRail(g,i,lane,behind,railTime))continue
      if(roles[i]==='sword'&&h.style==='ranged'&&g.setStyle('melee')){
        const shield=g.bag.indexOf('shield'+tiers[i])
        if(shield!==-1)g.use(shield)
      }
      if(t-lastMove===28){
        g.target(null)
        if(objective.kind==='rally')g.walk(objective.x,objective.z)
        else approach(g,objective,r)
        continue
      }
      if(focus&&focus.floor===dungeonFloor(h.x,h.z)){
        if(g.targetId!==focus.id)g.target(focus.id)
      }else if(!g.goal&&!r.channels?.has(h.id)){
        if(objective.kind==='stair'&&dungeonFloor(h.x,h.z)===objective.nextFloor)continue
        if(objective.kind==='rally')g.walk(objective.x,objective.z)
        else approach(g,objective,r)
      }
    }
    step(next)
    record.observe(t)
    lowestVennHp=Math.min(lowestVennHp,venn.hp)
    const current=team.map(g=>[g.hero.x,g.hero.z,g.hero.hp]).join()+':'+kills()+':'+focus?.hp
    if(current!==prior){lastMove=t;prior=current}
    if(t-lastMove>80)break
    if(trace&&t%100===0)console.log(t,JSON.stringify(report()),kills())
  }
  const living=alive().length
  if(trace)console.log('end',JSON.stringify(report()),[...r.used])
  const evidence=record.evidence()
  const cache=milestone.some(([,name])=>name==='Ledger cache')||index===7&&!!r.cache?.count&&team.some(g=>g.bag.includes('sealFragment'))
  const cleared=index===7?cache:(next===route.length||next===route.length-1&&completeStep(r,route[next],alive()))&&living>0
  const win=cleared
  const stall=!win&&next<route.length&&living>0
  assert.equal(deaths.length,team.length-living,'Missing or duplicate fatal event')
  assert.equal(r.awards.graves.length,deaths.length,'Fatal events and graves disagree')
  if(win&&index!==7){
    assert(evidence.encounters.every(a=>a.killed),'Missing boss reward or kill')
    if(index===4)assert(['Release captive','Shield cart','Cart brake'].every(name=>r.used.has(name)))
    assert(alive().every(g=>dungeonFloor(g.hero.x,g.hero.z)===venn.floor))
  }
  const gainedXP=team.map((g,i)=>Math.round((combatXP(g)-initial[i])/12))
  // Include supplies left at death even after a tombstone has expired.
  function leftover(g,test){
    const grave=r.awards.graves.find(b=>b.owner===g.hero.id)
    if(grave)return grave.rows.reduce((n,row)=>n+(test(row.id)?row.n:0),0)
    return g.bag.filter(test).length
  }
  const foodLeft=team.map(g=>leftover(g,id=>ITEMS[id]?.slot==='food'))
  const earnedFood=team.map((g,i)=>food[i]+foodLeft[i]-meals)
  const ammoLeft=team.map((g,i)=>roles[i]==='sword'?null:leftover(g,id=>id===(roles[i]==='bow'?'arrow':'rune')))
  assert(earnedFood.every(n=>n>=0))
  const seconds=+((performance.now()-started)/1000).toFixed(3)
  const stage=route[next]?.name??route.at(-1).name
  return {index,dungeon:keep.name,entryLevel:keep.minCombat,recommended:keep.recommended,
    size,mode:solo?'Solo':'Realm',loadout,meal,...evidence,seed,level,tier,meals,runes,arrows,pack,bosses,tactics,west,safeShots,safeTicks,protectedTargets:safeTargets.size,coveredAttacks,dodges,t,seconds,win,living,stage,vennMax:venn.maxHp,lowestVennHp,kills:kills(),food,damage,deaths,
    levels:levels(),gainedXP,foodLeft,earnedFood,ammoLeft,atVenn,milestone,stall}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const random=Math.random,now=Date.now
  const first=option('SEED',1,1,true),samples=option('SAMPLES',1,1,true)
  console.error(JSON.stringify({level,tier,meals,runes,arrows,roles,pack,bosses,first,samples}))
  for(let seed=first;seed<first+samples;seed++){
    try{console.log(JSON.stringify(trial(seed)))}finally{Math.random=random;Date.now=now}
  }
}
